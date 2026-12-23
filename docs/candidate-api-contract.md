# Candidate form API — contract for the backend

The candidate opens `https://<form host>/v/{token}` from the invite email. These endpoints
load what that link should show, save each step as the candidate fills it, take their files,
and submit. Status: **proposed**. The form in `invite_form` runs on a mock with these shapes
(`src/app/core/invite.service.ts`) until they exist.

## Conventions

Same as the console API (`backend/requirements/api_curls.md`), with these differences:

- **No login.** The `{token}` in the path is the only credential. No `Authorization` header.
- **Base path:** `/api/public/invites/{token}`. Keep it apart from the signed-in routes so
  auth middleware, CORS and rate limits can differ.
- **Envelope:** `{ "success": true, "message": "…", "data": {…}, "errors": {…} }`.
  `errors` (field → message) only on `409` and `422`.
- **Dates:** `DD-MM-YYYY` for dates, `YYYY-MM-DDTHH:MM:SS` for date-times, `MM-YYYY` for a month.
- **Relations** go in as ids (`state_id`) and come back with `{ "id", "name" }` too (`state`).
- **Field names** are the column names of the matching `*-verifications` table, so a saved
  step maps straight onto those rows.

### Status codes

| Code | When |
|---|---|
| `200` | ok |
| `201` | file uploaded |
| `400` | bad JSON, unknown step key |
| `404` | token unknown, malformed, or replaced by a newer invite. **Same body for all three**, so a wrong token learns nothing |
| `409` | invite already submitted (any write), or submit with steps not complete |
| `410` | invite expired (any write). Reads still answer `200` with `status: "expired"` |
| `413` | file over 10 MB |
| `415` | file type not allowed |
| `422` | validation; `errors` keys are field paths, e.g. `entries.1.company_name` |
| `429` | too many requests from one IP or token |

---

## 1. Load the form config

```
GET /api/public/invites/{token}
```

The first call. Tells the form who the candidate is, which steps to show, how many entries
each step needs, and how far they got. **The form builds itself from `steps`.**

### Response `200`

```json
{
  "success": true,
  "message": "Invite loaded",
  "data": {
    "invite": {
      "status": "open",
      "sent_on": "16-12-2026",
      "expires_on": "30-12-2026",
      "submitted_at": null,
      "reference": null
    },
    "candidate": {
      "first_name": "Priya",
      "last_name": "Sharma",
      "gender": "female",
      "date_of_birth": "14-08-1996",
      "email": "priya.sharma@gmail.com",
      "mobile": "9876543210",
      "designation": "Software Engineer"
    },
    "company": { "id": 4, "name": "Acme Technologies", "logo_url": null },
    "lot": { "id": 12, "name": "Lot B-12" },
    "hr_contact": { "name": "Neha Kapoor", "email": "hr@acme.example" },
    "steps": [
      { "key": "personal", "check": null, "min": 1, "max": 1 },
      {
        "key": "identity",
        "check": "identity",
        "min": 2,
        "max": 2,
        "options": {
          "document_types": ["aadhaar", "pan", "passport", "dl"],
          "required_document_types": ["aadhaar"],
          "back_photo_required_for": ["aadhaar", "passport", "dl"]
        }
      },
      {
        "key": "address",
        "check": "address",
        "min": 1,
        "max": 1,
        "options": { "proof_required": true }
      },
      {
        "key": "education",
        "check": "education",
        "min": 1,
        "max": 4,
        "options": { "course_levels": ["doctorate", "masters", "bachelors", "diploma", "class_12", "class_10"] }
      },
      {
        "key": "employment",
        "check": "employment",
        "min": 3,
        "max": 3,
        "options": { "allow_fresher": true, "payslips_required": false }
      },
      { "key": "reference", "check": "reference", "min": 2, "max": 3 },
      { "key": "review", "check": null, "min": 1, "max": 1 }
    ],
    "progress": {
      "completed_steps": ["personal"],
      "last_saved_at": "2026-12-23T08:55:12"
    },
    "upload_rules": {
      "max_mb": 10,
      "types": ["image/jpeg", "image/png", "image/webp", "image/gif", "application/pdf"]
    }
  }
}
```

