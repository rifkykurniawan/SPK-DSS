<?php

declare(strict_types=1);

require_once __DIR__ . '/lib/Response.php';
require_once __DIR__ . '/lib/Database.php';
require_once __DIR__ . '/lib/CriteriaValidator.php';
require_once __DIR__ . '/models/Criteria.php';
require_once __DIR__ . '/controllers/CriteriaController.php';

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$idParam = $_GET['id'] ?? null;
$id = null;

if ($idParam !== null) {
    if (!is_string($idParam) || !ctype_digit($idParam) || (int) $idParam <= 0) {
        Response::error(
            'INVALID_ID',
            'ID kriteria tidak valid.',
            422,
            ['id' => 'ID kriteria tidak valid.']
        );
    }
    $id = (int) $idParam;
}

switch ($method) {
    case 'GET':
        if ($id === null) {
            CriteriaController::index();
        } else {
            CriteriaController::show($id);
        }
        break;

    case 'POST':
        CriteriaController::create();
        break;

    case 'PUT':
        if ($id === null) {
            Response::error(
                'MISSING_ID',
                'ID kriteria wajib diisi untuk memperbarui data.',
                422,
                ['id' => 'ID kriteria wajib diisi.']
            );
        }
        CriteriaController::update($id);
        break;

    case 'DELETE':
        if ($id === null) {
            Response::error(
                'MISSING_ID',
                'ID kriteria wajib diisi untuk menghapus data.',
                422,
                ['id' => 'ID kriteria wajib diisi.']
            );
        }
        CriteriaController::delete($id);
        break;

    default:
        header('Allow: GET, POST, PUT, DELETE');
        Response::error('METHOD_NOT_ALLOWED', 'Method not allowed.', 405);
}
