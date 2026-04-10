import os
import hashlib
import json
from pathlib import Path
from typing import Optional
from fastapi import APIRouter, UploadFile, File, Depends, HTTPException, Query
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from ...database import get_db, init_db
from ...models.project import Project, FilterPreset
from ...schemas.project import (
    ProjectCreate, ProjectUpdate, ProjectResponse,
    FilterPresetCreate, FilterPresetResponse
)
from ...services.parser import DocumentParser
from ...services.extractor import InformationExtractor
from ...services.anonymizer import Anonymizer
from ...services.pdf_generator import PDFGenerator
from ...services.search import SearchService, NLQueryBuilder

router = APIRouter(prefix="/api/projects", tags=["projects"])

# 确保目录存在
Path("./uploads").mkdir(exist_ok=True)
Path("./anonymous_pdfs").mkdir(exist_ok=True)
Path("./data").mkdir(exist_ok=True)


# ============= 初始化 =============

@router.on_event("startup")
async def startup():
    init_db()


# ============= 项目 CRUD =============

@router.get("", response_model=dict)
def list_projects(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db)
):
    """获取项目列表（分页）"""
    offset = (page - 1) * page_size
    
    total = db.query(Project).count()
    projects = db.query(Project).offset(offset).limit(page_size).all()
    
    return {
        "items": [ProjectResponse.model_validate(p) for p in projects],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }


# ============= 筛选预设 =============
# 注意：预设路由必须在 /{project_id} 之前定义，否则会被错误匹配

@router.get("/presets", response_model=list[FilterPresetResponse])
def list_presets(db: Session = Depends(get_db)):
    """获取筛选预设列表"""
    presets = db.query(FilterPreset).all()
    return [FilterPresetResponse.model_validate(p) for p in presets]


@router.post("/presets", response_model=FilterPresetResponse)
def create_preset(preset: FilterPresetCreate, db: Session = Depends(get_db)):
    """创建筛选预设"""
    db_preset = FilterPreset(**preset.model_dump())
    db.add(db_preset)
    db.commit()
    db.refresh(db_preset)
    return FilterPresetResponse.model_validate(db_preset)


@router.delete("/presets/{preset_id}")
def delete_preset(preset_id: str, db: Session = Depends(get_db)):
    """删除筛选预设"""
    preset = db.query(FilterPreset).filter(FilterPreset.id == preset_id).first()
    if not preset:
        raise HTTPException(status_code=404, detail="预设不存在")
    
    db.delete(preset)
    db.commit()
    return {"message": "删除成功"}


# ============= 项目 CRUD =============

@router.get("/{project_id}", response_model=ProjectResponse)
def get_project(project_id: str, db: Session = Depends(get_db)):
    """获取单个项目"""
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")
    return ProjectResponse.model_validate(project)


@router.post("", response_model=ProjectResponse)
def create_project(project: ProjectCreate, db: Session = Depends(get_db)):
    """创建项目（手动录入）"""
    # 检查hash是否存在
    existing = db.query(Project).filter(
        Project.original_file_hash == project.original_file_hash
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="该项目已存在")
    
    db_project = Project(**project.model_dump())
    db.add(db_project)
    db.commit()
    db.refresh(db_project)
    return ProjectResponse.model_validate(db_project)


@router.put("/{project_id}", response_model=ProjectResponse)
def update_project(
    project_id: str,
    project_update: ProjectUpdate,
    db: Session = Depends(get_db)
):
    """更新项目"""
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")
    
    update_data = project_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(project, key, value)
    
    db.commit()
    db.refresh(project)
    return ProjectResponse.model_validate(project)


@router.delete("/{project_id}")
def delete_project(project_id: str, db: Session = Depends(get_db)):
    """删除项目"""
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")
    
    db.delete(project)
    db.commit()
    return {"message": "删除成功"}


# ============= 文件上传和处理 =============

