#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

: "${PROJECT_ID:?Set PROJECT_ID}"
: "${EXPECTED_OIDC_AUDIENCE:?Set EXPECTED_OIDC_AUDIENCE}"
: "${GITHUB_TOKEN_SECRET:?Set GITHUB_TOKEN_SECRET (Secret Manager secret name)}"
: "${AXE_LINTER_API_KEY_SECRET:?Set AXE_LINTER_API_KEY_SECRET (Secret Manager secret name)}"

REGION="${REGION:-us-east5}"
SERVICE_NAME="${SERVICE_NAME:-a11y-mcp-service}"
AR_REPOSITORY="${AR_REPOSITORY:-a11y-services}"
VERTEX_LOCATION="${VERTEX_LOCATION:-us-east5}"
VERTEX_MODEL="${VERTEX_MODEL:-gemini-3-pro-preview}"
WORKFLOW_PATH_ALLOWLIST="${WORKFLOW_PATH_ALLOWLIST:-.github/workflows/accessibility-scan.yaml}"
MAX_FILES="${MAX_FILES:-60}"
MAX_PATCH_CHARS="${MAX_PATCH_CHARS:-6000}"

GIT_SHA="$(git rev-parse --short=12 HEAD 2>/dev/null || date +%Y%m%d%H%M%S)"
IMAGE_URI="${REGION}-docker.pkg.dev/${PROJECT_ID}/${AR_REPOSITORY}/${SERVICE_NAME}:${GIT_SHA}"

printf 'Building image: %s\n' "$IMAGE_URI"
gcloud builds submit --tag "$IMAGE_URI" .

printf 'Deploying service: %s\n' "$SERVICE_NAME"
gcloud run deploy "$SERVICE_NAME" \
  --project "$PROJECT_ID" \
  --region "$REGION" \
  --platform managed \
  --image "$IMAGE_URI" \
  --allow-unauthenticated \
  --set-env-vars "EXPECTED_OIDC_AUDIENCE=${EXPECTED_OIDC_AUDIENCE},WORKFLOW_PATH_ALLOWLIST=${WORKFLOW_PATH_ALLOWLIST},GCP_PROJECT_ID=${PROJECT_ID},VERTEX_LOCATION=${VERTEX_LOCATION},VERTEX_MODEL=${VERTEX_MODEL},MAX_FILES=${MAX_FILES},MAX_PATCH_CHARS=${MAX_PATCH_CHARS}" \
  --set-secrets "GITHUB_TOKEN=${GITHUB_TOKEN_SECRET}:latest,AXE_LINTER_API_KEY=${AXE_LINTER_API_KEY_SECRET}:latest"

printf 'Deploy complete.\n'
