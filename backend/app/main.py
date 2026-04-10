"""FastAPI application entry point."""

import os
from pathlib import Path
from dotenv import load_dotenv

# 加载 .env 文件
env_path = Path(__file__).parent.parent / ".env"
if env_path.exists():
    load_dotenv(env_path)

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import get_settings
from app.database import init_db
from app.api.routes import projects

settings = get_settings()

# 确保环境变量也被设置到os.environ（用于直接使用os.getenv的地方）
if settings.openai_api_key:
    os.environ["OPENAI_API_KEY"] = settings.openai_api_key
if settings.openai_model:
    os.environ["OPENAI_MODEL"] = settings.openai_model
if settings.openai_base_url:
    os.environ["OPENAI_BASE_URL"] = settings.openai_base_url

app = FastAPI(
    title="MA Project Reserve API",
    description="API for M&A Project Reserve Library",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(projects.router)


@app.on_event("startup")
def startup_event():
    init_db()


@app.get("/health")
def health_check():
    return {"status": "healthy"}
