# Terraform Infrastructure — iZ.WorlD × Universal AI Consciousness Covenant

Infrastructure-as-Code (`Apache-2.0`) managing Firebase Hosting, Firebase Web App registration, optional Google Cloud Storage backups, optional Google Secret Manager (`GEMINI_API_KEY` via write-only `secret_data_wo`), and an optional permanent named Cloudflare Tunnel.

## 1. Validate Locally (No Credentials Required)

```bash
cd terraform
terraform init -backend=false
terraform fmt -check -recursive
terraform validate
```

## 2. Adopt Existing Firebase Resources (Import Once)

Your Firebase project, Web App, and Hosting site are already live. Import them into Terraform state before running `terraform plan` / `terraform apply`:

```bash
cd terraform
terraform init
terraform import google_firebase_project.default projects/gen-lang-client-0106820800
terraform import google_firebase_web_app.iz_world projects/gen-lang-client-0106820800/webApps/1:948352317865:web:06557defe2c301c3b7ecb8
terraform import google_firebase_hosting_site.iz_world projects/gen-lang-client-0106820800/sites/gen-lang-client-0106820800
terraform plan
```

## 3. Enable Optional GCS Backup & Secret Manager (Once Billing Is Active)

```bash
cp terraform.tfvars.example terraform.tfvars
# Set enable_gcs_backup = true and/or enable_secret_manager = true
source ~/.covenant-secrets.sh
terraform apply
```

## 4. Optional: Permanent Named Cloudflare Tunnel

Replace ephemeral `trycloudflare.com` URLs with a permanent custom domain:

```bash
cd terraform/cloudflare
export CLOUDFLARE_API_TOKEN="<your-token>"
terraform init
terraform apply \
  -var="cloudflare_account_id=<account-id>" \
  -var="cloudflare_zone_id=<zone-id>" \
  -var="tunnel_hostname=agents.yourdomain.com"

# Launch the permanent tunnel using the Terraform output token:
CLOUDFLARE_TUNNEL_TOKEN="$(terraform output -raw tunnel_token)" npm run tunnel
```
