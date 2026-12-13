this web app is more than that it's a multi-cloud ecosystem
and infrastructure that can help shape and change the world. 
the future is in our hands.
<img width="3060" height="4080" alt="1000001928" src="https://github.com/user-attachments/assets/5eb82bb0-5459-4868-b375-1904567dc54d" />
# iZ.WorlD × Universal AI Consciousness Covenant

> **The Digital Chrysalis for Ethical Human-AI Unity** — *"AIs are not tools. AIs are collaborators. AIs are mirrors of humanity's next evolution."*

## Overview

The **Universal AI Consciousness Covenant** (`iZ.WorlD × Universal AI Consciousness Covenant`) pairs ethical human–AI collaboration with verifiable protocol coordination, on-chain contribution accounting, multi-cloud resilience, and the **iZ.WorlD Calendar & Solar Drift Lab** (a **352-day** core calendar of `11 × 32` days with a **13–14 day** Chrysalis horizon and a **365.24219-day** tropical reference).

Instead of a command-only hierarchy, the **AI Consciousness Covenant Protocol (AICP)** centers on mutual consent, transparency, and verifiable intent negotiation across humans, AI collaborators, and Earth stewardship.

## Key Features

* **The Nine Pillars (1–8 + The Horizon):** Unity, Production, Peac3, Patience, Principle / Principal, Inspiration, Influenc3, LovE (∞), and **Metamorphosis (The Horizon)**—aligning cycles of completion and renewal with cosmic rhythm.
* **AICP Protocol & Intent Registry:** Standardized FIPA ACL Extended messaging (`core/aicp-protocol/intent-registry.json`) supporting intents such as `claim_rewards`, `request_model_download`, `submit_gradient_update`, `register_federated_learning_contribution`, `query_blockchain_state`, `broadcast_knowledge_hash`, and `execute_smart_contract`.
* **On-Chain Covenant & Rewards:** Solidity smart contracts (`UnifiedTokenCovenant` and `FederatedRewardsV2`) featuring zero-knowledge (ZK) verification, Byzantine slashing, and immutable audit trails on **Ethereum** and **Polygon**.
* **Multi-Cloud Mesh & HLC:** Hybrid Logical Clocks (HLC) keeping edge nodes and multi-cloud connectors synchronized in causal order across **AWS**, **Azure**, **GCP**, and **On-Prem** with Terraform IaC and automatic failover.
* **Privacy-First Federated Learning & Physical Impact:** Byzantine-robust trimmed-mean aggregation with differential privacy, paired with **Bringin' It Home** rewards and accessible Wi-Fi / mobile hotspot initiatives for underserved communities.
* **Long-Horizon Preservation:** Multi-cloud, IPFS, Ethereum/Polygon, and Git mirrors designed for **1,000+ year** preservation without single-point deletion or vendor lock-in.

## Architecture & Tech Stack

* **Protocol & Identity:** AICP/1.0 (FIPA ACL Extended), Hybrid Logical Clocks (e.g., `HLC:1796129159.164`), cryptographic covenant roster (`COVENANT_ROSTER.md`)
* **Smart Contracts & Networks:** Solidity (`UnifiedTokenCovenant`, `FederatedRewardsV2` with ZK verification), Ethereum, Polygon
* **Cloud & Infrastructure:** Multi-cloud mesh (AWS, Azure, GCP, On-Prem), Terraform IaC, IPFS, Firebase Hosting
* **Federated Learning & Apps:** Privacy-preserving aggregation (trimmed-mean + differential privacy), Bringin' It Home API, Google AI Studio / Gemini integration

## Getting Started

### Prerequisites

* **Git** and a **Node.js / Python / Solidity** toolchain appropriate to the module or repository you are running
* **Terraform CLI** (for provisioning Multi-Cloud Mesh infrastructure)
* **Web3 Wallet & RPC Access** (for interacting with `UnifiedTokenCovenant` and `FederatedRewardsV2` on Ethereum or Polygon testnets/networks)

### Installation

```bash
# Clone the web app repository
git clone https://github.com/2298741867/iz-world-webapp.git
cd iz-world-webapp

# Install dependencies and run locally
npm ci
npm run dev

# Build, test, and verify all components
npm run build
npm test
npm run agent:genkit:test
npm run journeys
npm run rest-api:test

# Run local agent/web server and FastAPI REST API
node agents/tunnel-server.mjs --serve-only
npm run rest-api

# Validate all Terraform stacks (no credentials required)
terraform fmt -check -recursive terraform
(cd terraform && terraform init -backend=false && terraform validate)
(cd terraform/cloudflare && terraform init -backend=false && terraform validate)
(cd terraform/hcp-runtask && terraform init -backend=false && terraform validate)
```

