# AVefi Frontend

> **This repository is part of the AVefi project.**  
> It includes the Nuxt 4 frontend (currently pinned to Nuxt 4.5.2) with full Docker support for local development and production deployment.

---

## Documentation And Handover

- [UX context](UX.md): product purpose, domain model, terminology, interaction rules, accessibility, and open UX questions.
- [Design context](DESIGN.md): implemented visual tokens, theme files, shared components, handbook alignment, and unresolved design conflicts.
- [Agent guide](AGENTS.md): repository context and source-of-truth rules for AI coding agents and contributors.
- [Documentation index](docs/README.md): map of architecture, UX, design, component, composable, and testing documentation.

New here? Start with **Getting started** below. For deeper context read `docs/README.md`, then `UX.md`, `DESIGN.md`, and `docs/repo-analysis/architecture.md`.

---

## Architecture overview

```mermaid
flowchart LR
    user(["Browser"])
    proxy["Traefik reverse proxy"]

    subgraph fe["This repository: Nuxt 4"]
        direction TB
        subgraph app["Vue app, server-rendered then in the browser"]
            search["Search /search<br/>vue-instantsearch + Searchkit"]
            detail["Work detail /res/:prefix/:id"]
            content["Home, FAQ, vocabulary,<br/>norm data, comparison"]
            login["Login state<br/>utils/auth"]
        end
        nitro["Nitro server /api/*<br/>suggestions, norm data, statistics,<br/>mail, news, press kit, sitemaps"]
        files[("Files in the repo<br/>vocabulary, tooltips, generated schema")]
    end

    subgraph be["Repository av-efi/api"]
        api["FastAPI backend"]
        db[("PostgreSQL<br/>sessions")]
    end

    es[("Elasticsearch")]
    pid["ePIC PID service"]
    ac["AcademicCloud login"]
    smtp["SMTP server"]
    feed["TIB news feed"]
    matomo["Matomo, after consent"]

    user --> proxy
    proxy -->|"pages and /api/*"| fe
    proxy -->|"/rest/v1/* and /auth/*"| api

    search -->|"POST /rest/v1/frontend/search"| proxy
    detail -->|"GET /rest/v1/frontend/view"| proxy
    login -->|"/auth/*"| proxy
    content -->|"/api/*"| nitro
    search -->|"suggestions"| nitro
    nitro --- files

    api --> es
    api --> db
    api --> pid
    api --> ac
    nitro -->|"direct queries"| es
    nitro -->|"statistics, sitemaps"| api
    nitro --> smtp
    nitro --> feed
    user -.-> matomo
```

Elasticsearch is reached on two paths: search and detail pages go through the backend, some `/api/elastic/*` routes of this repository query it directly.

---

## Getting started

