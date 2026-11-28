# AWS Deployment Runbook

This runbook provisions and operates DigiTwin on AWS with:

- **ECS Fargate** for the API and web containers (no servers to patch)
- **RDS PostgreSQL 15** in private subnets
- **Application Load Balancer** with same-origin path routing
- **ECR** for images, **Secrets Manager** for runtime secrets
- **CloudWatch Logs** for both services
- **Terraform** for repeatable infrastructure
- **GitHub Actions** for image builds/deploys

The stack is usable **before** final domains exist: Terraform outputs the
ALB DNS name and the app runs over HTTP. When the real hosting/deployment
addresses arrive, add a certificate + domains and re-apply (see
[“When the real addresses arrive”](#when-the-real-addresses-arrive)).

Mobile (Expo) is built by EAS, not ECS. Point `EXPO_PUBLIC_API_URL` at the
same API origin the web app uses.

---

## 1. Prerequisites

- AWS account with permissions to create VPC/ECS/RDS/ALB/ECR/Secrets/IAM
- [Terraform](https://developer.hashicorp.com/terraform/install) 1.6+
- AWS CLI v2 (`aws configure` or SSO)
- Docker (only for manual image builds; CI builds too)
- Node 22 + `uv` for local verification

Recommended one-time remote state:

```bash
aws s3api create-bucket --bucket <your-tf-state-bucket> --region ap-south-1 \
  --create-bucket-configuration LocationConstraint=ap-south-1
aws s3api put-bucket-versioning --bucket <your-tf-state-bucket> \
  --versioning-configuration Status=Enabled
aws dynamodb create-table --table-name terraform-locks \
  --attribute-definitions AttributeName=LockID,AttributeType=S \
  --key-schema AttributeName=LockID,KeyType=HASH \
  --billing-mode PAY_PER_REQUEST --region ap-south-1
```

Uncomment the `backend "s3"` block in `infra/terraform/versions.tf` and fill
in the bucket/table names.

---

## 2. Provision infrastructure

```bash
cd infra/terraform
cp terraform.tfvars.example terraform.tfvars
# edit terraform.tfvars (region, sizing, optional domains)

terraform init
terraform plan -out=prod.tfplan
terraform apply prod.tfplan
```

Notes:

- The first apply creates the ECR repositories. The ECS services reference
  `<repo>:latest`, which may not exist yet. Tasks will start as soon as the
  first image is pushed (step 3).
- Terraform generates the database password and JWT secret, stores them in
  Secrets Manager, and injects them into the API task. They are never in
  git or task definitions. **Terraform state still contains the generated
  password** — use an encrypted S3 backend and restrict access to it.
- RDS is private. Only ECS tasks in the same VPC can reach it.
- The ALB routes `/api/*`, `/health`, and `/metrics` to the API; everything
  else goes to the web app. This is why the web app can use its own origin
  as the API URL (no CORS needed in the default setup).

Capture outputs:

```bash
terraform output
```

---

## 3. Build and push images

### Option A — GitHub Actions (recommended)

1. Create an IAM role for GitHub OIDC with permission to:
   - push/pull the two ECR repositories
   - `ecs:UpdateService`, `ecs:DescribeServices`, `ecs:DescribeTasks`
   - pass the ECS roles created by Terraform
2. Set repository **variables**:

   | Variable | Value |
   |---|---|
   | `AWS_REGION` | e.g. `ap-south-1` |
   | `ECR_API_REPOSITORY` | `terraform output -raw ecr_api_repository_url` |
   | `ECR_WEB_REPOSITORY` | `terraform output -raw ecr_web_repository_url` |
   | `ECS_CLUSTER` | `terraform output -raw ecs_cluster_name` |
   | `ECS_API_SERVICE` | `terraform output -raw ecs_api_service_name` |
   | `ECS_WEB_SERVICE` | `terraform output -raw ecs_web_service_name` |
   | `NEXT_PUBLIC_API_URL` | web origin, or leave empty (runtime `API_URL` is authoritative) |

3. Set repository **secret** `AWS_DEPLOY_ROLE_ARN`.
4. Run **Actions → deploy-aws → Run workflow**.

Minimal trust policy (replace the repo and account id):

```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Principal": {
      "Federated": "arn:aws:iam::<account-id>:oidc-provider/token.actions.githubusercontent.com"
    },
    "Action": "sts:AssumeRoleWithWebIdentity",
    "Condition": {
      "StringEquals": {
        "token.actions.githubusercontent.com:aud": "sts.amazonaws.com"
      },
      "StringLike": {
        "token.actions.githubusercontent.com:sub": "repo:<org>/<repo>:ref:refs/heads/main"
      }
    }
  }]
}
```

Attach a policy allowing `ecr:GetAuthorizationToken`, the ECR
push/pull actions on the two repositories, `ecs:UpdateService` /
`ecs:DescribeServices` on the two services, and `iam:PassRole` for the
Terraform-created execution/task roles. Narrow the resources to the
Terraform outputs rather than using wildcards.

The workflow builds both images, pushes SHA + `latest` tags, forces a new
ECS deployment, and waits for steady state.

### Option B — manual

```bash
AWS_REGION=ap-south-1
API_REPO=$(terraform -chdir=infra/terraform output -raw ecr_api_repository_url)
WEB_REPO=$(terraform -chdir=infra/terraform output -raw ecr_web_repository_url)
TAG=$(git rev-parse --short HEAD)

aws ecr get-login-password --region "$AWS_REGION" \
  | docker login --username AWS --password-stdin "${API_REPO%%/*}"

docker build -f apps/api/Dockerfile -t "$API_REPO:$TAG" .
docker build -f apps/web/Dockerfile -t "$WEB_REPO:$TAG" .
docker push "$API_REPO:$TAG"
docker push "$WEB_REPO:$TAG"

aws ecs update-service --cluster "$(terraform -chdir=infra/terraform output -raw ecs_cluster_name)" \
  --service "$(terraform -chdir=infra/terraform output -raw ecs_api_service_name)" \
  --force-new-deployment
aws ecs update-service --cluster "$(terraform -chdir=infra/terraform output -raw ecs_cluster_name)" \
  --service "$(terraform -chdir=infra/terraform output -raw ecs_web_service_name)" \
  --force-new-deployment
```

---

## 4. Database migrations and demo data

The API image runs Alembic on boot because the task definition sets
`RUN_MIGRATIONS=true`. Catalog seeds run when `SEED_ON_STARTUP=true`.

- Keep **one** API task while migrations run on boot (`api_desired_count = 1`).
  Two tasks starting together can race on the migration lock. For
  multi-task API deployments, run migrations as a separate one-off ECS task
  before rolling the service.
- The demo seeder refuses `ENV=production` unless `--force` is passed. It is
  **not** run in the ECS task; use it only for a non-public staging stack:

```bash
aws ecs run-task --cluster <cluster> --launch-type FARGATE \
  --task-definition <api-task-def> --network-configuration '...' \
  --overrides '{"containerOverrides":[{"name":"api","command":["sh","-c",".venv/bin/python -m digitwin.seed_demo --force"]}]}'
```

- Check `/health` after deploy. It returns `503` while the database is
  unreachable; the ALB stops routing traffic until it recovers.

---

## 5. Verify the deployment

```bash
ALB=$(terraform -chdir=infra/terraform output -raw alb_dns_name)
curl -i "http://$ALB/health"          # {"ok":true,"db":"up",...}
curl -I "http://$ALB/"                # web app
curl -i "http://$ALB/api/v1/auth/login"  # API route (405/422 is expected)
```

Open the web origin in a browser and complete register → onboarding → Twin.
Point a mobile build at `terraform output -raw mobile_api_url`.

---

## 6. When the real addresses arrive

1. Request/import an ACM certificate covering the hostnames (same region as
   the ALB).
2. Add DNS records (or let Terraform manage them):
   - `api_domain`, `web_domain`, `hosted_zone_id`, `certificate_arn`
   - `cors_origins` only if the web and API use different origins.
   - Set **both** domains, or only `web_domain`. A dedicated `api_domain`
     without a `web_domain` leaves the web app on the ALB DNS name, which
     the certificate may not cover.
3. `terraform apply`.
4. Update the GitHub `NEXT_PUBLIC_API_URL` variable if you want the build-time
   fallback to match; runtime `API_URL` already points at the ALB host, so
   this is optional.
5. Rebuild the mobile app with:

   ```bash
   cd apps/mobile
   eas env:create --name production --visibility plaintext \
     --name EXPO_PUBLIC_API_URL --value "https://<api-or-web-host>"
   eas build --profile production --platform all
   ```

   `EXPO_PUBLIC_API_URL` is baked into the native bundle, so a rebuild is
   required when the API host changes.

No code changes are needed: the web container reads `API_URL` at runtime,
and the ALB already routes `/api/*` on the web host.

---

## 7. Operations

### Logs

```bash
aws logs tail /ecs/digitwin-production-api --follow
aws logs tail /ecs/digitwin-production-web --follow
```

### Health / metrics

- ALB target group health: `/health` (API, readiness) and `/` (web).
- API liveness: `/health/live` (never depends on Postgres).
- `/metrics` returns process counters/latency as JSON. It is **not** routed
  publicly by default; scrape it inside the VPC, or set `expose_metrics=true`
  only if you understand the exposure. For multi-task API deployments,
  aggregate per task or add a real metrics backend.

### Backups

RDS automated backups are on (`db_backup_retention_days`, default 7).
For logical backups, run `scripts/backup.sh` from a machine that can reach
the database (or a scheduled ECS task). Verify restores quarterly.

### Scaling

- Raise `api_desired_count` / `web_desired_count`.
- Add ECS service autoscaling on ALB request count/CPU when traffic justifies it.
- Move the auth rate limiter to AWS WAF / an edge rate limit before running
  many API tasks; the in-process limiter is per-task.
- Raise `db_instance_class` / enable `db_multi_az` for production durability.

### Rollback

ECS keeps previous task definitions. Roll back with:

```bash
aws ecs update-service --cluster <cluster> --service <service> \
  --task-definition <previous-task-definition-arn>
```

Images are tagged by commit SHA, so redeploying an older tag is also safe.

---

## 8. Cost notes (defaults)

Default sizing is intentionally small: one NAT gateway, `db.t4g.micro`,
two 512/1024 Fargate tasks, 20 GiB RDS, 30-day logs. This is suitable for a
pilot, not a high-traffic launch. The largest fixed costs are the NAT
gateway and the ALB; RDS/Fargate scale with usage. Set
`single_nat_gateway = false` and `db_multi_az = true` before treating the
stack as highly available.

---

## 9. Security checklist

- [ ] `JWT_SECRET` is generated by Terraform (never the dev default).
- [ ] Database is private; no public RDS endpoint.
- [ ] API/web tasks only accept traffic from the ALB security group.
- [ ] HTTPS enabled with an ACM certificate before public launch.
- [ ] `NEXT_PUBLIC_ENABLE_DEMO=false` in production (set by Terraform).
- [ ] Demo seeder not run against the public production database.
- [ ] CloudWatch log retention set intentionally.
- [ ] GitHub OIDC role scoped to the two ECR repos and ECS services.
- [ ] RDS deletion protection enabled once the stack is live.
