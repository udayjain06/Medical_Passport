# Product API catalog

Generated from the FastAPI OpenAPI document by `scripts/export_product_api.py`.
This catalog covers profile, document, timeline, and FHIR workflows.
The development API's `/docs` page provides request and response schemas.

| Method | Path | Operation |
|---|---|---|
| GET | `/api/documents` | List Documents |
| POST | `/api/documents` | Upload Document |
| DELETE | `/api/documents/{document_id}` | Delete Document |
| GET | `/api/documents/{document_id}` | Document Details |
| PATCH | `/api/documents/{document_id}` | Update Document |
| GET | `/api/documents/{document_id}/content` | Document Content |
| GET | `/api/documents/{document_id}/extraction` | Read Extraction |
| PUT | `/api/documents/{document_id}/extraction` | Update Extraction |
| POST | `/api/documents/{document_id}/extraction/confirm` | Confirm Extraction |
| POST | `/api/documents/{document_id}/extraction/reject` | Reject Extraction |
| POST | `/api/documents/{document_id}/process` | Process Document |
| GET | `/api/export/fhir` | Export Fhir |
| GET | `/api/profile` | Read Profile |
| PUT | `/api/profile` | Write Profile |
| GET | `/api/timeline` | List Events |
| POST | `/api/timeline` | Create Event |
| DELETE | `/api/timeline/{event_id}` | Delete Event |
| GET | `/api/timeline/{event_id}` | Read Event |
| PUT | `/api/timeline/{event_id}` | Update Event |
