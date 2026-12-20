<?php

declare(strict_types=1);

final class CriteriaController
{
    public static function index(): void
    {
        try {
            $criteria = (new Criteria(Database::connection()))->findAll();

            Response::json([
                'data' => $criteria,
                'meta' => self::summary($criteria),
            ]);
        } catch (PDOException $exception) {
            self::databaseError($exception);
        } catch (Throwable $exception) {
            self::unexpectedError($exception);
        }
    }

    public static function show(int $id): void
    {
        try {
            $criteria = (new Criteria(Database::connection()))->findById($id);

            if ($criteria === null) {
                Response::error('NOT_FOUND', 'Kriteria tidak ditemukan.', 404);
            }

            Response::json(['data' => $criteria]);
        } catch (PDOException $exception) {
            self::databaseError($exception);
        } catch (Throwable $exception) {
            self::unexpectedError($exception);
        }
    }

    public static function create(): void
    {
        $input = self::readJsonBody();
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
                self::respondTotalExceeded($currentTotal);
            }

            $created = $criteria->create($data);
            $pdo->commit();

            $all = $criteria->findAll();

            Response::json([
                'message' => 'Kriteria berhasil ditambahkan.',
                'data' => $created,
                'meta' => self::summary($all),
            ], 201);
        } catch (PDOException $exception) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            self::databaseError($exception);
        } catch (Throwable $exception) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            self::unexpectedError($exception);
        }
    }

    public static function update(int $id): void
    {
        $input = self::readJsonBody();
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

            if ($criteria->findById($id) === null) {
                $pdo->rollBack();
                Response::error('NOT_FOUND', 'Kriteria tidak ditemukan.', 404);
            }

            if ($criteria->kodeExists($data['kode'], $id)) {
                $pdo->rollBack();
                Response::error(
                    'DUPLICATE_KODE',
                    'Kode kriteria sudah digunakan.',
                    409,
                    ['kode' => 'Kode kriteria sudah digunakan.']
                );
            }

            $otherTotal = $criteria->totalBobotForUpdate($id);
            $newTotal = round($otherTotal + $data['bobot'], 2);

            if ($newTotal > 100) {
                $pdo->rollBack();
                self::respondTotalExceeded($otherTotal);
            }

            $updated = $criteria->update($id, $data);
            $pdo->commit();

            $all = $criteria->findAll();

            Response::json([
                'message' => 'Kriteria berhasil diperbarui.',
                'data' => $updated,
                'meta' => self::summary($all),
            ]);
        } catch (PDOException $exception) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            self::databaseError($exception);
        } catch (Throwable $exception) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            self::unexpectedError($exception);
        }
    }

    public static function delete(int $id): void
    {
        $pdo = Database::connection();

        try {
            $pdo->beginTransaction();
            $criteria = new Criteria($pdo);

            if ($criteria->findById($id) === null) {
                $pdo->rollBack();
                Response::error('NOT_FOUND', 'Kriteria tidak ditemukan.', 404);
            }

            $criteria->delete($id);
            $pdo->commit();

            $all = $criteria->findAll();

            Response::json([
                'message' => 'Kriteria berhasil dihapus.',
                'meta' => self::summary($all),
            ]);
        } catch (PDOException $exception) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            self::databaseError($exception);
        } catch (Throwable $exception) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            self::unexpectedError($exception);
        }
    }

    private static function readJsonBody(): array
    {
        $rawBody = file_get_contents('php://input');
        $input = json_decode($rawBody === false ? '' : $rawBody, true);

        if (!is_array($input)) {
            Response::error('INVALID_JSON', 'Request body harus berupa JSON yang valid.', 400);
        }

        return $input;
    }

    private static function summary(array $criteria): array
    {
        $totalBobot = 0.0;

        foreach ($criteria as $item) {
            $totalBobot += (float) ($item['bobot'] ?? 0);
        }

        $totalBobot = round($totalBobot, 2);

        return [
            'count' => count($criteria),
            'total_bobot' => $totalBobot,
            'is_valid' => count($criteria) > 0 && abs($totalBobot - 100) < 0.001,
        ];
    }

    private static function respondTotalExceeded(float $currentTotal): void
    {
        $remaining = max(0.0, round(100 - $currentTotal, 2));
        $message = sprintf(
            'Total bobot melebihi 100%%. Total saat ini %s%%, sisa bobot yang tersedia %s%%.',
            self::formatNumber($currentTotal),
            self::formatNumber($remaining)
        );

        Response::error(
            'TOTAL_EXCEEDS_LIMIT',
            $message,
            422,
            ['bobot' => $message]
        );
    }

    private static function databaseError(PDOException $exception): void
    {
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
    }

    private static function unexpectedError(Throwable $exception): void
    {
        error_log($exception->getMessage());
        Response::error('INTERNAL_ERROR', 'Terjadi kesalahan pada server.', 500);
    }

    private static function formatNumber(float $value): string
    {
        $rounded = round($value, 2);
        return fmod($rounded, 1.0) === 0.0 ? (string) (int) $rounded : (string) $rounded;
    }
}
