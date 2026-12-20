<?php

declare(strict_types=1);

final class CriteriaValidator
{
    public static function validate(array $input): array
    {
        $errors = [];

        $kodeRaw = $input['kode'] ?? '';
        $namaRaw = $input['nama'] ?? '';
        $jenisRaw = $input['jenis'] ?? '';

        $kode = is_scalar($kodeRaw) ? strtoupper(trim((string) $kodeRaw)) : '';
        $nama = is_scalar($namaRaw) ? trim((string) $namaRaw) : '';
        $jenisInput = is_scalar($jenisRaw) ? strtolower(trim((string) $jenisRaw)) : '';
        $jenis = $jenisInput === 'benefit' ? 'Benefit' : ($jenisInput === 'cost' ? 'Cost' : '');
        $rawBobot = $input['bobot'] ?? null;

        if ($kode === '') {
            $errors['kode'] = 'Kode kriteria wajib diisi.';
        } elseif (strlen($kode) > 10) {
            $errors['kode'] = 'Kode kriteria maksimal 10 karakter.';
        } elseif (!preg_match('/^[A-Z0-9_-]+$/', $kode)) {
            $errors['kode'] = 'Kode hanya boleh berisi huruf, angka, tanda hubung, atau underscore.';
        }

        if ($nama === '') {
            $errors['nama'] = 'Nama kriteria wajib diisi.';
        } else {
            $namaLength = function_exists('mb_strlen') ? mb_strlen($nama) : strlen($nama);
            if ($namaLength > 100) {
                $errors['nama'] = 'Nama kriteria maksimal 100 karakter.';
            }
        }

        if ($jenis === '') {
            $errors['jenis'] = 'Jenis kriteria harus Benefit atau Cost.';
        }

        $bobot = 0.0;
        if ($rawBobot === null || $rawBobot === '') {
            $errors['bobot'] = 'Bobot wajib diisi.';
        } elseif (is_bool($rawBobot) || !is_numeric($rawBobot)) {
            $errors['bobot'] = 'Bobot harus berupa angka.';
        } else {
            $bobot = round((float) $rawBobot, 2);

            if ($bobot <= 0) {
                $errors['bobot'] = 'Bobot harus lebih besar dari 0.';
            } elseif ($bobot > 100) {
                $errors['bobot'] = 'Bobot tidak boleh lebih dari 100%.';
            }
        }

        return [
            'valid' => $errors === [],
            'errors' => $errors,
            'data' => [
                'kode' => $kode,
                'nama' => $nama,
                'jenis' => $jenis,
                'bobot' => $bobot,
            ],
        ];
    }
}
