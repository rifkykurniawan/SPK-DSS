USE `spk_aras_kurir`;

INSERT IGNORE INTO `criteria` (`kode`, `nama`, `jenis`, `bobot`) VALUES
('C1', 'Ketepatan Waktu Pengiriman', 'Benefit', 20.00),
('C2', 'Kecepatan Pengiriman', 'Benefit', 20.00),
('C3', 'Kualitas Layanan', 'Benefit', 20.00),
('C4', 'Jumlah Pengiriman', 'Benefit', 15.00),
('C5', 'Rating Pelanggan', 'Benefit', 5.00),
('C6', 'Kepatuhan SOP', 'Benefit', 10.00),
('C7', 'Biaya Pengiriman', 'Cost', 10.00);
