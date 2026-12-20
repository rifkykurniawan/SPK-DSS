<?php

declare(strict_types=1);

require_once __DIR__ . '/lib/Response.php';
require_once __DIR__ . '/lib/Database.php';
require_once __DIR__ . '/lib/DataMentahValidator.php';
require_once __DIR__ . '/models/DataMentah.php';
require_once __DIR__ . '/controllers/DataMentahController.php';

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

switch ($method) {
    case 'GET':
        DataMentahController::index();
        break;

    case 'POST':
        DataMentahController::create();
        break;

    default:
        header('Allow: GET, POST');
        Response::error('METHOD_NOT_ALLOWED', 'Method not allowed.', 405);
}
