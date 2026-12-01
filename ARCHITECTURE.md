# AyurVidhI System Architecture (ER Diagram)

```mermaid
erDiagram
    USERS {
        UUID user_id PK
        string email
        string hashed_password
        string full_name
        string role
        datetime created_at
        datetime updated_at
    }
    PRACTITIONERS {
        UUID practitioner_id PK
        string email
        string full_name
        string license_number
        string bio
        datetime created_at
        datetime updated_at
    }
    PRACTITIONER_SPECIALTIES {
        UUID practitioner_id FK
        string specialty
    }
    PRACTITIONER_CERTIFICATIONS {
        UUID practitioner_id FK
        string cert_name
        string issued_by
        datetime issued_date
    }
    APPOINTMENTS {
        UUID appointment_id PK
        UUID user_id FK
        UUID practitioner_id FK
        datetime start_time
        datetime end_time
        string status
        datetime created_at
    }
    MEDICAL_RECORDS {
        UUID record_id PK
        UUID user_id FK
        UUID appointment_id FK
        string record_type
        string summary
        datetime created_at
    }
    DOCUMENTS {
        UUID doc_id PK
        string title
        UUID owner_id FK
        string embedding_id
        datetime created_at
        datetime updated_at
    }
    TAGS {
        INT tag_id PK
        string name
        string description
    }
    RECORD_FILES {
        UUID file_id PK
        UUID record_id FK
        string file_path
        string mime_type
        int size_bytes
        datetime uploaded_at
    }
    RECORD_TAGS {
        UUID record_id FK
        INT tag_id FK
    }
    DOCUMENT_VERSIONS {
        UUID version_id PK
        UUID doc_id FK
        int version_number
        string content
        UUID author_id FK
        datetime created_at
    }
    DOCUMENT_TAGS {
        UUID doc_id FK
        INT tag_id FK
    }
    USER_ROLES {
        UUID user_id FK
        string role_name
    }
    PRACTITIONER_ROLES {
        UUID practitioner_id FK
        string role_name
    }
    USER_PREFERENCES {
        UUID pref_id PK
        UUID user_id FK
        string key
        string value
    }
    USER_SESSIONS {
        UUID session_id PK
        UUID user_id FK
        datetime started_at
        datetime ended_at
        string ip_address
        string user_agent
    }
    FEEDBACK {
        UUID feedback_id PK
        UUID user_id FK
        int rating
        string comment
        datetime created_at
    }
    APPOINTMENT_NOTES {
        UUID note_id PK
        UUID appointment_id FK
        UUID author_id FK
        string content
        datetime created_at
    }
    
    USERS ||--o{ APPOINTMENTS : books
    USERS ||--o{ FEEDBACK : writes
    USERS ||--o{ USER_PREFERENCES : has
    PRACTITIONERS ||--o{ APPOINTMENTS : conducts
    PRACTITIONERS ||--o{ PRACTITIONER_SPECIALTIES : has
    PRACTITIONERS ||--o{ PRACTITIONER_CERTIFICATIONS : holds
    APPOINTMENTS ||--|{ MEDICAL_RECORDS : generates
    MEDICAL_RECORDS ||--o{ RECORD_FILES : stores
    MEDICAL_RECORDS ||--o{ RECORD_TAGS : tags
    RECORD_TAGS }|..|{ TAGS : defines
    DOCUMENTS ||--o{ DOCUMENT_VERSIONS : has
    DOCUMENTS ||--o{ DOCUMENT_TAGS : labeled
    DOCUMENT_TAGS }|..|{ TAGS : defines
    USERS ||--o{ USER_ROLES : assigned
    PRACTITIONERS ||--o{ PRACTITIONER_ROLES : assigned
    USERS ||--o{ USER_SESSIONS : logs
    APPOINTMENTS ||--o{ APPOINTMENT_NOTES : contains
```