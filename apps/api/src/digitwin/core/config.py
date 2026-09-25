"""Application configuration. Environment-first; safe local defaults."""

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_name: str = "DigiTwin API"
    env: str = "development"  # development | staging | production
    database_url: str = "postgresql+psycopg://digitwin:digitwin@localhost:5432/digitwin"
    jwt_secret: str = "dev-only-secret-change-in-production"
    jwt_algorithm: str = "HS256"
    jwt_expire_days: int = 7
    cors_origins: str = "http://localhost:3000,http://localhost:3101"
    seed_on_startup: bool = True
    rate_limit_auth_per_minute: int = 30
    sentry_dsn: str = ""

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


settings = Settings()
