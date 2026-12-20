# Plan: MySQL Database & Backend for SPK Pemilihan Kurir Bintang 5 (ARAS)

**Status:** Draft — not executed  
**Scope:** Replace the current browser `localStorage` persistence with MySQL-backed CRUD for criteria. Keep the existing Dashboard and Data Kriteria screens.

---

## 1. Current State

| Area | Current implementation |
|---|---|
| Screens | `index.html` (Dashboard), `criteria.html` (Data Kriteria) |
| Demo screens | Removed; only the two screens above remain |
| Data storage | Browser `localStorage`, key `spk_aras_criteria_v1` |
| Shared store | `assets/static/js/pages/aras-criteria-store.js` |
| Dashboard script | `assets/static/js/pages/dashboard.js` |
| Criteria script | `assets/static/js/pages/criteria.js` |
| Seed data | C1–C7, C1–C6 Benefit, C7 Cost, bobot 20/20/20/15/5/10/10 = 100% |
| Backend | None currently |

The CRUD flow already supports create, edit, delete, total-weight validation, and dashboard synchronization in the browser. This plan migrates persistence and validation to MySQL through a backend API.

---

## 2. Goals and Non-Goals

### Goals
- Store criteria in MySQL instead of `localStorage`.
- Provide a REST API for list, detail, create, update, and delete.
- Keep the current Dashboard and Data Kriteria UI/UX.
- Enforce the same validation rules on the server:
  - Required `kode`, `nama`, `jenis`, `bobot`.
  - Unique `kode`.
  - `jenis` is `Benefit` or `Cost`.
  - `bobot` must be greater than 0 and at most 100.
  - Total bobot must not exceed 100% after create/update.
- Return total bobot and validity status so both screens stay in sync.
- Keep credentials outside source control via environment variables.

### Non-Goals
- Full ARAS ranking calculation (alternatives, assessment matrix, normalization, ranking) is not part of this phase.
- Authentication/authorization is not part of this phase unless requested before implementation.
- Multi-user concurrency features beyond basic transactions and constraints.

---

## 3. Decisions Needed Before Implementation

1. **Backend stack.** Recommended: Node.js + Express + `mysql2` (fits the existing static HTML/JS project and allows serving `dist` and `/api` from one process).
   - Alternative: PHP native/Laravel if deployment will use shared hosting/XAMPP.
2. **Database connection details:** host, port, database name, username, password.
3. **Total bobot rule:** keep current behavior (reject only when total > 100%, allow < 100% with warning) or require exactly 100% before saving?
4. **Criteria names:** the image only specifies code, Benefit/Cost type, and weight. The current descriptive names are editable placeholders; confirm whether to keep them or use official names.
5. **Deployment target:** local development only or production/shared hosting.

---

## 4. Database Design

### Database name
`spk_aras_kurir` (adjustable)

### Table: `criteria`

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `BIGINT UNSIGNED` | `AUTO_INCREMENT PRIMARY KEY` | Internal identifier |
| `kode` | `VARCHAR(10)` | `NOT NULL`, `UNIQUE` | Examples: `C1`–`C7` |
| `nama` | `VARCHAR(100)` | `NOT NULL` | Example: `Ketepatan Waktu Pengiriman` |
| `jenis` | `ENUM('Benefit', 'Cost')` | `NOT NULL`, `DEFAULT 'Benefit'` | Matches image |
| `bobot` | `DECIMAL(5,2)` | `NOT NULL` | Percent; server validates `0 < bobot <= 100` |
| `created_at` | `TIMESTAMP` | `DEFAULT CURRENT_TIMESTAMP` | Audit |
| `updated_at` | `TIMESTAMP` | `DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP` | Audit |

Additional notes:
- For MySQL 8+, optionally add a `CHECK (bobot > 0 AND bobot <= 100)` constraint.
- Application-level validation remains mandatory for compatibility with older MySQL/MariaDB versions.
- Total bobot is a cross-row rule, so it must be validated by the API inside a transaction before insert/update.
- Sorting in list queries: natural order by code, e.g. `C1, C2, ..., C10` (not plain lexicographic order).