### Fields

| Field | Meaning |
|---|---|
| `invite.status` | `open` → show the form. `submitted` → show "You're all done" with `reference`. `expired` → show "Link expired" with `sent_on`, `expires_on`, `hr_contact` |
| `candidate` | From the employee record. Prefills Personal details. `email` is shown locked |
| `steps` | In display order. Only the checks set on the candidate's lot, plus `personal` first and `review` last |
| `steps[].min` / `max` | How many entries the step needs. In the example: **identity 2, address 1, employment 3**. `min` = `max` means exactly that many |
| `steps[].options` | Per-check settings. Unknown keys are ignored by the form |
| `identity.options.required_document_types` | IDs that must be among the entries, e.g. Aadhaar always, plus any one more |
| `employment.options.allow_fresher` | Shows "No, this is my first job". If chosen, `min` doesn't apply |
| `progress.completed_steps` | Steps saved with `complete: true`. The form resumes at the first step not in this list |

> **Where `min`/`max` come from:** a new per-lot setting in the console, e.g. on
> `PUT /api/lots/{id}`: `"check_config": { "identity": { "min": 2, "max": 2 }, "employment": { "min": 3, "max": 3 } }`.
> A check with no setting defaults to `min: 1, max: 1`.

### Response `404`

```json
{ "success": false, "message": "This link isn't valid.", "data": null }
```

---

## 2. Lookups for dropdowns

```
GET /api/public/invites/{token}/lookups/states
GET /api/public/invites/{token}/lookups/districts?state_id=21
GET /api/public/invites/{token}/lookups/countries
```

Active rows from the master tables, only `id` and `name`, no paging. Same `404`/`429`
rules as above.

```json
{
  "success": true,
  "message": "States",
  "data": [
    { "id": 21, "name": "Maharashtra" },
    { "id": 22, "name": "Karnataka" }
  ]
}
```

---

## 3. Steps: get, save, update

A step is saved as one document. The same call creates it the first time and updates it after.

| Action | Method & path |
|---|---|
| Get all saved steps | `GET /api/public/invites/{token}/steps` |
| Get one step | `GET /api/public/invites/{token}/steps/{step}` |
| Save or update one step | `PUT /api/public/invites/{token}/steps/{step}` |

`{step}` is one of the `steps[].key` values from the config except `review`. A key not in
this invite's config answers `400`.

### Save or update — `PUT /steps/{step}`

```json
{
  "complete": true,
  "data": { … the step's fields, see section 4 … }
}
```

| `complete` | Use | Validation | Effect |
|---|---|---|---|
| `false` | Autosave while typing (the form sends it about every 2 seconds after a change) | Types and formats only. Empty required fields are fine | Stored as a draft. `status: "draft"` |
| `true` | "Save and continue" | Everything: required fields, formats, `min`/`max`, required ID types, date order | Step marked complete and added to `progress.completed_steps` |

Rules:

- **`PUT` replaces the whole step.** Send every field, not only the changed ones.
- **Entries keep their ids.** Send `id` for an entry that exists, `null` for a new one.
  An existing entry missing from the array is deleted.
- **Saving a complete step as a draft** (`complete: false`) moves it back to `draft`.
- **Files** are referenced by the `path` that the upload endpoint returned (section 5).
  A path that wasn't uploaded on this invite is a `422`.

### Response `200` — save, and get one step

```json
{
  "success": true,
  "message": "Step saved",
  "data": {
    "step": "employment",
    "status": "complete",
    "saved_at": "2026-12-23T09:02:40",
    "data": { … as sent, with ids filled in, file objects expanded and relations named … }
  }
}
```

`status` is `not_started` (GET only; `data` is `null`), `draft` or `complete`.

### Response `200` — get all steps

