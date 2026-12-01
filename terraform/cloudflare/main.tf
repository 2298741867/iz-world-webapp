# SPDX-License-Identifier: Apache-2.0
# Copyright 2026 Izzuddin Stonewall Slaton (with Gemini)
#
# Optional standalone Terraform stack for a permanent named Cloudflare Tunnel
# linking http://127.0.0.1:4173 (agents/tunnel-server.mjs) to a custom subdomain.

terraform {
  required_version = ">= 1.11.0"

  required_providers {
    cloudflare = {
      source  = "cloudflare/cloudflare"
      version = "~> 4.40"
    }
    random = {
      source  = "hashicorp/random"
      version = "~> 3.6"
    }
  }
}

provider "cloudflare" {
  # Uses CLOUDFLARE_API_TOKEN from environment
}

variable "cloudflare_account_id" {
  description = "Cloudflare Account ID"
  type        = string
}

variable "cloudflare_zone_id" {
  description = "Cloudflare DNS Zone ID for your domain"
  type        = string
}

variable "tunnel_hostname" {
  description = "Public hostname for the agent tunnel (e.g. agents.izworld.org)"
  type        = string
}

variable "local_origin_url" {
  description = "Local origin URL served by agents/tunnel-server.mjs"
  type        = string
  default     = "http://127.0.0.1:4173"
}

resource "random_id" "tunnel_secret" {
  byte_length = 32
}

resource "cloudflare_zero_trust_tunnel_cloudflared" "iz_world" {
  account_id = var.cloudflare_account_id
  name       = "iz-world-agent-tunnel"
  secret     = random_id.tunnel_secret.b64_std
}

resource "cloudflare_zero_trust_tunnel_cloudflared_config" "iz_world" {
  account_id = var.cloudflare_account_id
  tunnel_id  = cloudflare_zero_trust_tunnel_cloudflared.iz_world.id

  config {
    ingress_rule {
      hostname = var.tunnel_hostname
      service  = var.local_origin_url
    }
    ingress_rule {
      service = "http_status:404"
    }
  }
}

resource "cloudflare_record" "iz_world_tunnel_dns" {
  zone_id = var.cloudflare_zone_id
  name    = var.tunnel_hostname
  type    = "CNAME"
  content = "${cloudflare_zero_trust_tunnel_cloudflared.iz_world.id}.cfargotunnel.com"
  proxied = true
}

output "tunnel_id" {
  description = "Cloudflare Tunnel ID"
  value       = cloudflare_zero_trust_tunnel_cloudflared.iz_world.id
}

output "tunnel_token" {
  description = "Token to pass as CLOUDFLARE_TUNNEL_TOKEN when running npm run tunnel"
  value       = cloudflare_zero_trust_tunnel_cloudflared.iz_world.tunnel_token
  sensitive   = true
}

output "tunnel_url" {
  description = "Permanent HTTPS URL routed to your local iZ.WorlD agent server"
  value       = "https://${var.tunnel_hostname}"
}
