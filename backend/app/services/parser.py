"""Document parsing service for various file formats."""

from pathlib import Path
from typing import Literal


class DocumentParser:
    """统一文档解析器，支持 PDF、DOCX、PPTX"""

    def parse(self, file_path: str | Path) -> str:
        """
        解析文档并提取文本内容
        Returns: 提取的纯文本内容
        """
        path = Path(file_path)
        suffix = path.suffix.lower()

        if suffix == '.pdf':
            return self._parse_pdf(path)
        elif suffix == '.docx':
            return self._parse_docx(path)
        elif suffix == '.pptx':
            return self._parse_pptx(path)
        else:
            raise ValueError(f"不支持的文档格式: {suffix}")

    def _parse_pdf(self, path: Path) -> str:
        """使用 PyMuPDF 解析 PDF"""
        import fitz
        doc = fitz.open(str(path))
        text_parts = []
        for page in doc:
            text_parts.append(page.get_text())
        doc.close()
        return "\n".join(text_parts)

    def _parse_docx(self, path: Path) -> str:
        """使用 python-docx 解析 DOCX"""
        from docx import Document
        doc = Document(str(path))
        paragraphs = [p.text for p in doc.paragraphs if p.text.strip()]
        return "\n".join(paragraphs)

    def _parse_pptx(self, path: Path) -> str:
        """使用 python-pptx 解析 PPTX"""
        from pptx import Presentation
        prs = Presentation(str(path))
        text_parts = []
        for slide in prs.slides:
            for shape in slide.shapes:
                if hasattr(shape, "text") and shape.text.strip():
                    text_parts.append(shape.text)
        return "\n".join(text_parts)


# 保留兼容性函数
def parse_document(file_path: str) -> str:
    """解析文档并提取文本内容（兼容性别名）"""
    parser = DocumentParser()
    return parser.parse(file_path)


def parse_pdf(file_path: str) -> str:
    """使用 PyMuPDF 解析 PDF"""
    parser = DocumentParser()
    return parser._parse_pdf(Path(file_path))


def parse_docx(file_path: str) -> str:
    """使用 python-docx 解析 DOCX"""
    parser = DocumentParser()
    return parser._parse_docx(Path(file_path))


def parse_pptx(file_path: str) -> str:
    """使用 python-pptx 解析 PPTX"""
    parser = DocumentParser()
    return parser._parse_pptx(Path(file_path))
