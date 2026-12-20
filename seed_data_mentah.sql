-- Seed data mentah untuk 5 kurir
-- Jalankan setelah tabel `kurir` dan `data_mentah` dibuat serta data master kurir (A1-A5) tersedia.
-- Query ini akan menambahkan 5 baris data mentah. Jalankan sekali agar tidak terjadi duplikasi.

USE `spk_aras_kurir`;

INSERT INTO `data_mentah` (`kurir_id`, `c1`, `c2`, `c3`, `c4`, `c5`, `c6`, `c7`)
SELECT
    k.`id`,
    d.`c1`,
    d.`c2`,
    d.`c3`,
    d.`c4`,
    d.`c5`,
    d.`c6`,
    d.`c7`
FROM (
    SELECT 'A1' AS `kode`, 96.00 AS `c1`, 92.00 AS `c2`, 125.00 AS `c3`, 56.00 AS `c4`, 9.00 AS `c5`, 18.00 AS `c6`, 25.00 AS `c7`
    UNION ALL
    SELECT 'A2', 91.00, 96.00, 110.00, 62.00, 10.00, 22.00, 35.00
    UNION ALL
    SELECT 'A3', 86.00, 88.00, 80.00, 47.00, 7.00, 11.00, 52.00
    UNION ALL
    SELECT 'A4', 95.00, 90.00, 98.00, 53.00, 8.00, 15.00, 32.00
    UNION ALL
    SELECT 'A5', 82.00, 83.00, 65.00, 46.00, 6.00, 8.00, 61.00
) AS d
INNER JOIN `kurir` AS k ON k.`kode` = d.`kode`;
