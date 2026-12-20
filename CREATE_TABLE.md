# MySQL Create Table — SPK Pemilihan Kurir Bintang 5 (ARAS)

SQL commands to create the database and the `criteria` table used by the PHP CRUD API.

## Database and Table

```sql
CREATE DATABASE IF NOT EXISTS `spk_aras_kurir`
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE `spk_aras_kurir`;

CREATE TABLE IF NOT EXISTS `criteria` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `kode` VARCHAR(10) NOT NULL,
    `nama` VARCHAR(100) NOT NULL,
    `jenis` ENUM('Benefit', 'Cost') NOT NULL DEFAULT 'Benefit',
    `bobot` DECIMAL(5,2) NOT NULL,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_criteria_kode` (`kode`),
    CONSTRAINT `chk_criteria_bobot` CHECK (`bobot` > 0 AND `bobot` <= 100)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;
```

## Column Notes

| Column | Description |
|---|---|
| `id` | Auto-increment primary key |
| `kode` | Unique criterion code, e.g. `C1`–`C7` |
| `nama` | Criterion name |
| `jenis` | `Benefit` or `Cost` |
| `bobot` | Weight in percent, validated between 0 and 100 |
| `created_at` | Row creation timestamp |
| `updated_at` | Automatic last-update timestamp |

## MySQL Version Note

The `CHECK` constraint is enforced in MySQL 8.0.16+. On older MySQL/MariaDB versions it may be ignored, so the PHP API must still validate `bobot` and the total weight.
