# SPDX-License-Identifier: Apache-2.0
# Copyright 2026 Izzuddin Stonewall Slaton (with Gemini)

variable "aws_region" {
  description = "AWS region where the HCP Terraform Plan Analyzer Run Task is deployed"
  type        = string
  default     = "us-east-1"
}

variable "hcp_tf_org" {
  description = "HCP Terraform (Terraform Cloud) organization name"
  type        = string
  default     = "Izzianity"
}
