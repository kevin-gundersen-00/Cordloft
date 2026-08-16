# Cordloft

Cordloft is a TypeScript fullstack app for marine cordage lofts. NestJS serves the API; React provides the splice board for dock lines, sheets, and halyards from quote through delivery.

## Stack

- **API:** NestJS, class-validator, in-memory store
- **Web:** React 19, Vite, TypeScript
- **Tooling:** npm scripts via `--prefix`

## Features

- Create splice jobs with vessel, line type, diameter, length, and splice style
- Status workflow: quoted → measuring → splicing → whipping → ready → delivered
- Advance helpers plus dedicated measure / splice / whip / ready / deliver endpoints
- Filter by status, line type, splice type, tag, or free-text search
- CORS-enabled API for local Vite development
- Seeded demo jobs on API startup

## Architecture

```
web (React / Vite :5173)
        │
        ▼
api (NestJS :3000)
        │
        ├── HealthController
        └── JobsModule
              ├── JobsController
              └── JobsService (in-memory)
```

## Project layout

```
cordloft/
├── api/                 # NestJS API
│   └── src/jobs/
├── web/                 # React client
│   └── src/
├── package.json
├── LICENSE
└── README.md
```

## Setup

```bash
git clone https://github.com/<your-username>/cordloft.git
cd cordloft

npm install --prefix api
npm install --prefix web
```

Optional web env:

```bash
# web/.env
VITE_API_URL=http://localhost:3000
```

## Run

Terminal 1 — API:

```bash
npm run start:dev --prefix api
```

Terminal 2 — web:

```bash
npm run dev --prefix web
```

- Web: http://localhost:5173
- API: http://localhost:3000
- Health: http://localhost:3000/health

## API overview

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/health` | Liveness check |
| `GET` | `/api/jobs` | List jobs (`status`, `line`, `splice`, `tag`, `q`) |
| `POST` | `/api/jobs` | Create a job |
| `GET` | `/api/jobs/:id` | Get one job |
| `PATCH` | `/api/jobs/:id` | Update a job |
| `DELETE` | `/api/jobs/:id` | Delete a job |
| `POST` | `/api/jobs/:id/advance` | Move to next status |
| `POST` | `/api/jobs/:id/measure` | quoted → measuring |
| `POST` | `/api/jobs/:id/splice` | measuring → splicing |
| `POST` | `/api/jobs/:id/whip` | splicing → whipping |
| `POST` | `/api/jobs/:id/ready` | whipping → ready |
| `POST` | `/api/jobs/:id/deliver` | ready → delivered |

### Example

```bash
curl -X POST http://localhost:3000/api/jobs \
  -H "Content-Type: application/json" \
  -d "{\"code\":\"CL-210\",\"customer\":\"Sam Ortega\",\"vessel\":\"North Wind\",\"lineType\":\"mooring\",\"spliceType\":\"eye\",\"diameterMm\":18,\"lengthM\":20,\"dueOn\":\"2026-09-01\",\"tags\":[\"club\"]}"

curl -X POST http://localhost:3000/api/jobs/<job-id>/advance
```

## Tests

```bash
npm test --prefix api
```

## License

MIT
