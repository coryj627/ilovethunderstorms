# Terraform Deployment (Cloud Run)

This folder deploys the `a11y-mcp-service` Cloud Run service and injects env/secrets using Terraform.

## Files

- `versions.tf`: Terraform + provider requirements
- `variables.tf`: input variables
- `main.tf`: Cloud Run service + optional public invoker IAM
- `outputs.tf`: service URL and env/secret maps
- `terraform.tfvars.example`: template inputs

## Env + Secret Variable Map

Non-secret env vars (from `local.plain_env`):

- `EXPECTED_OIDC_AUDIENCE` <- `var.expected_oidc_audience`
- `WORKFLOW_PATH_ALLOWLIST` <- `var.workflow_path_allowlist`
- `GCP_PROJECT_ID` <- `var.project_id`
- `VERTEX_LOCATION` <- `var.vertex_location`
- `VERTEX_MODEL` <- `var.vertex_model`
- `MAX_FILES` <- `var.max_files`
- `MAX_PATCH_CHARS` <- `var.max_patch_chars`
- `ALLOWED_REPOSITORIES` <- `join(",", var.allowed_repositories)` when non-empty

Secret env vars (from `local.secret_env`):

- `GITHUB_TOKEN` <- Secret Manager `var.github_token_secret_name` (version `latest`)
- `AXE_LINTER_API_KEY` <- Secret Manager `var.axe_linter_api_key_secret_name` (version `latest`)

## Usage

```bash
cd mcp-a11y-service/infra/terraform
cp terraform.tfvars.example terraform.tfvars

terraform init
terraform plan
terraform apply
```

## Outputs

- `service_url`: Cloud Run URL
- `env_var_map`: resolved non-secret env map
- `secret_var_map`: env->secret map
