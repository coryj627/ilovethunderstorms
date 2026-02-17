# A11y MCP Service (Cloud Run)

This service is the black-box MCP backend for PR accessibility scans.

It accepts an OIDC-authenticated dispatch request from GitHub Actions, then performs:

1. PR metadata + changed file collection from GitHub API
2. Deterministic accessibility linting via `axe-linter` API
3. LLM assessment via Vertex Gemini 3 Pro (`gemini-3-pro-preview`)
4. Combined summary generation via Vertex Gemini 3 Pro
5. PR comment upsert on GitHub

## Endpoint Contract

- `POST /mcp/scan-pr`
- `GET /healthz`

Request and response schemas:

- `src/schemas/scan-request.schema.json`
- `src/schemas/scan-response.schema.json`

## Required Environment Variables

- `GITHUB_TOKEN`: token for reading PR/files and posting comments
- `AXE_LINTER_API_KEY`: API key for axe DevTools Linter service
- `EXPECTED_OIDC_AUDIENCE`: must match GitHub Action OIDC audience
- `GCP_PROJECT_ID`: project hosting Vertex API usage

## Optional Environment Variables

- `PORT` (default: `8080`)
- `AXE_LINTER_URL` (default: `https://axe-linter.deque.com`)
- `WORKFLOW_PATH_ALLOWLIST` (default: `.github/workflows/accessibility-scan.yaml`)
- `ALLOWED_REPOSITORIES` (CSV allowlist; empty means no repository allowlist)
- `VERTEX_LOCATION` (default: `us-east5`)
- `VERTEX_MODEL` (default: `gemini-3-pro-preview`)
- `COMMENT_MARKER` (default: `<!-- accessibility-scan-report -->`)
- `MAX_FILES` (default: `60`)
- `MAX_PATCH_CHARS` (default: `6000`)

## Local Run

```bash
cd mcp-a11y-service
npm ci
PORT=8080 \
GITHUB_TOKEN=... \
AXE_LINTER_API_KEY=... \
EXPECTED_OIDC_AUDIENCE=https://your-service-url \
GCP_PROJECT_ID=your-project-id \
node src/index.js
```

## Build + Deploy (Cloud Build, one command)

```bash
cd mcp-a11y-service
./scripts/build.sh

PROJECT_ID=your-project-id \
EXPECTED_OIDC_AUDIENCE=https://your-service-url \
GITHUB_TOKEN_SECRET=github-token \
AXE_LINTER_API_KEY_SECRET=axe-linter-api-key \
REGION=us-east5 \
SERVICE_NAME=a11y-mcp-service \
AR_REPOSITORY=a11y-services \
./scripts/deploy-via-cloudbuild.sh
```

The Cloud Build pipeline is defined in `cloudbuild.yaml`.

## Build + Deploy (direct gcloud)

```bash
cd mcp-a11y-service
./scripts/build.sh

PROJECT_ID=your-project-id \
EXPECTED_OIDC_AUDIENCE=https://your-service-url \
GITHUB_TOKEN_SECRET=github-token \
AXE_LINTER_API_KEY_SECRET=axe-linter-api-key \
REGION=us-east5 \
SERVICE_NAME=a11y-mcp-service \
AR_REPOSITORY=a11y-services \
./scripts/deploy.sh
```

## Terraform deployment

Terraform assets live in `infra/terraform/` and include a ready env/secret variable map for Cloud Run.

```bash
cd mcp-a11y-service/infra/terraform
cp terraform.tfvars.example terraform.tfvars
terraform init
terraform apply
```

## Security Model

Cloud Run is deployed as authenticated at the application layer.

- Service validates GitHub OIDC JWT signature via GitHub JWKS
- Enforces issuer + audience + repository + workflow claim checks
- Verifies payload against JSON schema before processing

If you need perimeter-level protection, front this service with an authenticated proxy/API gateway and keep claim checks in place.
