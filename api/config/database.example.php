<?php

declare(strict_types=1);

return [
    'host' => getenv('DB_HOST') ?: '192.168.111.105',
    'port' => getenv('DB_PORT') ?: '3306',
    'name' => getenv('DB_NAME') ?: 'spk_aras_kurir',
    'user' => getenv('DB_USER') ?: 'root',
    'pass' => getenv('DB_PASS') === false ? '' : getenv('DB_PASS'),
    'charset' => 'utf8mb4',
];
