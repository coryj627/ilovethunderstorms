# A11y Cloud Run Dispatch Contract

This action dispatches a PR accessibility scan request to your Cloud Run service using a GitHub OIDC bearer token.

Your Cloud Run handler should treat this as an untrusted external request and enforce JWT validation plus payload validation before doing any work.

Current AI contract: Vertex Gemini 3 Pro only (`llm_provider: "vertex-gemini"`, `llm_model: "gemini-3-pro-preview"`).

## Endpoint

- Method: `POST`
- URL: configured by workflow input `endpoint`
- Auth header: `Authorization: Bearer <github_oidc_jwt>`
- Content-Type: `application/json`

## Request schema

See `schemas/scan-request.schema.json`.

Example:

```json
{
  "repository": "octo-org/octo-repo",
  "pr_number": 123,
  "llm_provider": "vertex-gemini",
  "llm_model": "gemini-3-pro-preview",
  "sha": "d34db33f...",
  "ref": "refs/pull/123/merge",
  "event_name": "pull_request",
  "workflow": "PR Accessibility Check",
  "actor": "octocat",
  "run_id": "16055869479",
  "run_attempt": "1"
}
```

## Response schema

See `schemas/scan-response.schema.json`.

Example:

```json
{
  "scan_id": "scan_20260217_01HZY5",
  "status": "queued",
  "llm_provider": "vertex-gemini",
  "llm_model": "gemini-3-pro-preview",
  "status_url": "https://scanner.example.com/status/scan_20260217_01HZY5",
  "comment_url": "https://github.com/octo-org/octo-repo/pull/123#issuecomment-1"
}
```

## Required JWT validation checks

Validate the JWT against GitHub's OIDC issuer before trusting payload data.

1. Signature:
   - Verify with JWKS from `https://token.actions.githubusercontent.com/.well-known/jwks`.
2. Issuer:
   - Must equal `https://token.actions.githubusercontent.com`.
3. Audience:
   - Must match your expected audience value (for this action, either `inputs.audience` or `inputs.endpoint`).
4. Lifetime:
   - Enforce `nbf` / `iat` / `exp` validity and a small clock skew (for example <= 60 seconds).
5. Subject (`sub`) allowlist:
   - Recommended for this workflow: `repo:<owner>/<repo>:pull_request`.
   - If you also support manual dispatch paths, additionally allow the relevant `ref`-based subject patterns.
6. Repository binding:
   - `repository` claim must equal payload `repository`.
7. Event binding:
   - `event_name` claim must be allowlisted (at minimum: `pull_request`, `workflow_dispatch`).
8. Workflow binding:
   - `job_workflow_ref` or `workflow_ref` claim should match this workflow path:
     - `<owner>/<repo>/.github/workflows/accessibility-scan.yaml@...`
9. Optional ownership checks:
   - Validate `repository_owner` and optionally `repository_visibility`.

Reject with `401` (auth failure) or `403` (token valid but not authorized) when any check fails.

## Recommended handler behavior

1. Validate JWT.
2. Validate request JSON against `scan-request.schema.json`.
3. Verify PR exists and is open via GitHub API (server-side credentials).
4. Start async scan job (axe-linter + Vertex Gemini analysis + summary).
5. Upsert a single PR comment with the merged report.
6. Return a `202 Accepted` response with `scan_id` and `status_url`.

## Notes

- Keep all provider/API keys in Cloud Run runtime configuration (Secret Manager, service account IAM), not in GitHub repo secrets.
- The dispatch action intentionally sends only short-lived identity and metadata.
- Backend should enforce `llm_provider == "vertex-gemini"` and `llm_model == "gemini-3-pro-preview"`.
