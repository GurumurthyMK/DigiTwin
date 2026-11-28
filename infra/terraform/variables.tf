variable "aws_region" {
  description = "AWS region for every resource."
  type        = string
  default     = "ap-south-1"
}

variable "project" {
  description = "Short project slug used in resource names."
  type        = string
  default     = "digitwin"
}

variable "environment" {
  description = "Deployment environment (production, staging, ...)."
  type        = string
  default     = "production"
}

variable "vpc_cidr" {
  description = "CIDR block for the dedicated VPC."
  type        = string
  default     = "10.42.0.0/16"
}

variable "az_count" {
  description = "Number of availability zones (2 is the minimum for RDS)."
  type        = number
  default     = 2
}

variable "single_nat_gateway" {
  description = "Use one NAT gateway instead of one per AZ. Cheaper, slightly less resilient."
  type        = bool
  default     = true
}

# --- Container images -------------------------------------------------------
# Leave empty on the first apply: the ECR repositories are created first,
# then CI pushes images and updates the services. Set explicit tags to pin.

variable "api_image" {
  description = "Full API image reference. Empty uses <ecr-api-repo>:latest."
  type        = string
  default     = ""
}

variable "web_image" {
  description = "Full web image reference. Empty uses <ecr-web-repo>:latest."
  type        = string
  default     = ""
}

variable "api_cpu" {
  description = "Fargate CPU units for the API task."
  type        = number
  default     = 512
}

variable "api_memory" {
  description = "Fargate memory (MiB) for the API task."
  type        = number
  default     = 1024
}

variable "web_cpu" {
  description = "Fargate CPU units for the web task."
  type        = number
  default     = 512
}

variable "web_memory" {
  description = "Fargate memory (MiB) for the web task."
  type        = number
  default     = 1024
}

variable "api_desired_count" {
  description = "API task count. Keep at 1 while migrations run on boot."
  type        = number
  default     = 1
}

variable "web_desired_count" {
  description = "Web task count."
  type        = number
  default     = 1
}

# --- Database ---------------------------------------------------------------

variable "db_instance_class" {
  description = "RDS instance class."
  type        = string
  default     = "db.t4g.micro"
}

variable "db_engine_version" {
  description = "PostgreSQL engine version for RDS."
  type        = string
  default     = "15.7"
}

variable "db_allocated_storage" {
  description = "Initial RDS storage in GiB."
  type        = number
  default     = 20
}

variable "db_max_allocated_storage" {
  description = "RDS storage autoscaling ceiling in GiB."
  type        = number
  default     = 100
}

variable "db_name" {
  description = "PostgreSQL database name."
  type        = string
  default     = "digitwin"
}

variable "db_username" {
  description = "PostgreSQL master username."
  type        = string
  default     = "digitwin"
}

variable "db_multi_az" {
  description = "Enable RDS Multi-AZ (recommended for real production)."
  type        = bool
  default     = false
}

variable "db_deletion_protection" {
  description = "Protect the database from accidental destroy."
  type        = bool
  default     = false
}

variable "db_backup_retention_days" {
  description = "RDS automated backup retention window."
  type        = number
  default     = 7
}

# --- Public addresses -------------------------------------------------------
# Leave blank until the real hosting/deployment addresses are known.
# With blanks the ALB DNS name is used and the app is reachable over HTTP.
# Provide a certificate ARN + domains to enable HTTPS.

variable "certificate_arn" {
  description = "ACM certificate ARN covering the domains. Empty = HTTP only."
  type        = string
  default     = ""
}

variable "api_domain" {
  description = "Optional dedicated API hostname, e.g. api.digitwin.app."
  type        = string
  default     = ""
}

variable "web_domain" {
  description = "Optional web hostname, e.g. app.digitwin.app."
  type        = string
  default     = ""
}

variable "hosted_zone_id" {
  description = "Optional Route53 hosted zone id for automatic DNS records."
  type        = string
  default     = ""
}

variable "cors_origins" {
  description = "Comma-separated browser origins. Empty derives from web_domain/ALB."
  type        = string
  default     = ""
}

# --- Operations -------------------------------------------------------------

variable "log_retention_days" {
  description = "CloudWatch log retention for API and web tasks."
  type        = number
  default     = 30
}

variable "container_insights" {
  description = "Enable ECS Container Insights (adds CloudWatch cost)."
  type        = bool
  default     = false
}

variable "expose_metrics" {
  description = "Expose /metrics through the public ALB. Prefer internal scraping in production."
  type        = bool
  default     = false
}

variable "sentry_dsn" {
  description = "Optional Sentry DSN for API error tracking."
  type        = string
  default     = ""
  sensitive   = true
}

variable "extra_api_environment" {
  description = "Additional non-secret API environment variables (e.g. AI_PROVIDER)."
  type        = map(string)
  default     = {}
}

variable "alarm_email" {
  description = "Optional email for CloudWatch alarm notifications (empty disables alarms)."
  type        = string
  default     = ""
}
