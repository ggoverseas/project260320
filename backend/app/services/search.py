import os
import json
from typing import Optional, Literal
from openai import OpenAI
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy import or_, and_, text

# ============= 自然语言查询解析 =============

NL_TO_FILTERS_PROMPT = """你是一个SQL查询构建器。将用户的自然语言查询转换为结构化筛选条件JSON。

用户输入的自然语言查询示例：
- "医药行业项目" → {"industry_filter": "医药"}
- "人工智能行业，年净利润超过1000万元" → {"industry_filter": "人工智能", "net_profit_min": 1000}
- "融资需求在5000万以下的项目" → {"financing_needs_max": 5000}

请将以下查询转换为JSON格式的筛选条件：
- industry_filter: 行业关键词
- net_profit_min: 净利润最低要求（万元）
- net_profit_max: 净利润最高要求（万元）
- financing_needs_min: 融资需求最低（万元）
- financing_needs_max: 融资需求最高（万元）
- keywords: 关键词列表（用于全文搜索）

只输出JSON，不要有任何其他内容。JSON格式："""

class SearchFilters(BaseModel):
    """解析后的搜索筛选条件"""
    industry_filter: Optional[str] = None
    net_profit_min: Optional[float] = None
    net_profit_max: Optional[float] = None
    financing_needs_min: Optional[float] = None
    financing_needs_max: Optional[float] = None
    keywords: list[str] = []

class QueryResult(BaseModel):
    """查询结果"""
    sql: str
    filters: SearchFilters
    description: str

class NLQueryBuilder:
    """自然语言查询构建器（支持Qwen等兼容API）"""
    
    def __init__(self, api_key: Optional[str] = None, base_url: Optional[str] = None):
        _api_key = api_key or os.getenv("OPENAI_API_KEY", "")
        _base_url = base_url or os.getenv("OPENAI_BASE_URL", "") or None
        if _base_url:
            self.client = OpenAI(api_key=_api_key, base_url=_base_url)
        else:
            self.client = OpenAI(api_key=_api_key)
        self.model = os.getenv("OPENAI_MODEL", "gpt-4o")
    
    def parse(self, nl_query: str) -> QueryResult:
        """
        将自然语言查询解析为SQL查询
        
        Args:
            nl_query: 自然语言查询，如"医药行业项目"
            
        Returns:
            QueryResult: 包含SQL和筛选条件的对象
        """
        response = self.client.chat.completions.create(
            model=self.model,
            messages=[
                {"role": "system", "content": NL_TO_FILTERS_PROMPT},
                {"role": "user", "content": nl_query}
            ],
            temperature=0.1,
        )
        
        # 解析JSON响应 - 从内容中提取JSON
        content = response.choices[0].message.content
        import re
        json_match = re.search(r'\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}', content, re.DOTALL)
        if json_match:
            json_str = json_match.group()
        else:
            json_str = content
        
        try:
            data = json.loads(json_str)
        except:
            data = {}
        
        filters = SearchFilters(**data)
        sql = self._build_sql(filters)
        description = self._build_description(filters)
        
        return QueryResult(
            sql=sql,
            filters=filters,
            description=description
        )
    
    def _build_sql(self, filters: SearchFilters) -> str:
        """根据筛选条件构建SQL WHERE子句"""
        conditions = []
        
        if filters.industry_filter:
            conditions.append(f"""(main_business LIKE '%{filters.industry_filter}%' 
                                   OR industry_outlook LIKE '%{filters.industry_filter}%')""")
        
        if filters.net_profit_min is not None:
            conditions.append(f"net_profit >= {filters.net_profit_min}")
        
        if filters.net_profit_max is not None:
            conditions.append(f"net_profit <= {filters.net_profit_max}")
        
        if filters.financing_needs_min is not None:
            conditions.append(f"financing_needs >= {filters.financing_needs_min}")
        
        if filters.financing_needs_max is not None:
            conditions.append(f"financing_needs <= {filters.financing_needs_max}")
        
        if filters.keywords:
            keyword_conditions = []
            for kw in filters.keywords:
                keyword_conditions.append(f"""(main_business LIKE '%{kw}%' 
                                             OR products LIKE '%{kw}%')""")
            if keyword_conditions:
                conditions.append("(" + " OR ".join(keyword_conditions) + ")")
        
        if not conditions:
            return "1=1"  # 返回所有记录
        
        return " AND ".join(conditions)
    
    def _build_description(self, filters: SearchFilters) -> str:
        """生成人类可读的查询描述"""
        parts = []
        
        if filters.industry_filter:
            parts.append(f"行业：{filters.industry_filter}")
        if filters.net_profit_min is not None:
            parts.append(f"净利润≥{filters.net_profit_min}万元")
        if filters.net_profit_max is not None:
            parts.append(f"净利润≤{filters.net_profit_max}万元")
        if filters.financing_needs_min is not None:
            parts.append(f"融资需求≥{filters.financing_needs_min}万元")
        if filters.financing_needs_max is not None:
            parts.append(f"融资需求≤{filters.financing_needs_max}万元")
        if filters.keywords:
            parts.append(f"关键词：{', '.join(filters.keywords)}")
        
        return "，".join(parts) if parts else "所有项目"


