"""Project data model for M&A project reserve library."""

import uuid
from datetime import datetime
from sqlalchemy import Column, String, Text, Float, DateTime, JSON
from ..database import Base


class Project(Base):
    """SQLAlchemy model for M&A projects."""

    __tablename__ = "projects"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    company_name = Column(String(500), nullable=True)
    project_lead = Column(String(500), nullable=True)
    main_business = Column(Text, nullable=True)
    products = Column(JSON, nullable=True)  # 存储为JSON数组
    industry_outlook = Column(Text, nullable=True)
    net_profit = Column(Float, nullable=True)  # 单位：万元
    financial_forecasts = Column(JSON, nullable=True)  # 财务预测
    financing_needs = Column(Float, nullable=True)  # 融资需求，万元
    raw_text = Column(Text, nullable=True)  # 原始文档文本
    original_file_path = Column(String(1000), nullable=True)
    original_file_hash = Column(String(64), nullable=True, unique=True)  # SHA256去重
    anonymous_pdf_path = Column(String(1000), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class FilterPreset(Base):
    """SQLAlchemy model for filter presets."""

    __tablename__ = "filter_presets"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String(200), nullable=False)
    filters = Column(JSON, nullable=False)  # 存储筛选条件
    created_at = Column(DateTime, default=datetime.utcnow)
