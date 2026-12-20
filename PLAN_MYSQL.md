# Plan: MySQL Database & PHP Backend for SPK Pemilihan Kurir Bintang 5 (ARAS)

**Status:** Draft — not executed  
**Scope:** Replace the current browser `localStorage` persistence with a MySQL-backed CRUD API built with PHP. **MySQL is the single source of truth for all criteria data.** Keep the existing Dashboard and Data Kriteria screens built with Bootstrap.

---

## 1. Current State

| Area | Current implementation |
|---|---|
| Screens | `index.html` (Dashboard), `criteria.html` (Data Kriteria) |
| Frontend stack | HTML, Bootstrap 5 (Mazer admin template), vanilla JavaScript |
| Demo screens | Removed; only the two screens above remain |
| Data storage | Browser `localStorage`, key `spk_aras_criteria_v1` |
| Shared store | `assets/static/js/pages/aras-criteria-store.js` |
| Dashboard script | `assets/static/js/pages/dashboard.js` |
| Criteria script | `assets/static/js/pages/criteria.js` |
| Modal / feedback UI | Bootstrap modal + SweetAlert2 |
| Seed data | C1–C7, C1–C6 Benefit, C7 Cost, bobot 20/20/20/15/5/10/10 = 100% |
| Backend | None currently — will be PHP |
| Database | None currently — will be MySQL |

The CRUD flow already supports create, edit, delete, total-weight validation, and dashboard synchronization in the browser. This plan migrates persistence and validation to MySQL through a PHP API.

---

## 2. Goals and Non-Goals

### Goals
- Store all criteria data in MySQL only; do not persist criteria in `localStorage` or any browser storage.
- Build a REST-style API using **PHP 8.x + PDO (MySQL driver)**.
- Keep the current Bootstrap-based Dashboard and Data Kriteria UI/UX.
- Enforce validation on the server (PHP) as well as the client (JavaScript):
  - Required `kode`, `nama`, `jenis`, `bobot`.
  - Unique `kode`.
  - `jenis` is `Benefit` or `Cost`.
  - `bobot` must be greater than 0 and at most 100.
  - Total bobot must not exceed 100% after create/update.
- Return total bobot and validity status so both screens stay in sync.
- Keep database credentials outside source control.
- Use prepared statements to prevent SQL injection.

### Non-Goals
- Full ARAS ranking calculation (alternatives, assessment matrix, normalization, ranking) is not part of this phase.
- Authentication/authorization is not part of this phase unless requested before implementation.
- A JavaScript SPA framework (React/Vue) is not needed; keep existing HTML + Bootstrap + vanilla JS.
- Multi-user concurrency features beyond basic transactions and constraints.

---

## 3. Confirmed Stack & Decisions

### Confirmed
| Layer | Choice |
|---|---|
| Frontend | HTML + **Bootstrap 5** (existing Mazer template), vanilla JavaScript |
| Backend | **PHP 8.x** with PDO (`pdo_mysql`) |
| Database | **MySQL 8.x** (MariaDB 10.4+ compatible if needed) |
| Data storage | **MySQL only** — all criteria data is read from and written to MySQL |
| Browser storage | Not used for criteria data; `localStorage` remains only for the existing dark/light theme preference |
| API format | JSON over HTTP, same-origin `/api` |

### Recommended implementation style
- **Native PHP with PDO** is recommended because the frontend is already static HTML and the scope is a small CRUD API. This works on XAMPP/Laragon, shared hosting, or PHP's built-in server without a build step.
- If a framework is required later, Laravel can implement the same database schema and API contract, but it is not required for this scope.

### Remaining decisions before implementation
1. **Database connection details:** host, port, database name, username, password.
2. **Total bobot rule:** keep current behavior (reject only when total > 100%, allow < 100% with warning) or require exactly 100% before saving?
3. **Criteria names:** the image only specifies code, Benefit/Cost type, and weight. The current descriptive names are editable placeholders; confirm whether to keep them or use official names.
4. **Deployment target:** local development (XAMPP/Laragon/PHP built-in server) or production/shared hosting.
5. **Web server:** Apache (`.htaccess`) or Nginx. This affects whether `/api/criteria` uses URL rewriting or a direct `.php` endpoint.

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
| `bobot` | `DECIMAL(5,2)` | `NOT NULL` | Percent; PHP validates `0 < bobot <= 100` |
| `created_at` | `TIMESTAMP` | `DEFAULT CURRENT_TIMESTAMP` | Audit |
| `updated_at` | `TIMESTAMP` | `DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP` | Audit |