### Seed data

| Kode | Nama (editable default) | Jenis | Bobot |
|---|---|---|---:|
| C1 | Ketepatan Waktu Pengiriman | Benefit | 20.00 |
| C2 | Kecepatan Pengiriman | Benefit | 20.00 |
| C3 | Kualitas Layanan | Benefit | 20.00 |
| C4 | Jumlah Pengiriman | Benefit | 15.00 |
| C5 | Rating Pelanggan | Benefit | 5.00 |
| C6 | Kepatuhan SOP | Benefit | 10.00 |
| C7 | Biaya Pengiriman | Cost | 10.00 |
| **Total** | | | **100.00** |

The seed script should be idempotent or run once during initial migration.

### Future-ready consideration
If the system later adds full ARAS calculations, new tables such as `alternatives`, `assessments`, and optional `criteria_weights_history` can be added without changing the `criteria` table shape. Keep those out of this phase.

---

## 5. API Contract

Recommended base path: `/api`

### Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/criteria` | List all criteria with summary metadata |
| `GET` | `/api/criteria/:id` | Get one criterion |
| `POST` | `/api/criteria` | Create criterion |
| `PUT` | `/api/criteria/:id` | Update criterion |
| `DELETE` | `/api/criteria/:id` | Delete criterion |
| `GET` | `/api/criteria/summary` or included metadata | Dashboard summary (optional; list response can include it) |

### Request body for create/update

```json
{
  "kode": "C8",
  "nama": "Kriteria Baru",
  "jenis": "Benefit",
  "bobot": 10
}
```

### List response shape

```json
{
  "data": [
    {
      "id": 1,
      "kode": "C1",
      "nama": "Ketepatan Waktu Pengiriman",
      "jenis": "Benefit",
      "bobot": 20,
      "created_at": "2026-01-01T00:00:00.000Z",
      "updated_at": "2026-01-01T00:00:00.000Z"
    }
  ],
  "meta": {
    "count": 7,
    "total_bobot": 100,
    "is_valid": true
  }
}
```

### Error responses

| Status | Case |
|---|---|
| `400` / `422` | Validation error (required field, invalid `jenis`, invalid `bobot`, total > 100%) |
| `404` | Criterion not found |
| `409` | Duplicate `kode` |
| `500` | Unexpected server/database error |

Standard error shape:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Kode kriteria sudah digunakan.",
    "fields": {
      "kode": "Kode kriteria sudah digunakan."
    }
  }
}
```

### Server-side validation rules
1. Trim and uppercase `kode`; require non-empty, allowed characters, max length 10.
2. `kode` must be unique, excluding the current row on update.
3. `nama` must be non-empty, max length 100.
4. `jenis` must be exactly `Benefit` or `Cost`.
5. `bobot` must be numeric, `> 0`, and `<= 100`; round to 2 decimals.
6. Before insert/update, read current total excluding the edited row inside a transaction; reject if `currentTotal + newBobot > 100`.
7. Return total and `is_valid` so the UI can warn when total is not 100%.

---

## 6. Backend Structure (Recommended Node.js/Express)

Planned files (to be created during implementation, not now):

```text
server/
  package.json
  .env.example
  src/
    app.js              # Express app, static serving, error middleware
    db.js               # mysql2 connection pool from env
    routes/criteria.js  # REST routes
    controllers/criteriaController.js
    validators/criteriaValidator.js
    middleware/errorHandler.js
  database/
    schema.sql          # CREATE DATABASE/TABLE
    seed.sql            # 7 initial criteria
  tests/                # API validation tests
