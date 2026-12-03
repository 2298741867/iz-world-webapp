# SPDX-License-Identifier: Apache-2.0
# Copyright 2026 Izzuddin Stonewall Slaton (with Gemini)

module "runtask-tf-plan-analyzer" {
  source  = "aws-ia/runtask-tf-plan-analyzer/aws"
  version = "1.1.0"

  aws_region = var.aws_region
  hcp_tf_org = var.hcp_tf_org
}
