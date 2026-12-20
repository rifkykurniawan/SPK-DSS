<?php

declare(strict_types=1);

require_once __DIR__ . '/lib/Response.php';
require_once __DIR__ . '/lib/Database.php';
require_once __DIR__ . '/lib/CriteriaValidator.php';
require_once __DIR__ . '/models/Criteria.php';
require_once __DIR__ . '/controllers/CriteriaController.php';

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method !== 'POST') {
    header('Allow: POST');
    Response::error('METHOD_NOT_ALLOWED', 'Method not allowed. Gunakan POST untuk menambah kriteria.', 405);
}

CriteriaController::create();