Additional notes:
- Use `utf8mb4` and `utf8mb4_unicode_ci` for the database/table.
- Use InnoDB for transaction support.
- For MySQL 8+, optionally add `CHECK (bobot > 0 AND bobot <= 100)`. PHP validation remains mandatory for older MySQL/MariaDB versions.
- Total bobot is a cross-row rule, so it must be validated by PHP inside a database transaction before insert/update.
- Sorting in list queries: natural order by code, e.g. `C1, C2, ..., C10` (not plain lexicographic order). In MySQL:
  ```sql
  ORDER BY CASE
      WHEN kode REGEXP '^C[0-9]+$' THEN CAST(SUBSTRING(kode, 2) AS UNSIGNED)
      ELSE 999999
  END, kode
  ```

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
| `GET` | `/api/criteria/{id}` | Get one criterion |
| `POST` | `/api/criteria` | Create criterion |
| `PUT` | `/api/criteria/{id}` | Update criterion |
| `DELETE` | `/api/criteria/{id}` | Delete criterion |

Implementation note for plain PHP:
- **Simplest portable approach:** single entry point `api/criteria.php` handling methods, with `GET/POST` on the collection and `GET/PUT/DELETE` via `?id=...`.
- **Pretty-URL approach:** `api/index.php` front controller with Apache `.htaccess` or Nginx `try_files` rewrite. Choose based on the web server decision.
- JSON request bodies are read with `file_get_contents('php://input')` and decoded with `json_decode(..., true)`.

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

### Server-side validation rules (PHP)
1. Trim and uppercase `kode`; require non-empty, allowed characters, max length 10.
2. `kode` must be unique, excluding the current row on update.
3. `nama` must be non-empty, max length 100.
4. `jenis` must be exactly `Benefit` or `Cost`.
5. `bobot` must be numeric, `> 0`, and `<= 100`; round to 2 decimals.
6. Before insert/update, inside a transaction, read the current total excluding the edited row; reject if `currentTotal + newBobot > 100`.
7. Return total and `is_valid` so the UI can warn when total is not 100%.
8. Always use PDO prepared statements with bound parameters.
9. Set `Content-Type: application/json; charset=utf-8` on every API response.
10. Catch `PDOException` and return a generic `500` message without exposing SQL or credentials.

---

## 6. Backend Structure (PHP + PDO)

Planned files (to be created during implementation, not now):

```text
api/
  config/
    database.example.php   # template credentials committed to repo
    database.php           # real credentials, gitignored
  lib/
    Database.php           # PDO connection factory
    Response.php           # JSON response helpers
    CriteriaValidator.php  # validation + error formatting
  models/
    Criteria.php           # SQL queries (findAll, findById, create, update, delete)
  controllers/
    CriteriaController.php # request handling + transaction logic
  criteria.php             # API entry point (GET/POST/PUT/DELETE)
  .htaccess                # optional, only if using pretty URLs
database/
  schema.sql               # CREATE DATABASE/TABLE
  seed.sql                 # 7 initial criteria
tests/
  api-criteria.http        # manual/API smoke test requests
```

Configuration:
- `api/config/database.php` returns an array with `host`, `port`, `name`, `user`, `pass`, `charset`.
- Add `api/config/database.php` to `.gitignore`; commit only `database.example.php`.
- Or read `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` from server environment variables when available.

PHP/PDO requirements:
- PHP 8.1+ recommended.
- Extensions: `pdo`, `pdo_mysql`, `json` (built-in for modern PHP).
- PDO options:
  - `PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION`
  - `PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC`
  - `PDO::ATTR_EMULATE_PREPARES => false`

Serving approach:
- Place the `api/` directory alongside `index.html` and `criteria.html` so both frontend and API are same-origin.
- Local development options:
  - XAMPP/Laragon: serve project folder via Apache/MySQL.
  - PHP built-in server: `php -S localhost:8000` from the project root (routing limitation: use direct `.php` endpoint).
- Production: configure Apache/Nginx to serve static files and execute PHP only inside `api/`.

---

## 7. Frontend Changes (Planned)

### Frontend stack constraint
Keep the existing **Bootstrap 5** template (`app.css`, `app-dark.css`, `iconly.css`, Bootstrap bundle in `app.js`). Do not introduce a new CSS framework or SPA framework.

### New API client
Create `assets/static/js/pages/aras-criteria-api.js`:
- `list()`, `create(payload)`, `update(id, payload)`, `remove(id)`.
- Uses `fetch` with JSON headers.
- Normalizes API errors into field errors and a general message.
- Throws/returns consistent errors for network failures and non-2xx responses.