```json
{
  "success": true,
  "message": "Steps",
  "data": [
    { "step": "personal", "status": "complete", "saved_at": "2026-12-23T08:55:12", "data": { … } },
    { "step": "identity", "status": "draft", "saved_at": "2026-12-23T08:58:01", "data": { … } },
    { "step": "address", "status": "not_started", "saved_at": null, "data": null }
  ]
}
```

The form calls this once after loading the config, to restore answers on any device.

### Response `422`

```json
{
  "success": false,
  "message": "Some fields need attention.",
  "data": null,
  "errors": {
    "entries": "Add 3 employers.",
    "entries.0.last_date": "Your last day can't be before your joining date.",
    "entries.1.appointment_letter_file": "Add your appointment or offer letter.",
    "entries.2.hr_email": "Enter a valid email."
  }
}
```

The form shows each message under its field, so write them for the candidate.

---

## 4. Step payloads

What goes in `data` on `PUT`, and comes back on `GET`. A file field is sent as its upload
`path` string and comes back as the upload object (section 5). **Bold** fields are
required when `complete: true`.

### `personal`

Updates the employee record (`first_name`, `last_name`, `gender`, `date_of_birth`, `mobile`)
plus fields that feed PCC and the report.

```json
{
  "first_name": "Priya",
  "last_name": "Sharma",
  "father_name": "Rakesh Sharma",
  "date_of_birth": "14-08-1996",
  "gender": "female",
  "marital_status": "single",
  "nationality": "Indian",
  "mobile": "9876543210",
  "photo_file": "uploads/9f2c1d7e4b6a-priya-photo.jpg"
}
```

| Field | Rule |
|---|---|
| **`first_name`**, **`last_name`** | 1–60 chars |
| **`father_name`** | 1–120 chars |
| **`date_of_birth`** | Date, in the past |
| **`gender`** | `female`, `male`, `other`, `undisclosed` |
| `marital_status` | `single`, `married`, `divorced`, `widowed`, or empty |
| **`nationality`** | text |
| **`mobile`** | 10 digits starting 6–9, no `+91` |
| **`photo_file`** | upload path, image only |
| `email` | **not accepted**; read-only from the invite |

### `identity` → `identity-verifications`, one row per entry

```json
{
  "entries": [
    {
      "id": 31,
      "document_type": "aadhaar",
      "doc_number": "123456789012",
      "name": "Priya Sharma",
      "father_name": "Rakesh Sharma",
      "dob": "14-08-1996",
      "front_file": "uploads/0a1b2c3d4e5f-aadhaar-front.jpg",
      "back_file": "uploads/6a7b8c9d0e1f-aadhaar-back.jpg"
    },
    {
      "id": null,
      "document_type": "pan",
      "doc_number": "ABCDE1234F",
      "name": "Priya Sharma",
      "father_name": "Rakesh Sharma",
      "dob": "14-08-1996",
      "front_file": "uploads/1c2d3e4f5a6b-pan.jpg",
      "back_file": null
    }
  ]
}
```

| Field | Rule |
|---|---|
| `entries` | Between the step's `min` and `max`. Each `document_type` once. Must include every `required_document_types` |
| **`document_type`** | One of `options.document_types` |
| **`doc_number`** | aadhaar: 12 digits (spaces stripped before storing). pan: `ABCDE1234F`. passport: `K1234567`. dl: state code + 13 digits |
| **`name`**, **`father_name`**, **`dob`** | As printed on the card |
| **`front_file`** | upload path |
| `back_file` | Required for types in `options.back_photo_required_for` |

Store `doc_number` encrypted, like `portal_password`. List endpoints in the console should
show it masked (`XXXX XXXX 9012`).

### `address` → `address-verifications`

`min`/`max` above 1 means past addresses too (e.g. last 3 years); the first entry is current.

