#!/usr/bin/env bash
set -Eeuo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
DEPLOY_DIR="$(cd -- "$SCRIPT_DIR/.." && pwd)"
ENV_FILE="${DEPLOY_ENV_FILE:-$DEPLOY_DIR/.env}"
if [[ ! -f "$ENV_FILE" && -f "$DEPLOY_DIR/../.env" ]]; then
  ENV_FILE="$DEPLOY_DIR/../.env"
fi
STATE_DIR="$DEPLOY_DIR/state"
ACTIVE_FILE="$STATE_DIR/active"
PREVIOUS_FILE="$STATE_DIR/previous"
UPSTREAM_FILE="$STATE_DIR/active-upstream.conf"
SHARED_PROJECT="contact-directory"
COMPOSE=(docker compose --env-file "$ENV_FILE" -p "$SHARED_PROJECT" -f "$DEPLOY_DIR/compose.ec2.yml")

usage() {
  echo "Usage: bash deploy.sh [deploy|rollback]" >&2
  exit 2
}

read_state() {
  if [[ -f "$1" ]]; then
    cat "$1"
  fi
}

write_upstream() {
  local environment="$1"
  local temporary="$UPSTREAM_FILE.$$"
  printf 'set $frontend_upstream %s-frontend:80;\n' "$environment" > "$temporary"
  mv -f "$temporary" "$UPSTREAM_FILE"
}

wait_for_endpoint() {
  local host="$1"
  local attempt
  for ((attempt = 1; attempt <= 60; attempt++)); do
    if "${COMPOSE[@]}" exec -T proxy wget -q -O /dev/null "http://$host/api/records" 2>/dev/null; then
      return 0
    fi
    sleep 5
  done
  return 1
}


start_shared_services() {
  mkdir -p "$STATE_DIR"

  # Start PostgreSQL first.
  "${COMPOSE[@]}" up -d postgres

  local attempt
  for ((attempt = 1; attempt <= 60; attempt++)); do
    if "${COMPOSE[@]}" exec -T postgres pg_isready -q; then
      echo "PostgreSQL is ready"
      return 0
    fi

    sleep 5
  done

  "${COMPOSE[@]}" logs --tail=100 postgres >&2
  echo "PostgreSQL did not become ready" >&2
  return 1
}



switch_to() {
  local target="$1"
  local old_active old_previous

  if [[ "$target" != "blue" && "$target" != "green" ]]; then
    echo "Invalid target environment: $target" >&2
    return 1
  fi

  old_active="$(read_state "$ACTIVE_FILE")"
  old_previous="$(read_state "$PREVIOUS_FILE")"

  if [[ "$old_active" == "$target" ]]; then
    echo "$target is already active"
    return 0
  fi

  # Save the new upstream configuration.
  write_upstream "$target"

  # Validate Nginx configuration before reloading.
  if ! "${COMPOSE[@]}" exec -T proxy nginx -t; then
    echo "Nginx configuration validation failed" >&2

    if [[ -n "$old_active" ]]; then
      write_upstream "$old_active"
    fi

    return 1
  fi

  # Reload Nginx to switch traffic.
  if ! "${COMPOSE[@]}" exec -T proxy nginx -s reload; then
    echo "Nginx reload failed" >&2

    if [[ -n "$old_active" ]]; then
      write_upstream "$old_active"
      "${COMPOSE[@]}" exec -T proxy nginx -s reload || true
    fi

    return 1
  fi

  # Update state only after successful Nginx reload.
  printf '%s\n' "$target" > "$ACTIVE_FILE"

  if [[ -n "$old_active" ]]; then
    printf '%s\n' "$old_active" > "$PREVIOUS_FILE"
  else
    rm -f "$PREVIOUS_FILE"
  fi

  echo "Nginx traffic switched to $target"
}



environment_compose() {
  local environment="$1"
  shift

  if [[ "$environment" != "blue" && "$environment" != "green" ]]; then
    echo "Invalid environment: $environment" >&2
    return 1
  fi

  local project="contact-directory-$environment"
  local file="$DEPLOY_DIR/compose.$environment.yml"

  docker compose \
    --env-file "$ENV_FILE" \
    -p "$project" \
    -f "$file" \
    "$@"
}



deploy() {
  start_shared_services

  local active target
  active="$(read_state "$ACTIVE_FILE")"

  case "$active" in
    blue) target=green ;;
    green) target=blue ;;
    "") target=blue ;;
    *)
      echo "Invalid active environment: $active" >&2
      return 1
      ;;
  esac

  echo "Active environment: ${active:-none}"
  echo "Deploying environment: $target"

  # Pull the new images from GHCR.
  environment_compose "$target" pull backend frontend

  # Start the inactive environment.
  environment_compose "$target" up -d backend frontend

  # Initialize proxy configuration for the first deployment.
  if [[ ! -f "$UPSTREAM_FILE" ]]; then
    write_upstream "$target"
  fi

  # Start Nginx.
  "${COMPOSE[@]}" up -d proxy

  # Check the new application before switching traffic.
  if ! wait_for_endpoint "$target-frontend"; then
    environment_compose "$target" logs --tail=100 >&2
    echo "Health check failed for $target" >&2
    return 1
  fi

  echo "$target environment is healthy"

  # Switch traffic to the new environment.
  switch_to "$target"

  # Verify the active route after switching.
  if ! wait_for_endpoint 127.0.0.1; then
    echo "Post-switch health check failed" >&2

    if [[ -n "$active" ]]; then
      switch_to "$active"
      echo "Traffic restored to $active" >&2
    else
      echo "Initial deployment failed" >&2
    fi

    return 1
  fi

  echo "Deployment successful: $target is ACTIVE"
}


rollback() {
  start_shared_services

  local active previous
  active="$(read_state "$ACTIVE_FILE")"
  previous="$(read_state "$PREVIOUS_FILE")"
  if [[ "$previous" != blue && "$previous" != green ]]; then
    echo "No previous environment is available to roll back to" >&2
    return 1
  fi
  if [[ "$previous" == "$active" ]]; then
    echo "The previous environment is already active" >&2
    return 1
  fi

  if ! wait_for_endpoint "$previous-frontend"; then
    echo "The previous environment is not healthy; traffic was not switched" >&2
    return 1
  fi
  switch_to "$previous"
  if ! wait_for_endpoint 127.0.0.1; then
    switch_to "$active"
    echo "The rollback route failed its API health check; traffic was restored" >&2
    return 1
  fi
  echo "Traffic was rolled back to the $previous environment"
}




command="${1:-deploy}"
[[ $# -le 1 ]] || usage
case "$command" in
  deploy) deploy ;;
  rollback) rollback ;;
  *) usage ;;
esac
