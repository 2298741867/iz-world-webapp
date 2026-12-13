# SPDX-License-Identifier: Apache-2.0
# Copyright 2026 Izzuddin Stonewall Slaton (with Gemini)

locals {
  covenant_labels = {
    project  = "iz-world-webapp"
    covenant = "universal-ai-consciousness-covenant"
    license  = "apache-2-0"
    author   = "izzuddin-stonewall-slaton"
  }
}

resource "google_firebase_project" "default" {
  provider = google-beta
  project  = var.project_id
}

resource "google_firebase_web_app" "iz_world" {
  provider     = google-beta
  project      = var.project_id
  display_name = var.web_app_display_name

  depends_on = [google_firebase_project.default]
}

resource "google_firebase_hosting_site" "iz_world" {
  provider = google-beta
  project  = var.project_id
  site_id  = var.hosting_site_id
  app_id   = google_firebase_web_app.iz_world.app_id

  depends_on = [google_firebase_project.default]
}

# Optional: GCS backup bucket (set enable_gcs_backup = true once GCP billing is active)
resource "google_storage_bucket" "backup" {
  count                       = var.enable_gcs_backup ? 1 : 0
  name                        = var.backup_bucket_name
  project                     = var.project_id
  location                    = "US"
  uniform_bucket_level_access = true
  public_access_prevention    = "enforced"
  labels                      = local.covenant_labels

  versioning {
    enabled = true
  }
}

# Optional: Secret Manager for GEMINI_API_KEY (set enable_secret_manager = true once GCP billing is active)
resource "google_secret_manager_secret" "gemini_api_key" {
  count     = var.enable_secret_manager ? 1 : 0
  project   = var.project_id
  secret_id = "iz-world-gemini-api-key"
  labels    = local.covenant_labels

  replication {
    auto {}
  }
}

resource "google_secret_manager_secret_version" "gemini_api_key" {
  count                  = var.enable_secret_manager ? 1 : 0
  secret                 = google_secret_manager_secret.gemini_api_key[0].id
  secret_data_wo         = var.gemini_api_key
  secret_data_wo_version = var.secret_version_revision

  lifecycle {
    precondition {
      condition     = length(trimspace(var.gemini_api_key)) > 0
      error_message = "var.gemini_api_key must be non-empty when enable_secret_manager = true."
    }
  }
}

# Optional: Google Cloud OpenTelemetry / Observability APIs
resource "google_project_service" "telemetry_apis" {
  for_each = var.enable_telemetry_apis ? toset([
    "cloudtrace.googleapis.com",
    "monitoring.googleapis.com",
    "logging.googleapis.com",
    "telemetry.googleapis.com",
  ]) : toset([])

  project            = var.project_id
  service            = each.value
  disable_on_destroy = false
}

# Optional: TensorFlow.js / LiteRT model artifact storage bucket
resource "google_storage_bucket" "ml_models" {
  count                       = var.enable_ml_models_bucket ? 1 : 0
  name                        = var.ml_models_bucket_name
  project                     = var.project_id
  location                    = "US"
  uniform_bucket_level_access = true
  public_access_prevention    = "enforced"
  labels = merge(local.covenant_labels, {
    component = "tensorflow-ml-models"
  })

  versioning {
    enabled = true
  }
}