@router.post("/upload", response_model=dict)
async def upload_and_process(
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    """上传文件并自动处理：解析、提取、匿名化"""
    # 1. 保存文件
    file_path = Path(f"./uploads/{file.filename}")
    content = await file.read()
    file_path.write_bytes(content)
    
    # 计算hash用于去重
    file_hash = hashlib.sha256(content).hexdigest()
    
    # 检查是否已存在
    existing = db.query(Project).filter(Project.original_file_hash == file_hash).first()
    if existing:
        raise HTTPException(status_code=400, detail="该项目已存在")
    
    # 2. 解析文档
    parser = DocumentParser()
    raw_text = parser.parse(file_path)
    
    # 3. 提取信息
    extractor = InformationExtractor()
    extracted = extractor.extract(raw_text)
    
    # 4. 匿名化处理
    anonymizer = Anonymizer()
    anonymized_text = anonymizer.anonymize_with_context(
        raw_text,
        extracted.company_name or "",
        extracted.project_lead or ""
    )
    
    # 5. 生成匿名PDF
    pdf_generator = PDFGenerator()
    pdf_path = pdf_generator.generate(extracted.model_dump(), anonymized_text, file_hash)
    
    # 6. 保存到数据库
    project = Project(
        company_name=extracted.company_name,
        project_lead=extracted.project_lead,
        main_business=extracted.main_business,
        products=extracted.products,
        industry_outlook=extracted.industry_outlook,
        net_profit=extracted.net_profit,
        financial_forecasts=extracted.financial_forecasts,
        financing_needs=extracted.financing_needs,
        raw_text=raw_text[:50000],  # 限制长度
        original_file_path=str(file_path),
        original_file_hash=file_hash,
        anonymous_pdf_path=pdf_path,
    )
    db.add(project)
    db.commit()
    db.refresh(project)
    
    return {
        "id": project.id,
        "company_name": project.company_name,
        "message": "处理成功"
    }


# ============= 搜索 =============

@router.get("/search/nl", response_model=dict)
def search_by_natural_language(
    query: str = Query(..., description="自然语言查询，如'医药行业项目'"),
    limit: int = Query(50, ge=1, le=100),
    db: Session = Depends(get_db)
):
    """使用自然语言搜索项目"""
    search_service = SearchService(db)
    projects = search_service.search_by_nl(query, limit)
    
    return {
        "query": query,
        "count": len(projects),
        "projects": projects
    }


@router.post("/search/filters", response_model=dict)
def search_by_filters(
    filters: dict,
    limit: int = Query(50, ge=1, le=100),
    db: Session = Depends(get_db)
):
    """使用结构化筛选条件搜索"""
    search_service = SearchService(db)
    projects = search_service.search_by_filters(filters, limit)
    
    return {
        "filters": filters,
        "count": len(projects),
        "projects": projects
    }


# ============= PDF导出 =============

@router.get("/{project_id}/anonymous-pdf")
def get_anonymous_pdf(project_id: str, db: Session = Depends(get_db)):
    """获取项目的匿名PDF"""
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")
    
    if project.anonymous_pdf_path is None or not Path(str(project.anonymous_pdf_path)).exists():
        raise HTTPException(status_code=404, detail="匿名PDF不存在")
    
    return FileResponse(
        project.anonymous_pdf_path,
        media_type="application/pdf",
        filename=f"anonymous_bp_{project_id[:8]}.pdf"
    )


@router.post("/export/merged-pdf")
def export_merged_pdf(
    project_ids: list[str],
    db: Session = Depends(get_db)
):
    """导出合并的推介书PDF"""
    projects = db.query(Project).filter(Project.id.in_(project_ids)).all()
    
    pdf_paths = []
    for project in projects:
        if project.anonymous_pdf_path is not None and Path(str(project.anonymous_pdf_path)).exists():
            pdf_paths.append(project.anonymous_pdf_path)
    
    if not pdf_paths:
        raise HTTPException(status_code=400, detail="没有可导出的PDF")
    
    output_path = "./anonymous_pdfs/merged_proposal.pdf"
    pdf_generator = PDFGenerator()
    pdf_generator.merge_pdfs(pdf_paths, output_path)
    
    return FileResponse(
        output_path,
        media_type="application/pdf",
        filename="项目推介书.pdf"
    )
