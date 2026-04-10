"""Pydantic schemas for M&A projects."""

from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime


class ProjectBase(BaseModel):
    company_name: Optional[str] = None
    project_lead: Optional[str] = None
    main_business: Optional[str] = None
    products: list[str] = []
    industry_outlook: Optional[str] = None
    net_profit: Optional[float] = None
    financial_forecasts: Optional[dict] = None
    financing_needs: Optional[float] = None


class ProjectCreate(ProjectBase):
    raw_text: str
    original_file_path: str
    original_file_hash: str


class ProjectUpdate(BaseModel):
    company_name: Optional[str] = None
    project_lead: Optional[str] = None
    main_business: Optional[str] = None
    products: Optional[list[str]] = None
    industry_outlook: Optional[str] = None
    net_profit: Optional[float] = None
    financial_forecasts: Optional[dict] = None
    financing_needs: Optional[float] = None
    anonymous_pdf_path: Optional[str] = None


class ProjectResponse(ProjectBase):
    id: str
    raw_text: Optional[str] = None
    original_file_path: Optional[str] = None
    original_file_hash: Optional[str] = None
    anonymous_pdf_path: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class FilterPresetCreate(BaseModel):
    name: str
    filters: dict


class FilterPresetResponse(BaseModel):
    id: str
    name: str
    filters: dict
    created_at: datetime

    class Config:
        from_attributes = True
