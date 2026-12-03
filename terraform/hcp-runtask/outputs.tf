# SPDX-License-Identifier: Apache-2.0
# Copyright 2026 Izzuddin Stonewall Slaton (with Gemini)

output "runtask_endpoint_url" {
  description = "HCP Terraform Run Task endpoint URL exported by aws-ia/runtask-tf-plan-analyzer/aws"
  value       = module.runtask-tf-plan-analyzer.runtask_url
}
