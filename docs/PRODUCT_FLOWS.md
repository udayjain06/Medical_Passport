# Product diagrams

## Record relationships

```mermaid
erDiagram
    PATIENT_PROFILE ||--o{ EMERGENCY_CONTACT : includes
    PATIENT_PROFILE ||--o{ MEDICAL_DOCUMENT : contains
    MEDICAL_DOCUMENT ||--o{ DOCUMENT_EXTRACTION : produces
    PATIENT_PROFILE ||--o{ TIMELINE_EVENT : records
    DOCUMENT_EXTRACTION o|--o{ TIMELINE_EVENT : sources
```

The diagram shows the main product relationships. The database also stores account, sharing, and history records.

## Document data flow

```mermaid
flowchart LR
    A[Document] --> B[Embedded PDF text or local OCR]
    B --> C[Rule-based suggestions]
    C --> D[Patient review]
    D --> E[Confirmed timeline entries]
    E --> F[Patient record summary]
```

## From review to an emergency card

```mermaid
sequenceDiagram
    participant Patient
    participant App
    participant Processor
    Patient->>App: Add a synthetic document
    App->>Processor: Request text extraction
    Processor-->>App: Return suggested facts
    App-->>Patient: Show source and suggestions
    Patient->>App: Review and confirm selected facts
    App-->>Patient: Show timeline entries
    Patient->>App: Choose emergency card details
    App-->>Patient: Display the card
```
