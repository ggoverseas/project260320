import os
from typing import Optional
from openai import OpenAI
from pydantic import BaseModel, Field
import json

# 配置
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "")
OPENAI_MODEL = os.getenv("OPENAI_MODEL", "gpt-4o")
OPENAI_BASE_URL = os.getenv("OPENAI_BASE_URL", "")

class ExtractedInfo(BaseModel):
    """从项目计划书中提取的信息结构"""
    company_name: Optional[str] = Field(None, description="公司名称")
    project_lead: Optional[str] = Field(None, description="项目负责人/联系人姓名")
    main_business: Optional[str] = Field(None, description="主营业务，50字以内")
    products: list[str] = Field(default_factory=list, description="主要产品列表，最多5个")
    industry_outlook: Optional[str] = Field(None, description="行业前景分析，100字以内")
    net_profit: Optional[float] = Field(None, description="净利润，单位万元，如果没有明确数据则填null")
    financial_forecasts: Optional[dict] = Field(None, description="财务预测，如 {'2025': 1000, '2026': 2000}，单位万元")
    financing_needs: Optional[float] = Field(None, description="融资需求，单位万元")

SYSTEM_PROMPT = """你是一个专业的并购项目分析师。你的任务是从项目计划书文本中提取结构化信息。

请严格按照以下JSON格式输出，不要添加任何解释或额外文本：

{
    "company_name": "公司全称",
    "project_lead": "负责人姓名",
    "main_business": "主营业务描述",
    "products": ["产品1", "产品2"],
    "industry_outlook": "行业前景描述",
    "net_profit": 数字或null,
    "financial_forecasts": {"年份": 预测值} 或 null,
    "financing_needs": 数字或null
}

注意：
- net_profit单位是万元（不是亿也不是元）
- 如果文档中没有提到某项信息，请使用null
- products最多列出5个核心产品
- 财务预测请使用JSON格式，键为年份字符串"""

USER_PROMPT_TEMPLATE = """请从以下项目计划书文本中提取结构化信息，以JSON格式返回：

---

{text}

---

只输出JSON，不要有任何其他内容。JSON格式："""

class InformationExtractor:
    """使用LLM从项目计划书文本中提取信息（支持Qwen等兼容API）"""
    
    def __init__(self, api_key: Optional[str] = None, base_url: Optional[str] = None):
        _api_key = api_key or OPENAI_API_KEY
        _base_url = base_url or OPENAI_BASE_URL or None
        if _base_url:
            self.client = OpenAI(api_key=_api_key, base_url=_base_url)
        else:
            self.client = OpenAI(api_key=_api_key)
        self.model = OPENAI_MODEL
    
    def extract(self, text: str) -> ExtractedInfo:
        """
        从文本中提取项目信息
        
        Args:
            text: 项目计划书的纯文本内容
            
        Returns:
            ExtractedInfo: 提取的结构化信息
        """
        # 截断文本避免超出token限制（保留前12000字符）
        truncated_text = text[:12000] if len(text) > 12000 else text
        
        response = self.client.chat.completions.create(
            model=self.model,
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": USER_PROMPT_TEMPLATE.format(text=truncated_text)}
            ],
            temperature=0.1,
        )
        
        # 解析JSON响应 - 从内容中提取JSON
        content = response.choices[0].message.content
        # 尝试找到JSON部分
        import re
        json_match = re.search(r'\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}', content, re.DOTALL)
        if json_match:
            json_str = json_match.group()
        else:
            # 如果没找到花括号对，尝试直接解析整个内容
            json_str = content
        
        try:
            data = json.loads(json_str)
        except:
            # 如果还是失败，创建一个默认结构
            data = {}
        
        return ExtractedInfo(**data)
    
    def extract_dict(self, text: str) -> dict:
        """提取并返回字典格式"""
        info = self.extract(text)
        return info.model_dump()
