import os
import re
from typing import Optional
from openai import OpenAI
import json

SYSTEM_PROMPT = """你是一个专业的数据隐私专家，负责对项目计划书进行匿名化处理。

你的任务是：
1. 识别人名（中文姓名、英文姓名）和公司名称
2. 将这些敏感信息替换为通用占位符：
   - 人名 → "张先生/女士" 或随机生成一个不相关的姓名
   - 公司名 → "某公司" 或 "XX集团" 等
3. 保持文本的其他内容不变
4. 确保匿名化后的文本仍然通顺自然

请只输出匿名化后的文本，不要有任何解释。"""

USER_PROMPT_TEMPLATE = """请对以下项目计划书进行匿名化处理，识别人名和公司名并替换：

---

{text}

---

只输出匿名化后的文本。"""

class Anonymizer:
    """项目计划书匿名化处理（支持Qwen等兼容API）"""
    
    def __init__(self, api_key: Optional[str] = None, base_url: Optional[str] = None):
        _api_key = api_key or os.getenv("OPENAI_API_KEY", "")
        _base_url = base_url or os.getenv("OPENAI_BASE_URL", "") or None
        if _base_url:
            self.client = OpenAI(api_key=_api_key, base_url=_base_url)
        else:
            self.client = OpenAI(api_key=_api_key)
        self.model = os.getenv("OPENAI_MODEL", "gpt-4o")
    
    def anonymize(self, text: str) -> str:
        """
        对文本进行匿名化处理
        
        Args:
            text: 原始项目计划书文本
            
        Returns:
            str: 匿名化后的文本
        """
        # 截断文本避免超出token限制
        truncated_text = text[:10000] if len(text) > 10000 else text
        
        response = self.client.chat.completions.create(
            model=self.model,
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": USER_PROMPT_TEMPLATE.format(text=truncated_text)}
            ],
            temperature=0.3,
        )
        
        return response.choices[0].message.content
    
    def anonymize_with_context(self, text: str, company_name: str, project_lead: str) -> str:
        """
        基于已知信息进行上下文感知匿名化
        
        Args:
            text: 原始文本
            company_name: 已知的公司名（将被替换）
            project_lead: 已知的负责人名（将被替换）
            
        Returns:
            str: 匿名化后的文本
        """
        # 先用规则替换已知信息
        result = text
        if company_name:
            result = re.sub(re.escape(company_name), "某公司", result)
        if project_lead:
            result = re.sub(re.escape(project_lead), "项目负责人", result)
        
        # 再用LLM处理其他未知的人名和公司名
        result = self.anonymize(result)
        return result
