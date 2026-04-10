import os
from openai import OpenAI
from typing import Optional

_openai_client: Optional[OpenAI] = None

def get_openai_client() -> OpenAI:
    """获取OpenAI客户端单例（支持本地模型）"""
    global _openai_client
    if _openai_client is None:
        base_url = os.getenv("OPENAI_BASE_URL", None)
        api_key = os.getenv("OPENAI_API_KEY", "")
        if base_url:
            _openai_client = OpenAI(api_key=api_key, base_url=base_url)
        else:
            _openai_client = OpenAI(api_key=api_key)
    return _openai_client

def set_openai_api_key(api_key: str, base_url: str = None):
    """设置OpenAI API Key和可选的base_url（用于本地模型）"""
    global _openai_client
    os.environ["OPENAI_API_KEY"] = api_key
    if base_url:
        os.environ["OPENAI_BASE_URL"] = base_url
        _openai_client = OpenAI(api_key=api_key, base_url=base_url)
    else:
        _openai_client = OpenAI(api_key=api_key)