# ============= 语义搜索服务 =============

class SearchService:
    """项目搜索服务"""
    
    def __init__(self, db: Session):
        self.db = db
        self.nl_query_builder = NLQueryBuilder()
    
    def search_by_nl(self, nl_query: str, limit: int = 50) -> list[dict]:
        """
        使用自然语言搜索项目
        
        Args:
            nl_query: 自然语言查询
            limit: 返回结果数量限制
            
        Returns:
            list[dict]: 项目列表
        """
        from ..models.project import Project
        
        # 解析查询
        query_result = self.nl_query_builder.parse(nl_query)
        
        # 执行SQL查询
        sql = f"SELECT * FROM projects WHERE {query_result.sql} LIMIT {limit}"
        result = self.db.execute(text(sql))
        rows = result.fetchall()
        
        # 转换为字典
        projects = []
        for row in rows:
            project_dict = {
                "id": row[0],
                "company_name": row[1],
                "project_lead": row[2],
                "main_business": row[3],
                "products": json.loads(row[4]) if row[4] else [],
                "industry_outlook": row[5],
                "net_profit": row[6],
                "financial_forecasts": json.loads(row[7]) if row[7] else None,
                "financing_needs": row[8],
                "raw_text": row[9],
                "original_file_path": row[10],
                "original_file_hash": row[11],
                "anonymous_pdf_path": row[12],
                "created_at": str(row[13]) if row[13] else None,
                "updated_at": str(row[14]) if row[14] else None,
            }
            projects.append(project_dict)
        
        return projects
    
    def search_by_filters(self, filters: dict, limit: int = 50) -> list[dict]:
        """
        使用结构化筛选条件搜索
        
        Args:
            filters: 筛选条件字典
            limit: 返回结果数量限制
            
        Returns:
            list[dict]: 项目列表
        """
        search_filters = SearchFilters(**filters)
        query_result = QueryResult(
            sql=self.nl_query_builder._build_sql(search_filters),
            filters=search_filters,
            description=self.nl_query_builder._build_description(search_filters)
        )
        
        # 执行查询
        sql = f"SELECT * FROM projects WHERE {query_result.sql} LIMIT {limit}"
        result = self.db.execute(text(sql))
        rows = result.fetchall()
        
        # 转换为字典
        projects = []
        for row in rows:
            project_dict = {
                "id": row[0],
                "company_name": row[1],
                "project_lead": row[2],
                "main_business": row[3],
                "products": json.loads(row[4]) if row[4] else [],
                "industry_outlook": row[5],
                "net_profit": row[6],
                "financial_forecasts": json.loads(row[7]) if row[7] else None,
                "financing_needs": row[8],
                "raw_text": row[9],
                "original_file_path": row[10],
                "original_file_hash": row[11],
                "anonymous_pdf_path": row[12],
                "created_at": str(row[13]) if row[13] else None,
                "updated_at": str(row[14]) if row[14] else None,
            }
            projects.append(project_dict)
        
        return projects
