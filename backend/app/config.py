"""Configuration settings for the MA Project Reserve application."""

from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    openai_api_key: str = ""
    openai_model: str = "gpt-4o"
    openai_base_url: str = ""
    database_url: str = "sqlite:///./data/projects.db"
    upload_dir: str = "./uploads"
    anonymous_pdf_dir: str = "./anonymous_pdfs"

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


@lru_cache()
def get_settings() -> Settings:
    """Get cached settings instance."""
    return Settings()
