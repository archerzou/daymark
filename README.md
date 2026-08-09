# Daymark

Daymark is a polished React todo workspace paired with the existing .NET 10 vertical-slice API. Authentication, token refresh, search, sorting, pagination, task creation, description editing, completion, duplication, and deletion are wired end-to-end.

## Screenshots

**My day** — the daily workspace, with per-view counts, search, sorting, and status filters.

![Daymark's My day dashboard showing task counts, search and sort controls, and the empty state](screenshots/dashboard.png)

**New task** — capture a task with priority, an optional due date, and comma-separated labels.

![The New task panel with priority selection, due date picker, and labels field](screenshots/new_task.png)

## Run the full stack

Docker is the only prerequisite:

```bash
docker compose up -d --build
```

Then open:

- Daymark UI: http://localhost:4173
- API health: http://localhost:5000/health
- Grafana: http://localhost:3000

PostgreSQL migrations are applied automatically when the API starts. The UI sends API traffic through its own `/api` reverse proxy, so browsers do not need a special CORS configuration.

Stop the stack with `docker compose down`. Add `-v` only when you intentionally want to remove the PostgreSQL data volume as well.

## Local frontend development

Start the database and API with Docker, then run Vite locally:

```bash
docker compose up -d postgres observability web-api
cd src/Web.App
npm install
npm run dev
```

Vite serves the UI at http://localhost:5173 and proxies `/api` to http://localhost:5000. Override the local API target with `VITE_DEV_API_URL` when needed.

## Configuration

The Compose defaults are deliberately runnable for a local demo. For a public environment, copy `.env.example` to `.env` and replace at least `POSTGRES_PASSWORD` and `JWT_SECRET` with strong values.

Useful variables:

| Variable | Default | Purpose |
| --- | --- | --- |
| `APP_DOMAIN` | required in Dokploy | Public hostname used by the Traefik route |
| `UI_PORT` | `4173` | Host port for the Daymark UI |
| `API_PORT` | `5000` | Host port for direct API access |
| `GRAFANA_PORT` | `3000` | Host port for Grafana |
| `POSTGRES_DB` | `daymark` | PostgreSQL database name |
| `POSTGRES_USER` | `postgres` | PostgreSQL username |
| `POSTGRES_PASSWORD` | local demo value | PostgreSQL password |
| `JWT_SECRET` | local demo value | JWT signing secret |
| `UI_IMAGE` | `daymark-ui:local` | UI image name/tag |
| `API_IMAGE` | `daymark-api:local` | API image name/tag |

## Dokploy notes

The repository includes a production-specific Compose file and a complete Hostinger/Dokploy runbook:

- [`docker-compose.dokploy.yml`](docker-compose.dokploy.yml) keeps internal services private and configures the UI domain with Traefik labels.
- [`DEPLOYMENT_GUIDE.md`](DEPLOYMENT_GUIDE.md) covers local startup, SSH keys, Hostinger VPS/firewall setup, Dokploy installation, DNS, secrets, deployment, and verification.

The short version is:

1. Point Dokploy at this repository and use `docker-compose.dokploy.yml`.
2. Add the required production values in Dokploy's environment settings.
3. Set `APP_DOMAIN` to the hostname whose DNS `A` record points to the VPS.
4. Keep `web-api`, `postgres`, and `observability` internal unless direct public access is specifically needed.
5. Persist the named `postgres-data` volume.

The UI image is a multi-stage build: Node/Vite produces static assets and Nginx serves them. At runtime, Nginx reads `API_UPSTREAM` (defaulting to `http://web-api:8080`) and proxies `/api`, so the same frontend image can move between environments without rebuilding its JavaScript bundle.

## Verification

```bash
npm --prefix src/Web.App run build
dotnet build VerticalSlice.slnx
dotnet test VerticalSlice.slnx
docker compose config --quiet
```