```

Configuration keys in `.env.example`:
- `PORT`
- `DB_HOST`
- `DB_PORT`
- `DB_NAME`
- `DB_USER`
- `DB_PASSWORD`

Serving approach:
- Serve `dist/` as static files from the same backend server, making `/api` same-origin.
- Use parameterized queries (`?` placeholders) only.
- Keep `DB_PASSWORD` out of the repository.

---

## 7. Frontend Changes (Planned)

### New API client
Create something like `assets/static/js/pages/aras-criteria-api.js`:
- `list()`, `create(payload)`, `update(id, payload)`, `remove(id)`.
- Uses `fetch` with JSON headers.
- Normalizes API errors into field errors and a general message.

### `criteria.js` changes
- Replace `ArasCriteriaStore.load/save` calls with async API calls.
- Show loading state while fetching.
- Disable the Save button during POST/PUT.
- Map server validation errors to existing inline field errors.
- Keep SweetAlert2 delete confirmation and success toasts.
- Handle network/server failure with an inline alert or toast.
- Remove `localStorage` as the source of truth.

### `dashboard.js` changes
- Fetch criteria from `/api/criteria` instead of `localStorage`.
- Keep existing stat cards, weight chart, summary table, and weight-validity alert.
- Handle loading/failure states gracefully (e.g., show an error alert if API is unavailable).

### HTML changes
- `criteria.html` and `index.html` keep the same layout and sidebar.
- Load the new API client script before `criteria.js` / `dashboard.js`.
- Optionally add a small loading indicator in the table/card area.

### Existing localStorage store
- Retire `aras-criteria-store.js` after migration.
- Optional migration helper: if the user has existing localStorage data, provide a one-time import script/button or migrate during development. Since the current seed matches the image, a fresh MySQL seed is usually sufficient.

---

## 8. Implementation Phases

### Phase 1 — Database setup
- Create database and `criteria` table.
- Add seed data for C1–C7.
- Verify total = 100.00.

### Phase 2 — Backend API
- Create backend project and DB connection pool.
- Implement CRUD endpoints and validation.
- Test with curl/Postman:
  - list returns 7 seeded criteria and total 100
  - create duplicate kode returns 409
  - create bobot over remaining total returns 422
  - edit/delete work and total updates
  - invalid payloads return clear field errors

### Phase 3 — Frontend integration
- Add API client module.
- Update `criteria.js` to use API for list/create/update/delete.
- Update `dashboard.js` to use API for stats/chart/table.
- Ensure modal validation messages and toasts still work.
- Remove localStorage usage from runtime.

### Phase 4 — Verification
- Load Dashboard and Data Kriteria with backend running.
- Verify CRUD persists after page reload and server restart.
- Verify dashboard reflects changes from criteria page.
- Verify error states when backend is down or validation fails.
- Run through the full image data scenario:
  - C1–C6 Benefit, C7 Cost
  - weights 20/20/20/15/5/10/10
  - total 100%

### Phase 5 — Cleanup / documentation
- Remove obsolete localStorage-only code.
- Document environment setup and start commands.
- Update README with database import and run instructions.

---

## 9. Acceptance Criteria

- [ ] Criteria data is stored in MySQL, not `localStorage`.
- [ ] Dashboard and Data Kriteria both read from the same API.
- [ ] Create, edit, and delete criteria persist in MySQL.
- [ ] Duplicate `kode` is rejected with a clear error.
- [ ] `jenis` only accepts `Benefit` or `Cost`.
- [ ] Bobot validation prevents total exceeding 100%.
- [ ] Total bobot and validity status display correctly on both screens.
- [ ] Existing UI layout, sidebar, dark mode, modal, and delete confirmation remain functional.
- [ ] No database credentials are committed to source control.
- [ ] No unused demo screens are reintroduced.

---

## 10. Open Questions

1. Which backend stack will be used: Node.js/Express, PHP native, or Laravel?
2. Is authentication required for accessing the CRUD screens?
3. Should saving be blocked unless total bobot is exactly 100%, or keep the current warning-only behavior when total < 100%?
4. What are the final official names for criteria C1–C7?
5. Should the system migrate existing browser localStorage data, or start fresh from MySQL seed data?

---

**No implementation has been performed for this MySQL plan.**
