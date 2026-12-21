"""Export the product workflow endpoint catalog from the development OpenAPI document."""

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))

from app.main import app  # noqa: E402


def product_path(path: str) -> bool:
    return (
        path == "/api/profile"
        or path == "/api/export/fhir"
        or path == "/api/documents"
        or path.startswith("/api/documents/")
        or path == "/api/timeline"
        or path.startswith("/api/timeline/")
    )


def main() -> None:
    lines = [
        "# Product API catalog",
        "",
        "Generated from the FastAPI OpenAPI document by `scripts/export_product_api.py`.",
        "This catalog covers profile, document, timeline, and FHIR workflows.",
        "The development API's `/docs` page provides request and response schemas.",
        "",
        "| Method | Path | Operation |",
        "|---|---|---|",
    ]
    paths = app.openapi()["paths"]
    for path in sorted(filter(product_path, paths)):
        for method, operation in sorted(paths[path].items()):
            if method in {"get", "post", "put", "patch", "delete"}:
                summary = operation.get("summary", "").replace("|", "\\|")
                lines.append(f"| {method.upper()} | `{path}` | {summary} |")
    (ROOT / "docs" / "API_CATALOG.md").write_text("\n".join(lines) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
