variable "project_id" {
  type        = string
  description = "GCP project ID for Cloud Run and related resources."
}

variable "region" {
  type        = string
  description = "Cloud Run deployment region."
  default     = "us-east5"
}

variable "service_name" {
  type        = string
  description = "Cloud Run service name."
  default     = "a11y-mcp-service"
}

variable "container_image" {
  type        = string
  description = "Container image URI in Artifact Registry."
}

variable "service_account_email" {
  type        = string
  description = "Optional service account email for Cloud Run runtime."
  default     = ""
}

variable "allow_unauthenticated" {
  type        = bool
  description = "Whether to grant allUsers run.invoker. Keep true if service validates OIDC at app layer."
  default     = true
}

variable "expected_oidc_audience" {
  type        = string
  description = "Expected audience claim for GitHub OIDC JWT."
}

variable "workflow_path_allowlist" {
  type        = string
  description = "Workflow path that must appear in GitHub token workflow claims."
  default     = ".github/workflows/accessibility-scan.yaml"
}

variable "allowed_repositories" {
  type        = list(string)
  description = "Optional repository allowlist in owner/repo form."
  default     = []
}

variable "vertex_location" {
  type        = string
  description = "Vertex region for Gemini calls."
  default     = "us-east5"
}

variable "vertex_model" {
  type        = string
  description = "Gemini model ID."
  default     = "gemini-3-pro-preview"
}

variable "max_files" {
  type        = number
  description = "Max changed files to analyze."
  default     = 60
}

variable "max_patch_chars" {
  type        = number
  description = "Max patch characters per file to send to model."
  default     = 6000
}

variable "github_token_secret_name" {
  type        = string
  description = "Secret Manager secret name containing GitHub token."
}

variable "axe_linter_api_key_secret_name" {
  type        = string
  description = "Secret Manager secret name containing axe-linter API key."
}