```json
{
  "entries": [
    {
      "id": null,
      "current_address": "Flat 12, MG Road, Camp area",
      "state_id": 21,
      "district_id": 305,
      "pincode": "411001",
      "landmark": "Near Camp post office",
      "residing_from": "03-2023",
      "residing_to": null,
      "proof_file": "uploads/2d3e4f5a6b7c-electricity-bill.pdf"
    }
  ]
}
```

| Field | Rule |
|---|---|
| **`current_address`** | 10–300 chars |
| **`state_id`**, **`district_id`** | district must belong to the state |
| **`pincode`** | 6 digits |
| **`residing_from`** | Month, not in the future. The backend fills `duration_of_stay` from it |
| `residing_to` | Month; `null` for the current address |
| `landmark` | text |
| **`proof_file`** | When `options.proof_required` |

> `residing_from` / `residing_to` are **new columns** on `address-verifications`. The table
> has `duration_of_stay` (text) today; the backend can keep writing that as e.g. `3 years 9 months`.

### `education` → `education-verifications`, one row per entry

```json
{
  "entries": [
    {
      "id": 18,
      "course_level": "bachelors",
      "course_name": "B.E. Computer Engineering",
      "college_name": "COEP Technological University",
      "institute": "Savitribai Phule Pune University",
      "enrollment_number": "B150334218",
      "passing_year": 2018,
      "course_status": "completed",
      "cgpa": "8.2 CGPA",
      "degree_file": "uploads/3e4f5a6b7c8d-be-degree.pdf",
      "marksheet_file": null
    }
  ]
}
```

| Field | Rule |
|---|---|
| `entries` | Between `min` and `max`, highest qualification first |
| **`course_level`** | One of `options.course_levels` |
| **`course_name`**, **`college_name`**, **`institute`** | text |
| **`passing_year`** | 4-digit year, 1950 to this year + 6 |
| **`course_status`** | `completed` or `pursuing` |
| `enrollment_number`, `cgpa` | text |
| **`degree_file`** | upload path |
| `marksheet_file` | upload path |

### `employment` → `employment-verifications`, one row per entry

```json
{
  "has_experience": true,
  "entries": [
    {
      "id": null,
      "company_name": "Wipro Technologies",
      "employee_code": "WT-204118",
      "designation": "Senior Developer",
      "employment_type": "full_time",
      "joining_date": "05-04-2021",
      "last_date": null,
      "is_current": true,
      "hr_name": "Rohit Verma",
      "hr_email": "rohit.verma@wipro.example",
      "hr_number": "9822098220",
      "appointment_letter_file": "uploads/4f5a6b7c8d9e-wipro-offer.pdf",
      "resignation_letter_file": null,
      "payslips": ["uploads/5a6b7c8d9e0f-payslip-nov.pdf"]
    }
  ]
}
```

| Field | Rule |
|---|---|
| **`has_experience`** | `false` only when `options.allow_fresher`; then send `entries: []` and the check is closed as "fresher" |
| `entries` | When `has_experience`: between `min` and `max`, most recent first |
| **`company_name`**, **`designation`** | text |
| **`employment_type`** | `full_time`, `part_time`, `contract`, `intern` |
| **`joining_date`** | Date, not in the future |
| `last_date` | **Required unless `is_current`**. Not before `joining_date` |
| `is_current` | At most one entry. **New column** |
| `hr_name`, `hr_email`, `hr_number` | Optional; email and 10-digit number formats when given |
| **`appointment_letter_file`** | upload path |
| `resignation_letter_file` | upload path (relieving letter) |
| `payslips` | up to 6 paths; required when `options.payslips_required` |

### `reference` → `reference-verifications`, one row per entry

```json
{
  "entries": [
    {
      "id": null,
      "reference_name": "Anil Mehta",
      "association_with_reference": "manager",
      "reference_company_name": "Wipro Technologies",
      "reference_number": "9822012345",
      "reference_email": "anil.mehta@wipro.example",
      "known_since": "3 years"
    }
  ]
}
```

