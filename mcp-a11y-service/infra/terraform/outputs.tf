output "service_name" {
  value       = google_cloud_run_v2_service.a11y_mcp.name
  description = "Cloud Run service name."
}

output "service_url" {
  value       = google_cloud_run_v2_service.a11y_mcp.uri
  description = "Cloud Run base URL."
}

output "env_var_map" {
  value       = local.plain_env
  description = "Resolved non-secret env vars injected into Cloud Run."
}

output "secret_var_map" {
  value       = local.secret_env
  description = "Env var to Secret Manager name mapping."
  sensitive   = true
}