The local stack has three parts, each in its own repository of the GitLab group [av-efi](https://gitlab.gwdg.de/av-efi):

| Part | Repository | Address |
|---|---|---|
| Traefik reverse proxy | `av-efi/reverse-proxy` | `localhost:8080` (entry point) |
| Backend API with PostgreSQL | `av-efi/api` | behind the proxy at `/rest/v1/` and `/auth/` |
| This frontend | `av-efi/frontend` | behind the proxy at `/` |

A local backend is needed because the public API does not allow browser requests from `localhost`.

### Contacts

For repository access, credentials and questions about the setup:

- Elias Oltmanns (GitLab: `eoltman`)
- Sven Bingert (GitLab: `sbinger1`)

### Prerequisites

- Access to the three repositories (see **Contacts**)
- Node.js 24 (see `.nvmrc`) with Corepack: `corepack enable`
- Docker (Docker Desktop with WSL2 on Windows)
- GWDG VPN, needed for Elasticsearch

### 1. Reverse proxy

In a checkout of `av-efi/reverse-proxy`:

```bash
docker compose up -d
```

This also creates the Docker network `proxy-network`, which the other parts join. Start it first.

### 2. Backend

In a checkout of `av-efi/api`:

```bash
cp config/config.ini.example config/config.ini
docker network create --opt mtu=1450 --internal db-network   # once
docker compose -f docker-compose.dev.yml up -d --build
```

The README of that repository is the reference if these steps differ.

### 3. Frontend

In this repository:

```bash
cp .env.example .env.local                      # then fill in the empty values
docker compose -f docker-compose.dev.yml up -d  # forwards the proxy to Nuxt on your machine
corepack enable
yarn install
yarn dev
```

Open **http://localhost:8080/**. Nuxt listens on port 3000, but opening it directly bypasses the proxy, so backend requests fail.

The values that are not in `.env.example` (Elasticsearch host and key, SMTP) come from the team (see **Contacts**).

### Branches and releases

```mermaid
flowchart LR
    schema["AV-EFI/av-efi-schema"] -->|"yarn generate:interfaces"| types["Generated types and vocabulary<br/>models/interfaces"]
    types --> code["Frontend code"]
    code -->|"push to testbed"| ciT["Pipeline:<br/>tests, image build"]
    ciT --> testbed["testbed.av-efi.net"]
    testbed -->|"verified: fast-forward main,<br/>tag deploy-prod-vX.Y.Z"| ciP["Pipeline:<br/>tests, image build"]
    ciP --> prod["www.av-efi.net"]
    prod --> mail["SMTP check and<br/>real test mail"]
```

| Step | Effect |
|---|---|
| Push to `testbed` | The pipeline tests, builds and deploys to https://testbed.av-efi.net |
| Push to `main` | Records the released state; starts no pipeline by itself |
| Tag `deploy-prod-vX.Y.Z` on that commit | Deploys to https://www.av-efi.net and runs a real mail smoke test |

A release is a fast-forward of `main` to the state tested on `testbed`, followed by the tag. Add user-visible changes to `RELEASE_NOTES.md`.

### Troubleshooting

`localhost:8080` answers `502 Bad Gateway` while `localhost:3000` works: the forwarding container cannot reach your machine. Restart it, or set the target explicitly (PowerShell, use your own host IP):

```powershell
$env:DEV_FORWARD_HOST="192.168.0.10"
docker compose -f docker-compose.dev.yml up -d
```

`502` on `/rest/v1/` only: the backend container is not running or has no VPN access to Elasticsearch.

Stale dependencies: delete `node_modules` and `.yarn/install-state.gz`, then run `yarn install`.

---

## 🧪 Testing and Data-Quality Reports

This repository has three test families:

- **Unit tests** — component and API contract behavior (`tests/unit/`)
- **E2e / backend contract tests** — live backend API regression + OpenAPI contract + facet combination 500-error guards (`tests/e2e/api/`)
- **Elasticsearch data-quality reporting** — non-blocking report suite (`tests/data-quality/`)

### Quick commands

```bash
yarn test:ci:fast          # zero-warning lint + unit — required CI gate
yarn test:ci:api           # backend API contract + edge-case lanes
yarn test:data-quality:report
```

### E2e / backend contract tests

All API e2e tests run against the live backend (`https://www.av-efi.net/rest/v1` by default).  
Override with `E2E_BACKEND_BASE` and set `PLAYWRIGHT_NO_WEBSERVER=true` to skip starting a local server:

```bash
$env:PLAYWRIGHT_NO_WEBSERVER="true"
$env:E2E_BACKEND_BASE="https://www.av-efi.net/rest/v1"
npx playwright test tests/e2e/api/ --reporter=list
```

Use `yarn test:e2e:api --list` and `yarn test:e2e:api:edge --list` to inspect the current live-backend contract count before relying on older pass/skip baselines. As of 2026-12-17, `test:e2e:api` lists 39 tests and `test:e2e:api:edge` lists 6 tests.

#### Facet alias note

`creators` is accepted natively by the backend. No alias mapping is needed at the frontend layer — `mapFacetAttributeForBackend` is now a pass-through.

### Data-quality reports

Human-readable explanation of the data-quality suite:

- it is a reporting suite, not a deployment gate
- it checks for patterns that usually indicate quality risk (missing fields, malformed IDs, placeholder-like titles, duplicate identifiers)
- heuristic findings are warning signals for triage and sampling, not guaranteed defects
- output is written as markdown so each stakeholder can read only the view they need

Generated outputs:

- `logs/data-quality/quality-statistics.md`: full technical report
- `logs/data-quality/quality-failing-identifiers.md`: sampled failing document handles per rule
- `logs/data-quality/quality-snapshot.json`: trend baseline/deltas
- `logs/data-quality/stakeholders/*.md`: focused stakeholder views (frontend-ux, backend, data-engineer, project-manager, data-delivering-institutions)

For detailed test structure and environment knobs, see `tests/README.md`.

---

## Security Note (Temporary CMS Hardening)

The CMS mutation endpoint is guarded behind an explicit feature switch as a temporary control:

- `CMS_MUTATIONS_ENABLED=false` by default (recommended until authorization rollout is completed)
- affected endpoint:
  - `PUT /api/cms/usertooltips`
- mutation requests also require same-origin headers (`Origin`/`Referer`) and optionally accept extra trusted origins via:
  - `CMS_MUTATION_ORIGIN_ALLOWLIST=https://example-a,https://example-b`

This is intended as a stopgap while full admin authorization is being finalized.

---

## Change Finalization Workflow

When a change is considered "done", this repo expects all three steps below:

1. Update or add tests for the changed behavior.
2. Run the relevant local test commands (at least the impacted suite).
3. Update documentation to reflect the new runtime and operational status.

Minimum checklist before merge:

- behavior changes in API/UI/composables must have matching unit/e2e coverage
- security-relevant changes must update both guards and tests
- environment variable changes must be reflected in:
  - `.env.tmpl`
  - `tests/README.md` environment knobs
  - this `README.md` when operational workflow changes

For CI lane details and test commands, see `tests/README.md`.

---

© AVefi Project 2026
