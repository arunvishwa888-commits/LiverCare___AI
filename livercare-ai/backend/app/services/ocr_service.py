"""
OCR extraction service for lab report images and PDFs.

Uses pytesseract for image OCR and pdfplumber for text-based PDFs.
Falls back to pytesseract if pdfplumber extracts no text (scanned PDF).
"""

import io
import logging
import os
import tempfile
from pathlib import Path

logger = logging.getLogger(__name__)


def extract_text_from_image(image_bytes: bytes) -> str:
    """Extract text from an image using pytesseract OCR."""
    try:
        import pytesseract
        from PIL import Image

        image = Image.open(io.BytesIO(image_bytes))
        # Preprocess: convert to grayscale for better OCR
        image = image.convert("L")
        text = pytesseract.image_to_string(image, lang="eng")
        return text.strip()
    except ImportError:
        logger.warning(
            "pytesseract or Pillow not installed. "
            "Install with: pip install pytesseract Pillow"
        )
        return ""
    except Exception as e:
        logger.error(f"Image OCR failed: {e}")
        return ""


def extract_text_from_pdf(pdf_bytes: bytes) -> str:
    """Extract text from a PDF using pdfplumber (text layer) with pytesseract fallback."""
    text = ""

    # Try pdfplumber first (for text-based PDFs)
    try:
        import pdfplumber

        with tempfile.NamedTemporaryFile(suffix=".pdf", delete=False) as tmp:
            tmp.write(pdf_bytes)
            tmp_path = tmp.name

        try:
            with pdfplumber.open(tmp_path) as pdf:
                for page in pdf.pages:
                    page_text = page.extract_text()
                    if page_text:
                        text += page_text + "\n"
        finally:
            os.unlink(tmp_path)

        if text.strip():
            return text.strip()
    except ImportError:
        logger.warning("pdfplumber not installed. Install with: pip install pdfplumber")
    except Exception as e:
        logger.error(f"pdfplumber extraction failed: {e}")

    # Fallback: try PyMuPDF
    try:
        import fitz  # PyMuPDF

        doc = fitz.open(stream=pdf_bytes, filetype="pdf")
        for page in doc:
            text += page.get_text() + "\n"
        doc.close()

        if text.strip():
            return text.strip()
    except ImportError:
        pass
    except Exception as e:
        logger.error(f"PyMuPDF extraction failed: {e}")

    # Fallback: OCR each page as image via pytesseract
    try:
        from pdf2image import convert_from_bytes

        images = convert_from_bytes(pdf_bytes)
        for img in images:
            import pytesseract

            page_text = pytesseract.image_to_string(img, lang="eng")
            text += page_text + "\n"
    except ImportError:
        logger.warning("pdf2image not installed for scanned PDF fallback.")
    except Exception as e:
        logger.error(f"pdf2image OCR fallback failed: {e}")

    return text.strip()


def extract_text(file_bytes: bytes, filename: str) -> str:
    """
    Route to the appropriate extraction method based on file extension.
    Returns the extracted raw text.
    """
    ext = Path(filename).suffix.lower()

    if ext == ".pdf":
        return extract_text_from_pdf(file_bytes)
    elif ext in (".png", ".jpg", ".jpeg", ".tiff", ".bmp", ".webp"):
        return extract_text_from_image(file_bytes)
    else:
        logger.warning(f"Unsupported file type: {ext}")
        return ""
