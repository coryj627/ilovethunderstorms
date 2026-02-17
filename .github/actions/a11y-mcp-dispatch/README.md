# A11y MCP Dispatch Action

This local composite action sends an OIDC-authenticated request from GitHub Actions to your black-box MCP service on GCP Cloud Run.

Inputs:

- `endpoint` (full URL including path, e.g. `https://service-xyz.a.run.app/mcp/scan-pr`)
- `audience`
- `pr_number`
- `llm_provider` (default `vertex-gemini`)
- `llm_model` (default `gemini-3-pro-preview`)
- `timeout_seconds`

Usage:

```yaml
- uses: ./.github/actions/a11y-mcp-dispatch
  with:
    endpoint: ${{ vars.A11Y_SCANNER_ENDPOINT }}
    audience: ${{ vars.A11Y_SCANNER_AUDIENCE }}
    pr_number: ${{ steps.pr.outputs.number }}
    llm_provider: vertex-gemini
    llm_model: gemini-3-pro-preview
```
