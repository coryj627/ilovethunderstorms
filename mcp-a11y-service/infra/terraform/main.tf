provider "google" {
  project = var.project_id
  region  = var.region
}

locals {
  plain_env = merge(
    {
      EXPECTED_OIDC_AUDIENCE = var.expected_oidc_audience
      WORKFLOW_PATH_ALLOWLIST = var.workflow_path_allowlist
      GCP_PROJECT_ID           = var.project_id
      VERTEX_LOCATION          = var.vertex_location
      VERTEX_MODEL             = var.vertex_model
      MAX_FILES                = tostring(var.max_files)
      MAX_PATCH_CHARS          = tostring(var.max_patch_chars)
    },
    length(var.allowed_repositories) > 0 ? {
      ALLOWED_REPOSITORIES = join(",", var.allowed_repositories)
    } : {}
  )

  secret_env = {
    GITHUB_TOKEN       = var.github_token_secret_name
    AXE_LINTER_API_KEY = var.axe_linter_api_key_secret_name
  }
}

resource "google_cloud_run_v2_service" "a11y_mcp" {
  name                = var.service_name
  location            = var.region
  ingress             = "INGRESS_TRAFFIC_ALL"
  deletion_protection = false

  template {
    containers {
      image = var.container_image

      dynamic "env" {
        for_each = local.plain_env
        content {
          name  = env.key
          value = env.value
        }
      }

      dynamic "env" {
        for_each = local.secret_env
        content {
          name = env.key
          value_source {
            secret_key_ref {
              secret  = env.value
              version = "latest"
            }
          }
        }
      }
    }

    service_account = var.service_account_email != "" ? var.service_account_email : null
  }
}

resource "google_cloud_run_v2_service_iam_member" "public_invoker" {
  count    = var.allow_unauthenticated ? 1 : 0
  name     = google_cloud_run_v2_service.a11y_mcp.name
  location = google_cloud_run_v2_service.a11y_mcp.location
  role     = "roles/run.invoker"
  member   = "allUsers"
}
