from __future__ import annotations

import io
import threading
import warnings

import numpy as np
import pypdfium2 as pdfium
from PIL import Image
from rapidocr_onnxruntime import RapidOCR

_engine: RapidOCR | None = None
_ocr_lock = threading.Lock()
_pdf_lock = threading.Lock()
Image.MAX_IMAGE_PIXELS = 20_000_000


class DocumentImageTooLargeError(ValueError):
    """Raised when an uploaded raster image exceeds the OCR pixel limit."""


def _safe_image(data: bytes) -> Image.Image:
    try:
        with warnings.catch_warnings():
            warnings.simplefilter("error", Image.DecompressionBombWarning)
            with Image.open(io.BytesIO(data)) as image:
                pixel_limit = Image.MAX_IMAGE_PIXELS
                if pixel_limit is not None and image.width * image.height > pixel_limit:
                    raise DocumentImageTooLargeError
                image.load()
                return image.convert("RGB")
    except (Image.DecompressionBombWarning, Image.DecompressionBombError):
        raise DocumentImageTooLargeError from None


def _ocr_lines(image: Image.Image) -> list[dict]:
    global _engine
    with _ocr_lock:
        if _engine is None:
            _engine = RapidOCR()
        result, _elapsed = _engine(np.asarray(image))
    return [
        {"text": str(text).strip(), "confidence": float(confidence)}
        for _box, text, confidence in (result if result is not None else [])
        if str(text).strip()
    ]


def extract_pages(data: bytes, file_format: str) -> list[dict]:
    if file_format == "pdf":
        output = []
        # PDFium calls are serialized because its public API is not thread-safe.
        with _pdf_lock:
            pdf = pdfium.PdfDocument(data)
            try:
                if len(pdf) > 20:
                    raise ValueError("Documents over 20 pages need to be split before processing")
                for index in range(len(pdf)):
                    page = pdf[index]
                    try:
                        textpage = page.get_textpage()
                        try:
                            text = textpage.get_text_range()
                        finally:
                            textpage.close()
                        lines = [
                            {"text": line.strip(), "confidence": 1.0}
                            for line in text.splitlines()
                            if line.strip()
                        ]
                        if sum(c.isalnum() for c in text) < 20:
                            bitmap = page.render(scale=2.0)
                            try:
                                image = bitmap.to_pil().convert("RGB")
                            finally:
                                bitmap.close()
                            lines = _ocr_lines(image)
                        output.append({"page": index + 1, "lines": lines})
                    finally:
                        page.close()
            finally:
                pdf.close()
        return output
    if file_format in {"jpg", "png"}:
        with _safe_image(data) as image:
            return [{"page": 1, "lines": _ocr_lines(image)}]
    raise ValueError("Unsupported document format")