| Field | Rule |
|---|---|
| `entries` | Between `min` and `max` |
| **`reference_name`**, **`reference_company_name`** | text |
| **`association_with_reference`** | `manager`, `colleague`, `hr`, `client`, `professor` |
| **`reference_number`** | 10 digits starting 6–9 |
| **`reference_email`** | email |
| `known_since` | text |

---

## 5. Upload a file

```
POST /api/public/invites/{token}/uploads
Content-Type: multipart/form-data   (one field: "file")
```

Same rules as `POST /api/uploads`: JPG, PNG, WebP, GIF or PDF, at most 10 MB. Check the
type from the file's bytes, not only its name. The file is tied to this invite; nothing
else can reference it.

### Response `201`

```json
{
  "success": true,
  "message": "File uploaded",
  "data": {
    "path": "uploads/30c7fdbe79b52db493ee282f-proof.pdf",
    "name": "proof.pdf",
    "size": 18234,
    "content_type": "application/pdf"
  }
}
```

```
GET /api/public/invites/{token}/uploads/{name}
```

Returns the file, only if it was uploaded on this invite, so the candidate can preview it.
`404` otherwise. Uploads never referenced by a step are deleted 7 days after submit or expiry.

---

## 6. Submit

```
POST /api/public/invites/{token}/submit
```

```json
{
  "consent": true,
  "consent_text_version": "2026-12-v1"
}
```

The backend:

1. Checks every step except `review` is `complete` and still valid.
2. Writes the answers into the `*-verifications` rows for this employee (status `pending`,
   `initiated_at` now) and the employee record.
3. Stores the consent with time, IP and user agent.
4. Locks the invite: `status: "submitted"`. Further writes answer `409`.

### Response `200`

```json
{
  "success": true,
  "message": "Submitted",
  "data": {
    "reference": "BGV-2026-00418",
    "submitted_at": "2026-12-23T09:10:05",
    "checks": ["identity", "address", "education", "employment", "reference"]
  }
}
```

### Response `409` — not complete

```json
{
  "success": false,
  "message": "Finish every step before you submit.",
  "data": null,
  "errors": { "steps.education": "Not complete", "steps.reference": "Not complete" }
}
```

### Response `422`

```json
{ "success": false, "message": "Give your consent to submit.", "data": null, "errors": { "consent": "Required" } }
```

---

## 7. Security

- **Token:** at least 32 random bytes, URL-safe base64. Store only its SHA-256 hash.
  Sending a new invite replaces the old token.
- **Expiry:** 14 days from `sent_on` (or a per-company setting). Expired invites keep their
  drafts; a new invite for the same employee carries them over.
- **No leaks:** an unknown token gets the same `404` body and timing as a replaced one.
  Never put candidate data in URLs or logs.
- **Rate limits:** e.g. 60 requests a minute per token, 20 unknown-token `404`s a minute
  per IP, 30 uploads an hour per token.
- **CORS:** allow only the form's origin.
- **Audit:** log submit and every step save with time and IP, for the verification file.

---

## 8. What the console side needs

- `PUT /api/lots/{id}`: `check_config` with `min`, `max`, `options` per check (section 1).
- `POST /api/candidate-invites/send` (already planned in `bgv_frontend`): creates the token
  and emails `https://<form host>/v/{token}`.
- The candidate's answers appear in the console as the normal `*-verifications` rows after
  submit; drafts before submit are visible read-only, e.g. `GET /api/employees/{id}/invite`.

## Changes the form needs once this lands

- Read `steps[].min`/`max` and `options`: identity becomes a list of IDs (2 in the example),
  address can take past addresses, employment starts with `min` employer cards.
- States and districts from the lookups, sent as `state_id` / `district_id` instead of names.
- Dates converted to `DD-MM-YYYY` on save and back on load.
- Drafts saved with `PUT … complete: false` instead of `localStorage`, and restored with
  `GET /steps`.
- Field renames to match the columns: `photo` → `photo_file`, employment `current` →
  `is_current`, address `duration_of_stay` → `residing_from`.