### `criteria.js` changes
- Replace `ArasCriteriaStore.load/save` calls with async API calls.
- Keep Bootstrap modal for Add/Edit.
- Show loading state while fetching.
- Disable the Save button during POST/PUT.
- Map server validation errors to existing inline field errors.
- Keep SweetAlert2 delete confirmation and success toasts.
- Handle network/server failure with an inline alert or toast.
- Remove `localStorage` usage for criteria data completely; MySQL via the PHP API is the only source of truth.

### `dashboard.js` changes
- Fetch criteria from the PHP API instead of `localStorage`.
- Keep existing Bootstrap stat cards, weight chart, summary table, and weight-validity alert.
- Handle loading/failure states gracefully (e.g., show an error alert if API is unavailable).

### HTML changes
- `criteria.html` and `index.html` keep the same Bootstrap layout and sidebar.
- Load the new API client script before `criteria.js` / `dashboard.js`.
- Optionally add a small loading indicator in the table/card area.

### Existing localStorage store
- Remove `aras-criteria-store.js` from the runtime; the frontend must never fall back to `localStorage` when the API is unavailable.
- Data storage is MySQL only. If the API cannot be reached, show an error state instead of reading or writing local data.
- The only allowed `localStorage` usage in the app is the existing UI theme preference in `dark.js`.
- Start the database from the MySQL seed data (`seed.sql`). If old browser data must be retained, use a one-time import script that writes to MySQL; it must not remain as runtime storage.

---

## 8. Implementation Phases

### Phase 1 — Database setup
- Create database and `criteria` table in MySQL (`schema.sql`).
- Add seed data for C1–C7 (`seed.sql`).
- Verify total = 100.00.

### Phase 2 — PHP API
- Create `api/config/database.php` (gitignored) and PDO connection factory.
- Implement `Criteria` model with prepared statements.
- Implement validation and response helpers.
- Implement CRUD endpoints in `api/criteria.php`.
- Test with curl/Postman or `.http` file:
  - list returns 7 seeded criteria and total 100
  - create duplicate kode returns 409
  - create bobot over remaining total returns 422
  - edit/delete work and total updates
  - invalid payloads return clear field errors
  - API returns JSON even on errors

### Phase 3 — Frontend integration
- Add API client module.
- Update `criteria.js` to use API for list/create/update/delete.
- Update `dashboard.js` to use API for stats/chart/table.
- Ensure Bootstrap modal validation messages and SweetAlert2 toasts still work.
- Remove all localStorage usage for criteria data from runtime; MySQL via API is the only data storage.

### Phase 4 — Verification
- Load Dashboard and Data Kriteria with PHP + MySQL running.
- Verify CRUD persists after page reload and server restart.
- Verify dashboard reflects changes from criteria page.
- Verify error states when backend is down or validation fails.
- Run through the full image data scenario:
  - C1–C6 Benefit, C7 Cost
  - weights 20/20/20/15/5/10/10
  - total 100%

### Phase 5 — Cleanup / documentation
- Delete obsolete localStorage-only criteria code (`aras-criteria-store.js`).
- Document database import, PHP configuration, and run commands.
- Update README with setup instructions.

---

## 9. Acceptance Criteria

- [ ] Criteria data is stored in MySQL only, not `localStorage`.
- [ ] MySQL is the single source of truth for criteria data; the frontend has no localStorage fallback.
- [ ] Backend API is implemented in PHP with PDO prepared statements.
- [ ] Frontend remains built with Bootstrap 5 and existing template styling.
- [ ] Dashboard and Data Kriteria both read from the same PHP API.
- [ ] Create, edit, and delete criteria persist in MySQL.
- [ ] Duplicate `kode` is rejected with a clear error.
- [ ] `jenis` only accepts `Benefit` or `Cost`.
- [ ] Bobot validation prevents total exceeding 100%.
- [ ] Total bobot and validity status display correctly on both screens.
- [ ] Existing Bootstrap modal, sidebar, dark mode, and SweetAlert2 delete confirmation remain functional.
- [ ] Database credentials are not committed to source control.
- [ ] No unused demo screens are reintroduced.

---

## 10. Open Questions

1. Is native PHP + PDO acceptable, or should a PHP framework (e.g., Laravel) be used?
2. What PHP/MySQL environment will be used: XAMPP, Laragon, shared hosting, or Docker?
3. Is authentication required for accessing the CRUD screens?
4. Should saving be blocked unless total bobot is exactly 100%, or keep the current warning-only behavior when total < 100%?
5. What are the final official names for criteria C1–C7?
6. Should old browser localStorage data be imported once into MySQL, or start fresh from MySQL seed data?

---

**No implementation has been performed for this MySQL + PHP plan.**
