<?php

declare(strict_types=1);

final class KurirController
{
    public static function index(): void
    {
        try {
            $kurir = (new Kurir(Database::connection()))->findAll();

            Response::json([
                'data' => $kurir,
                'meta' => [
                    'count' => count($kurir),
                ],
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
            $kurir = (new Kurir(Database::connection()))->findById($id);

            if ($kurir === null) {
                Response::error('NOT_FOUND', 'Data kurir tidak ditemukan.', 404);
            }

            Response::json(['data' => $kurir]);
        } catch (PDOException $exception) {
            self::databaseError($exception);
        } catch (Throwable $exception) {
            self::unexpectedError($exception);
        }
    }

    public static function create(): void
    {
        $input = self::readJsonBody();
        $validation = KurirValidator::validate($input);

        if (!$validation['valid']) {
            Response::error(
                'VALIDATION_ERROR',
                'Data kurir tidak valid.',
                422,
                $validation['errors']
            );
        }

        $data = $validation['data'];
        $pdo = Database::connection();

        try {
            $pdo->beginTransaction();
            $kurir = new Kurir($pdo);

            if ($kurir->kodeExists($data['kode'])) {
                $pdo->rollBack();
                Response::error(
                    'DUPLICATE_KODE',
                    'Kode kurir sudah digunakan.',
                    409,
                    ['kode' => 'Kode kurir sudah digunakan.']
                );
            }

            $created = $kurir->create($data);
            $pdo->commit();

            $all = $kurir->findAll();

            Response::json([
                'message' => 'Data kurir berhasil ditambahkan.',
                'data' => $created,
                'meta' => ['count' => count($all)],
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
        $validation = KurirValidator::validate($input);

        if (!$validation['valid']) {
            Response::error(
                'VALIDATION_ERROR',
                'Data kurir tidak valid.',
                422,
                $validation['errors']
            );
        }

        $data = $validation['data'];
        $pdo = Database::connection();

        try {
            $pdo->beginTransaction();
            $kurir = new Kurir($pdo);

            if ($kurir->findById($id) === null) {
                $pdo->rollBack();
                Response::error('NOT_FOUND', 'Data kurir tidak ditemukan.', 404);
            }

            if ($kurir->kodeExists($data['kode'], $id)) {
                $pdo->rollBack();
                Response::error(
                    'DUPLICATE_KODE',
                    'Kode kurir sudah digunakan.',
                    409,
                    ['kode' => 'Kode kurir sudah digunakan.']
                );
            }

            $updated = $kurir->update($id, $data);
            $pdo->commit();

            $all = $kurir->findAll();

            Response::json([
                'message' => 'Data kurir berhasil diperbarui.',
                'data' => $updated,
                'meta' => ['count' => count($all)],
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
            $kurir = new Kurir($pdo);

            if ($kurir->findById($id) === null) {
                $pdo->rollBack();
                Response::error('NOT_FOUND', 'Data kurir tidak ditemukan.', 404);
            }

            $kurir->delete($id);
            $pdo->commit();

            $all = $kurir->findAll();

            Response::json([
                'message' => 'Data kurir berhasil dihapus.',
                'meta' => ['count' => count($all)],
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

    private static function databaseError(PDOException $exception): void
    {
        if ($exception->getCode() === '23000') {
            Response::error(
                'DUPLICATE_KODE',
                'Kode kurir sudah digunakan.',
                409,
                ['kode' => 'Kode kurir sudah digunakan.']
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
}
