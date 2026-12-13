# SPDX-License-Identifier: Apache-2.0
# Copyright 2026 Izzuddin Stonewall Slaton (with Gemini)

terraform {
  required_version = ">= 1.11.0, < 2.0.0"

  cloud {
    organization = "Izzianity"

    workspaces {
      name = "Izzian-Way"
    }
  }

  required_providers {
    google = {
      source  = "hashicorp/google"
      version = ">= 6.22.0, < 7.0.0"
    }
    google-beta = {
      source  = "hashicorp/google-beta"
      version = ">= 6.22.0, < 7.0.0"
    }
  }
}

provider "google" {
  project = var.project_id
  region  = var.region
}

provider "google-beta" {
  project               = var.project_id
  region                = var.region
  user_project_override = true
}
