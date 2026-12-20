<?php

declare(strict_types=1);

final class CriteriaController
{
    public static function create(): void
    {
        $rawBody = file_get_contents('php://input');
        $input = json_decode($rawBody === false ? '' : $rawBody, true);

        if (!is_array($input)) {
            Response::error('INVALID_JSON', 'Request body harus berupa JSON yang valid.', 400);
        }

        $validation = CriteriaValidator::validate($input);

        if (!$validation['valid']) {
            Response::error(
                'VALIDATION_ERROR',
                'Data kriteria tidak valid.',
                422,
                $validation['errors']
            );
        }

        $data = $validation['data'];
        $pdo = Database::connection();

        try {
            $pdo->beginTransaction();
            $criteria = new Criteria($pdo);

            if ($criteria->kodeExists($data['kode'])) {
                $pdo->rollBack();
                Response::error(
                    'DUPLICATE_KODE',
                    'Kode kriteria sudah digunakan.',
                    409,
                    ['kode' => 'Kode kriteria sudah digunakan.']
                );
            }

            $currentTotal = $criteria->totalBobotForUpdate();
            $newTotal = round($currentTotal + $data['bobot'], 2);

            if ($newTotal > 100) {
                $pdo->rollBack();
                $remaining = round(100 - $currentTotal, 2);
                $message = sprintf(
                    'Total bobot melebihi 100%%. Total saat ini %s%%, sisa bobot yang tersedia %s%%.',
                    self::formatNumber($currentTotal),
                    self::formatNumber(max(0.0, $remaining))
                );

                Response::error(
                    'TOTAL_EXCEEDS_LIMIT',
                    $message,
                    422,
                    ['bobot' => $message]
                );
            }

            $created = $criteria->create($data);
            $pdo->commit();

            Response::json([
                'message' => 'Kriteria berhasil ditambahkan.',
                'data' => $created,
                'meta' => [
                    'total_bobot' => $newTotal,
                    'is_valid' => abs($newTotal - 100) < 0.001,
                ],
            ], 201);
        } catch (PDOException $exception) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }

            if ($exception->getCode() === '23000') {
                Response::error(
                    'DUPLICATE_KODE',
                    'Kode kriteria sudah digunakan.',
                    409,
                    ['kode' => 'Kode kriteria sudah digunakan.']
                );
            }

            error_log($exception->getMessage());
            Response::error('INTERNAL_ERROR', 'Terjadi kesalahan pada server.', 500);
        } catch (Throwable $exception) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }

            error_log($exception->getMessage());
            Response::error('INTERNAL_ERROR', 'Terjadi kesalahan pada server.', 500);
        }
    }

    private static function formatNumber(float $value): string
    {
        $rounded = round($value, 2);
        return fmod($rounded, 1.0) === 0.0 ? (string) (int) $rounded : (string) $rounded;
    }
}
