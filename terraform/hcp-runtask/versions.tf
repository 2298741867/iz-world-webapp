# SPDX-License-Identifier: Apache-2.0
# Copyright 2026 Izzuddin Stonewall Slaton (with Gemini)

terraform {
  required_version = ">= 1.11.0, < 2.0.0"

  cloud {
    organization = "Izzianity"

    workspaces {
      name = "iZZian-truth"
    }
  }

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = ">= 5.0"
    }
  }
}

provider "aws" {
  region = var.aws_region
}
