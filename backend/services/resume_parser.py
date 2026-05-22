import os


def extract_text_from_file(file_path: str) -> str:
    ext = os.path.splitext(file_path)[1].lower()

    if ext == ".pdf":
        return _extract_pdf(file_path)
    elif ext in (".docx", ".doc"):
        return _extract_docx(file_path)
    elif ext in (".txt", ".md", ".json"):
        return _extract_text(file_path)
    else:
        return f"[不支持的文件格式: {ext}]"


def _extract_pdf(file_path: str) -> str:
    # try pdfplumber first (better for structured PDFs)
    try:
        import pdfplumber

        parts = []
        with pdfplumber.open(file_path) as pdf:
            for page in pdf.pages:
                text = page.extract_text()
                if text:
                    parts.append(text)
        result = "\n".join(parts)
        if result.strip():
            return result
    except Exception:
        pass

    # fallback to PyPDF2
    try:
        from PyPDF2 import PdfReader

        reader = PdfReader(file_path)
        parts = [p.extract_text() or "" for p in reader.pages]
        return "\n".join(parts)
    except Exception:
        pass

    return "[无法解析PDF文件]"


def _extract_docx(file_path: str) -> str:
    try:
        from docx import Document

        doc = Document(file_path)
        parts = [p.text for p in doc.paragraphs if p.text.strip()]
        return "\n".join(parts)
    except Exception as e:
        return f"[DOCX解析失败: {e}]"


def _extract_text(file_path: str) -> str:
    for enc in ("utf-8", "gbk", "gb2312", "latin-1"):
        try:
            with open(file_path, "r", encoding=enc) as f:
                return f.read()
        except (UnicodeDecodeError, UnicodeError):
            continue
    return "[无法读取文本文件]"
