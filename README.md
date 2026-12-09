# Contact Directory

A simple full-stack CRUD app built with React, Spring Boot, and PostgreSQL. Contacts are created, listed, edited, and deleted through the Spring Boot REST API.

## Run with Docker Compose

Requirements: Docker Engine and the Docker Compose plugin.

1. Edit `deploy/.env` and replace the database username and password placeholders with your values.
2. From the project root, build and start the application:

   ```sh
   docker compose --env-file deploy/.env -f deploy/compose.yml up --build -d
   ```
3. Open [http://localhost:3000](http://localhost:3000). The frontend's Nginx server forwards `/api/` requests to the backend container.

Useful commands, run from the project root:

```sh
# Validate the Compose configuration
docker compose --env-file deploy/.env -f deploy/compose.yml config --quiet

# Build images without starting the services
docker compose --env-file deploy/.env -f deploy/compose.yml build

# Check service status and backend logs
docker compose --env-file deploy/.env -f deploy/compose.yml ps
docker compose --env-file deploy/.env -f deploy/compose.yml logs -f backend

# Test the records API through the frontend reverse proxy
curl http://localhost:3000/api/records

# Stop and remove containers and network (keeps PostgreSQL data)
docker compose --env-file deploy/.env -f deploy/compose.yml down
```

PostgreSQL is not published to the host. Its data persists in the named `postgres_data` volume, including when the containers are stopped or removed. Do not use `docker compose down -v` unless you intend to delete that data.

The committed `deploy/.env.example` documents the required variables; the actual `deploy/.env` is ignored by Git.

## GitHub Actions deployment to EC2

The `CI` workflow runs backend tests, frontend lint/build, and Docker image builds for pull requests and pushes to `main`. The `CD` workflow publishes immutable commit-tagged backend and frontend images to GHCR after successful CI on `main`, then deploys them to EC2.

The EC2 deployment runs PostgreSQL and a dedicated reverse proxy as shared services, with separate blue and green frontend/backend stacks. Each release starts and health-checks the inactive stack before switching the proxy on port `80`; the previous healthy stack remains available for rollback. PostgreSQL uses a persistent named volume and is not part of either application stack.

### One-time GitHub and EC2 setup

1. Prepare an x86_64 EC2 instance with Docker Engine and the Docker Compose plugin. The configured SSH user must be able to run Docker. The workflows build `linux/amd64` images.
2. Add these GitHub repository secrets:
   - `EC2_HOST`: public DNS name or IP address.
   - `EC2_USER`: SSH user on the instance.
   - `EC2_SSH_KEY`: private SSH key matching a key installed for that user.
   - `EC2_KNOWN_HOSTS`: verified SSH host-key line for the instance.
   - `GHCR_USERNAME`: GitHub username that owns the pull token.
   - `GHCR_PULL_TOKEN`: GitHub Personal Access Token with `read:packages` permission.
   - `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`: production database values.
3. Ensure the EC2 security group allows inbound TCP port `80` for the application. Restrict SSH access to a trusted runner/network; avoid opening SSH broadly to the internet.
4. Ensure the repository's `GITHUB_TOKEN` has package write access (repository **Settings → Actions → General → Workflow permissions**).

Push to `main` to run CI; a successful CI run automatically publishes and blue-green deploys that exact commit. The app is served at `http://EC2_HOST`; the backend and PostgreSQL are not published. On an existing EC2 deployment, the shared Compose project reuses the `postgres_data` volume and its PostgreSQL container; keep the deployment directory and state files between releases.

To switch back to the retained stack from EC2, run:

```sh
cd "$HOME/contact-directory"
bash scripts/deploy.sh rollback
```

The deployment files are split into `compose.ec2.yml` (shared PostgreSQL and proxy), `compose.blue.yml`, and `compose.green.yml`. `scripts/deploy.sh` handles image pulls, startup checks, traffic switching, and rollback. The shared database is not stopped when either application environment is replaced.

## Run locally without Docker

For a local Spring Boot run, set `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, and `SPRING_DATASOURCE_PASSWORD` in the environment. The database must already exist and be reachable at that URL. Then start the backend from `backend/`:

```sh
./mvnw spring-boot:run
```

In another terminal, start the frontend from `frontend/`:

```sh
npm install
npm run dev
```

Open the Vite URL shown in the terminal (normally `http://localhost:5173`). Vite proxies `/api` requests to `http://localhost:8080`.

## API

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/records` | List records |
| `POST` | `/api/records` | Create a record |
| `PUT` | `/api/records/{id}` | Update a record |
| `DELETE` | `/api/records/{id}` | Delete a record |

Record fields are `name`, `email`, `phone`, and `address`.
