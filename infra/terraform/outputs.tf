output "alb_dns_name" {
  description = "Load balancer DNS name (works before custom domains are attached)."
  value       = aws_lb.main.dns_name
}

output "web_base_url" {
  description = "Public web origin."
  value       = local.web_origin
}

output "api_base_url" {
  description = "Public API origin (includes /api/v1 paths)."
  value       = local.api_origin
}

output "mobile_api_url" {
  description = "Value for EXPO_PUBLIC_API_URL in the mobile build."
  value       = local.api_origin
}

output "ecr_api_repository_url" {
  description = "Push the API image here."
  value       = aws_ecr_repository.api.repository_url
}

output "ecr_web_repository_url" {
  description = "Push the web image here."
  value       = aws_ecr_repository.web.repository_url
}

output "ecs_cluster_name" {
  value = aws_ecs_cluster.main.name
}

output "ecs_api_service_name" {
  value = aws_ecs_service.api.name
}

output "ecs_web_service_name" {
  value = aws_ecs_service.web.name
}

output "database_endpoint" {
  description = "Private RDS endpoint (only reachable from ECS)."
  value       = aws_db_instance.main.address
}

output "app_secret_arn" {
  description = "Secrets Manager entry holding database_url and jwt_secret."
  value       = aws_secretsmanager_secret.app.arn
}
