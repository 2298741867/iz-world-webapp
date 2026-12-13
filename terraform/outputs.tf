# SPDX-License-Identifier: Apache-2.0
# Copyright 2026 Izzuddin Stonewall Slaton (with Gemini)

output "hosting_url" {
  description = "Live Firebase Hosting default URL"
  value       = google_firebase_hosting_site.iz_world.default_url
}

output "hosting_site_name" {
  description = "Full Firebase Hosting site resource name"
  value       = google_firebase_hosting_site.iz_world.name
}

output "web_app_id" {
  description = "Registered Firebase Web App ID"
  value       = google_firebase_web_app.iz_world.app_id
}

output "backup_bucket_url" {
  description = "GCS backup bucket URL when enable_gcs_backup = true"
  value       = var.enable_gcs_backup ? google_storage_bucket.backup[0].url : null
}

output "ml_models_bucket_url" {
  description = "GCS TensorFlow / LiteRT model artifacts bucket URL when enable_ml_models_bucket = true"
  value       = var.enable_ml_models_bucket ? google_storage_bucket.ml_models[0].url : null
}

output "telemetry_apis_enabled" {
  description = "Enabled Google Cloud OpenTelemetry and observability APIs"
  value       = keys(google_project_service.telemetry_apis)
}

output "ai_studio_app_url" {
  description = "Linked Google AI Studio FederatedRewardsV2 live app URL"
  value       = var.ai_studio_app_url
}
