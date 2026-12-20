<?php

declare(strict_types=1);

final class KurirValidator
{
    public static function validate(array $input): array
    {
        $errors = [];

        $kodeRaw = $input['kode'] ?? '';
        $namaRaw = $input['nama'] ?? '';

        $kode = is_scalar($kodeRaw) ? strtoupper(trim((string) $kodeRaw)) : '';
        $nama = is_scalar($namaRaw) ? trim((string) $namaRaw) : '';

        if ($kode === '') {
            $errors['kode'] = 'Kode kurir wajib diisi.';
        } elseif (strlen($kode) > 10) {
            $errors['kode'] = 'Kode kurir maksimal 10 karakter.';
        } elseif (!preg_match('/^[A-Z0-9_-]+$/', $kode)) {
            $errors['kode'] = 'Kode hanya boleh berisi huruf, angka, tanda hubung, atau underscore.';
        }

        if ($nama === '') {
            $errors['nama'] = 'Nama kurir wajib diisi.';
        } else {
            $namaLength = function_exists('mb_strlen') ? mb_strlen($nama) : strlen($nama);
            if ($namaLength > 100) {
                $errors['nama'] = 'Nama kurir maksimal 100 karakter.';
            }
        }

        return [
            'valid' => $errors === [],
            'errors' => $errors,
            'data' => [
                'kode' => $kode,
                'nama' => $nama,
            ],
        ];
    }
}
