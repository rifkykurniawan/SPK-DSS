-- Master data kurir untuk SPK Pemilihan Kurir Bintang 5 (ARAS)

USE `spk_aras_kurir`;

CREATE TABLE IF NOT EXISTS `kurir` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `kode` VARCHAR(10) NOT NULL,
    `nama` VARCHAR(100) NOT NULL,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_kurir_kode` (`kode`)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO `kurir` (`kode`, `nama`) VALUES
('A1', 'Wulan'),
('A2', 'Sidiq'),
('A3', 'Andri'),
('A4', 'Eka'),
('A5', 'Rusdi');
