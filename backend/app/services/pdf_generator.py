import os
from pathlib import Path
from typing import Optional
import hashlib
from datetime import datetime

from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm
from reportlab.lib import colors
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle,
    HRFlowable, KeepTogether
)
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.enums import TA_JUSTIFY, TA_CENTER, TA_RIGHT

# 注册中文字体
def register_chinese_fonts():
    """注册中文字体"""
    font_paths = [
        "/System/Library/Fonts/STHeiti Light.ttc",
        "/System/Library/Fonts/Helvetica.ttc",
        "/Library/Fonts/Arial Unicode.ttf",
    ]
    for path in font_paths:
        if Path(path).exists():
            try:
                pdfmetrics.registerFont(TTFont('ChineseFont', path))
                return 'ChineseFont'
            except:
                pass
    return 'Helvetica'


CHINESE_FONT = register_chinese_fonts()


class PDFGenerator:
    """
    使用ReportLab生成匿名项目计划书PDF
    
    要求：1000字以内，1页，包含：
    - 主营业务
    - 主要产品
    - 行业前景
    - 净利润
    - 财务预测
    - 融资需求
    """
    
    # 总字数限制
    MAX_CHARS = 1000
    
    def __init__(self, output_dir: str = "./anonymous_pdfs"):
        self.output_dir = Path(output_dir)
        self.output_dir.mkdir(parents=True, exist_ok=True)
        self.styles = getSampleStyleSheet()
        self._setup_styles()
    
    def _setup_styles(self):
        """设置紧凑样式"""
        self.styles.add(ParagraphStyle(
            name='CompactTitle',
            fontName=CHINESE_FONT,
            fontSize=16,
            leading=20,
            alignment=TA_CENTER,
            spaceAfter=6,
        ))
        self.styles.add(ParagraphStyle(
            name='CompactBody',
            fontName=CHINESE_FONT,
            fontSize=9,
            leading=13,
            alignment=TA_JUSTIFY,
            firstLineIndent=14,
            spaceAfter=4,
        ))
        self.styles.add(ParagraphStyle(
            name='CompactLabel',
            fontName=CHINESE_FONT,
            fontSize=9,
            leading=12,
            textColor=colors.Color(0.3, 0.3, 0.3),
        ))
        self.styles.add(ParagraphStyle(
            name='CompactValue',
            fontName=CHINESE_FONT,
            fontSize=9,
            leading=12,
        ))
        self.styles.add(ParagraphStyle(
            name='CompactFooter',
            fontName=CHINESE_FONT,
            fontSize=8,
            leading=10,
            alignment=TA_RIGHT,
            textColor=colors.gray,
        ))
    
    def _truncate_text(self, text: str, max_chars: int) -> str:
        """截断文本到指定字符数"""
        if not text:
            return "暂无"
        # 中文字符按字数算，英文按单词数
        # 简单按长度截断
        if len(text) <= max_chars:
            return text
        return text[:max_chars-3] + "..."
    
    def _build_content_table(self, project_data: dict, total_chars: int) -> list:
        """构建内容表格，控制总字数在限制内"""
        # 各字段分配字数（预留100字给表头、标签、footer等）
        available_chars = total_chars - 150
        
        rows = []
        
        # 1. 主营业务
        mb = self._truncate_text(project_data.get("main_business"), int(available_chars * 0.25))
        rows.append(["<b>主营业务</b>", mb])
        
        # 2. 主要产品
        products = project_data.get("products") or []
        prods_str = "、".join(products[:5]) if products else "暂无"
        prods_str = self._truncate_text(prods_str, int(available_chars * 0.15))
        rows.append(["<b>主要产品</b>", prods_str])
        
        # 3. 行业前景
        io = self._truncate_text(project_data.get("industry_outlook"), int(available_chars * 0.30))
        rows.append(["<b>行业前景</b>", io])
        
        # 4. 净利润
        np = project_data.get("net_profit")
        np_str = f"{np}万元" if np is not None else "暂无"
        rows.append(["<b>净利润</b>", np_str])
        
        # 5. 融资需求
        fn = project_data.get("financing_needs")
        fn_str = f"{fn}万元" if fn is not None else "暂无"
        rows.append(["<b>融资需求</b>", fn_str])
        
        # 6. 财务预测
        ff = project_data.get("financial_forecasts") or {}
        if ff:
            ff_str = "；".join([f"{y}年：{v}万元" for y, v in list(ff.items())[:3]])
        else:
            ff_str = "暂无"
        ff_str = self._truncate_text(ff_str, int(available_chars * 0.20))
        rows.append(["<b>财务预测</b>", ff_str])
        
        return rows
    
    def _create_compact_table(self, data: list) -> Table:
        """创建紧凑表格"""
        table = Table(data, colWidths=[3*cm, 14*cm])
        table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (0, -1), colors.Color(0.94, 0.94, 0.94)),
            ('TEXTCOLOR', (0, 0), (0, -1), colors.Color(0.2, 0.2, 0.2)),
            ('TEXTCOLOR', (1, 0), (1, -1), colors.Color(0.15, 0.15, 0.15)),
            ('ALIGN', (0, 0), (0, -1), 'CENTER'),
            ('ALIGN', (1, 0), (1, -1), 'LEFT'),
            ('VALIGN', (0, 0), (-1, -1), 'TOP'),
            ('FONTNAME', (0, 0), (-1, -1), CHINESE_FONT),
            ('FONTSIZE', (0, 0), (-1, -1), 9),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.Color(0.8, 0.8, 0.8)),
            ('TOPPADDING', (0, 0), (-1, -1), 5),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
            ('LEFTPADDING', (0, 0), (-1, -1), 6),
            ('RIGHTPADDING', (0, 0), (-1, -1), 6),
        ]))
        return table
    
    def generate(
        self,
        project_data: dict,
        anonymized_text: str,
        project_id: str
    ) -> str:
        """
        生成匿名项目计划书PDF（1页，1000字以内）
        
        Args:
            project_data: 项目结构化数据
            anonymized_text: 匿名化后的完整文本（用于参考，但不直接输出）
            project_id: 项目ID
            
        Returns:
            str: 生成的PDF文件路径
        """
        # 生成唯一文件名
        hash_suffix = hashlib.md5(project_id.encode()).hexdigest()[:8]
        pdf_filename = f"anonymous_bp_{hash_suffix}.pdf"
        pdf_path = self.output_dir / pdf_filename
        
        # 创建PDF文档（单页）
        doc = SimpleDocTemplate(
            str(pdf_path),
            pagesize=A4,
            rightMargin=1.5*cm,
            leftMargin=1.5*cm,
            topMargin=1.2*cm,
            bottomMargin=1*cm,
        )
        
        story = []
        
        # 标题
        story.append(Paragraph("项目计划书（匿名版）", self.styles['CompactTitle']))
        story.append(Paragraph(
            f"生成时间：{datetime.now().strftime('%Y年%m月%d日 %H:%M')}",
            self.styles['CompactFooter']
        ))
        story.append(HRFlowable(width="100%", thickness=1, color=colors.Color(0.3, 0.3, 0.3)))
        story.append(Spacer(1, 0.3*cm))
        
        # 构建内容表格
        rows = self._build_content_table(project_data, self.MAX_CHARS)
        story.append(self._create_compact_table(rows))
        
        # 页脚
        story.append(Spacer(1, 0.3*cm))
        story.append(HRFlowable(width="100%", thickness=0.5, color=colors.gray))
        story.append(Paragraph("本报告由系统自动生成，仅供参考", self.styles['CompactFooter']))
        
        # 生成PDF
        doc.build(story)
        
        return str(pdf_path)
    
    def merge_pdfs(self, pdf_paths: list[str], output_path: str) -> str:
        """
        合并多个PDF为一个
        
        Args:
            pdf_paths: PDF文件路径列表
            output_path: 输出文件路径
            
        Returns:
            str: 合并后的PDF路径
        """
        from pypdf import PdfWriter, PdfReader
        
        writer = PdfWriter()
        for path in pdf_paths:
            if Path(path).exists():
                reader = PdfReader(path)
                for page in reader.pages:
                    writer.add_page(page)
        
        with open(output_path, 'wb') as f:
            writer.write(f)
        
        return output_path
