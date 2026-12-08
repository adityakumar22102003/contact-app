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
