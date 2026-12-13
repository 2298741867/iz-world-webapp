# SPDX-License-Identifier: Apache-2.0
# Copyright 2026 Izzuddin Stonewall Slaton (with Gemini)

variable "project_id" {
  description = "Google Cloud / Firebase Project ID"
  type        = string
  default     = "gen-lang-client-0883918808"
}

variable "region" {
  description = "Default Google Cloud region"
  type        = string
  default     = "us-central1"
}

variable "hosting_site_id" {
  description = "Firebase Hosting site ID (serves at <site_id>.web.app)"
  type        = string
  default     = "iz-world-calendar-2027"
}

variable "web_app_display_name" {
  description = "Display name of the Firebase Web App"
  type        = string
  default     = "iz-world-webapp"
}

variable "enable_gcs_backup" {
  description = "Provision a Google Cloud Storage backup bucket (requires active GCP billing)"
  type        = bool
  default     = false
}

variable "backup_bucket_name" {
  description = "Globally unique GCS bucket name for web bundle & notebook backups"
  type        = string
  default     = "iz-world-covenant-2027-backup"
}

variable "enable_secret_manager" {
  description = "Provision Google Secret Manager for GEMINI_API_KEY (requires active GCP billing)"
  type        = bool
  default     = false
}

variable "gemini_api_key" {
  description = "Gemini API key stored via write-only Secret Manager version (never persisted in state)"
  type        = string
  sensitive   = true
  default     = ""
}

variable "secret_version_revision" {
  description = "Bump to rotate the write-only Secret Manager version"
  type        = number
  default     = 1
}

variable "enable_telemetry_apis" {
  description = "Enable Google Cloud OpenTelemetry, Trace, Monitoring, and Logging APIs"
  type        = bool
  default     = false
}

variable "enable_ml_models_bucket" {
  description = "Provision a GCS bucket for TensorFlow.js / LiteRT model artifacts"
  type        = bool
  default     = false
}

variable "ml_models_bucket_name" {
  description = "Globally unique GCS bucket name for TensorFlow / LiteRT model artifacts"
  type        = string
  default     = "iz-world-covenant-2027-tf-models"
}

variable "ai_studio_app_url" {
  description = "Linked Google AI Studio FederatedRewardsV2 live app URL"
  type        = string
  default     = "https://federated-ai-rewards-covenant.ai.studio/"
}
