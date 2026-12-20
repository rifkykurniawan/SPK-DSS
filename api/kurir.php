<?php

declare(strict_types=1);

require_once __DIR__ . '/lib/Response.php';
require_once __DIR__ . '/lib/Database.php';
require_once __DIR__ . '/lib/KurirValidator.php';
require_once __DIR__ . '/models/Kurir.php';
require_once __DIR__ . '/controllers/KurirController.php';

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$idParam = $_GET['id'] ?? null;
$id = null;

if ($idParam !== null) {
    if (!is_string($idParam) || !ctype_digit($idParam) || (int) $idParam <= 0) {
        Response::error(
            'INVALID_ID',
            'ID kurir tidak valid.',
            422,
            ['id' => 'ID kurir tidak valid.']
        );
    }
    $id = (int) $idParam;
}

switch ($method) {
    case 'GET':
        if ($id === null) {
            KurirController::index();
        } else {
            KurirController::show($id);
        }
        break;

    case 'POST':
        KurirController::create();
        break;

    case 'PUT':
        if ($id === null) {
            Response::error(
                'MISSING_ID',
                'ID kurir wajib diisi untuk memperbarui data.',
                422,
                ['id' => 'ID kurir wajib diisi.']
            );
        }
        KurirController::update($id);
        break;

    case 'DELETE':
        if ($id === null) {
            Response::error(
                'MISSING_ID',
                'ID kurir wajib diisi untuk menghapus data.',
                422,
                ['id' => 'ID kurir wajib diisi.']
            );
        }
        KurirController::delete($id);
        break;

    default:
        header('Allow: GET, POST, PUT, DELETE');
        Response::error('METHOD_NOT_ALLOWED', 'Method not allowed.', 405);
}
