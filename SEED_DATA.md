# Seed Data — Kriteria ARAS

The `criteria` table is empty after creation. Run this SQL in phpMyAdmin (`spk_aras_kurir` → SQL tab) to insert the 7 criteria from the image.

```sql
USE `spk_aras_kurir`;

INSERT IGNORE INTO `criteria` (`kode`, `nama`, `jenis`, `bobot`) VALUES
('C1', 'Ketepatan Waktu Pengiriman', 'Benefit', 20.00),
('C2', 'Kecepatan Pengiriman', 'Benefit', 20.00),
('C3', 'Kualitas Layanan', 'Benefit', 20.00),
('C4', 'Jumlah Pengiriman', 'Benefit', 15.00),
('C5', 'Rating Pelanggan', 'Benefit', 5.00),
('C6', 'Kepatuhan SOP', 'Benefit', 10.00),
('C7', 'Biaya Pengiriman', 'Cost', 10.00);
```

Verify:

```sql
SELECT `kode`, `nama`, `jenis`, `bobot`
FROM `criteria`
ORDER BY CASE
    WHEN `kode` REGEXP '^C[0-9]+$' THEN CAST(SUBSTRING(`kode`, 2) AS UNSIGNED)
    ELSE 999999
END, `kode`;

SELECT SUM(`bobot`) AS total_bobot FROM `criteria`;
```

Expected total: `100.00`.

After executing, reload:

- Data Kriteria: `http://192.168.111.105/SPK-DSS/criteria.html`
- Dashboard: `http://192.168.111.105/SPK-DSS/index.html`

The SQL file is also available at `seed.sql`.
