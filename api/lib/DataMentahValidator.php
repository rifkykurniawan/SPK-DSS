<?php

declare(strict_types=1);

final class DataMentahValidator
{
    private const FIELD_LABELS = [
        'c1' => 'C1 (Absensi)',
        'c2' => 'C2 (TTD Jam 12.00)',
        'c3' => 'C3 (Suskes)',
        'c4' => 'C4 (Pickup)',
        'c5' => 'C5 (Pelatihan)',
        'c6' => 'C6 (QR)',
        'c7' => 'C7 (Retur)',
    ];

    public static function validate(array $input): array
    {
        $errors = [];
        $values = [];

        $kurirRaw = $input['kurir_id'] ?? '';
        $kurirId = null;

        if ($kurirRaw === '' || $kurirRaw === null) {
            $errors['kurir_id'] = 'Kurir wajib dipilih.';
        } else {
            $validatedId = filter_var($kurirRaw, FILTER_VALIDATE_INT);
            if ($validatedId === false || $validatedId <= 0) {
                $errors['kurir_id'] = 'Kurir tidak valid.';
            } else {
                $kurirId = (int) $validatedId;
            }
        }

        foreach (self::FIELD_LABELS as $field => $label) {
            $raw = $input[$field] ?? null;

            if ($raw === null || $raw === '') {
                $errors[$field] = 'Nilai ' . $label . ' wajib diisi.';
                continue;
            }

            if (is_bool($raw) || !is_numeric($raw)) {
                $errors[$field] = 'Nilai ' . $label . ' harus berupa angka.';
                continue;
            }

            $number = round((float) $raw, 2);
            if ($number < 0) {
                $errors[$field] = 'Nilai ' . $label . ' tidak boleh negatif.';
                continue;
            }

            $values[$field] = $number;
        }

        return [
            'valid' => $errors === [],
            'errors' => $errors,
            'data' => [
                'kurir_id' => $kurirId,
                'c1' => $values['c1'] ?? 0.0,
                'c2' => $values['c2'] ?? 0.0,
                'c3' => $values['c3'] ?? 0.0,
                'c4' => $values['c4'] ?? 0.0,
                'c5' => $values['c5'] ?? 0.0,
                'c6' => $values['c6'] ?? 0.0,
                'c7' => $values['c7'] ?? 0.0,
            ],
        ];
    }
}
