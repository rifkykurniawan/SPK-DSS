-- Tabel data mentah penilaian kurir (ARAS)
-- Satu kurir dapat memiliki banyak data mentah (tidak ada UNIQUE pada kurir_id).
-- Jalankan create_kurir.sql terlebih dahulu karena tabel ini membutuhkan tabel `kurir`.

USE `spk_aras_kurir`;

CREATE TABLE IF NOT EXISTS `data_mentah` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `kurir_id` BIGINT UNSIGNED NOT NULL,
    `c1` DECIMAL(12,2) NOT NULL,
    `c2` DECIMAL(12,2) NOT NULL,
    `c3` DECIMAL(12,2) NOT NULL,
    `c4` DECIMAL(12,2) NOT NULL,
    `c5` DECIMAL(12,2) NOT NULL,
    `c6` DECIMAL(12,2) NOT NULL,
    `c7` DECIMAL(12,2) NOT NULL,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `idx_data_mentah_kurir` (`kurir_id`),
    CONSTRAINT `fk_data_mentah_kurir`
        FOREIGN KEY (`kurir_id`) REFERENCES `kurir` (`id`)
        ON UPDATE CASCADE
        ON DELETE CASCADE
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;
