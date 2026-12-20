<?php

declare(strict_types=1);

final class DataMentahController
{
    public static function index(): void
    {
        try {
            $model = new DataMentah(Database::connection());
            $data = $model->findAll();

            Response::json([
                'data' => $data,
                'meta' => ['count' => count($data)],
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
            $data = (new DataMentah(Database::connection()))->findById($id);

            if ($data === null) {
                Response::error('NOT_FOUND', 'Data mentah tidak ditemukan.', 404);
            }

            Response::json(['data' => $data]);
        } catch (PDOException $exception) {
            self::databaseError($exception);
        } catch (Throwable $exception) {
            self::unexpectedError($exception);
        }
    }

    public static function create(): void
    {
        $input = self::readJsonBody();
        $validation = DataMentahValidator::validate($input);

        if (!$validation['valid']) {
            Response::error(
                'VALIDATION_ERROR',
                'Data mentah tidak valid.',
                422,
                $validation['errors']
            );
        }

        $data = $validation['data'];
        $pdo = Database::connection();

        try {
            $pdo->beginTransaction();
            $model = new DataMentah($pdo);

            if (!$model->kurirExists($data['kurir_id'])) {
                $pdo->rollBack();
                Response::error(
                    'KURIR_NOT_FOUND',
                    'Kurir yang dipilih tidak ditemukan.',
                    422,
                    ['kurir_id' => 'Kurir yang dipilih tidak ditemukan.']
                );
            }

            $created = $model->create($data);
            $pdo->commit();

            Response::json([
                'message' => 'Data mentah berhasil disimpan.',
                'data' => $created,
                'meta' => ['count' => $model->count()],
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
        $validation = DataMentahValidator::validate($input);

        if (!$validation['valid']) {
            Response::error(
                'VALIDATION_ERROR',
                'Data mentah tidak valid.',
                422,
                $validation['errors']
            );
        }

        $data = $validation['data'];
        $pdo = Database::connection();

        try {
            $pdo->beginTransaction();
            $model = new DataMentah($pdo);

            if ($model->findById($id) === null) {
                $pdo->rollBack();
                Response::error('NOT_FOUND', 'Data mentah tidak ditemukan.', 404);
            }

            if (!$model->kurirExists($data['kurir_id'])) {
                $pdo->rollBack();
                Response::error(
                    'KURIR_NOT_FOUND',
                    'Kurir yang dipilih tidak ditemukan.',
                    422,
                    ['kurir_id' => 'Kurir yang dipilih tidak ditemukan.']
                );
            }

            $updated = $model->update($id, $data);
            $pdo->commit();

            Response::json([
                'message' => 'Data mentah berhasil diperbarui.',
                'data' => $updated,
                'meta' => ['count' => $model->count()],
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
            $model = new DataMentah($pdo);

            if ($model->findById($id) === null) {
                $pdo->rollBack();
                Response::error('NOT_FOUND', 'Data mentah tidak ditemukan.', 404);
            }

            $model->delete($id);
            $pdo->commit();

            Response::json([
                'message' => 'Data mentah berhasil dihapus.',
                'meta' => ['count' => $model->count()],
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
                'KURIR_NOT_FOUND',
                'Kurir yang dipilih tidak valid.',
                422,
                ['kurir_id' => 'Kurir yang dipilih tidak valid.']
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
