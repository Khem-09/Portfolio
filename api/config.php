<?php
if (basename(__FILE__) === basename($_SERVER['SCRIPT_FILENAME'] ?? '')) {
    http_response_code(403);
    exit;
}

define('ADMIN_PASSWORD', (string)(getenv('PORTFOLIO_ADMIN_PASSWORD') ?: ''));
define(
    'SESSION_SECRET',
    (string)(getenv('SESSION_SECRET') ?: hash('sha256', ADMIN_PASSWORD . ':portfolio-session-key'))
);

define('DB_HOST', (string)(getenv('DB_HOST') ?: 'localhost'));
define('DB_PORT', (string)(getenv('DB_PORT') ?: '6543'));
define('DB_NAME', (string)(getenv('DB_NAME') ?: 'postgres'));
define('DB_USER', (string)(getenv('DB_USER') ?: ''));
define('DB_PASS', (string)(getenv('DB_PASS') ?: ''));

define('SUPABASE_URL', rtrim((string)(getenv('SUPABASE_URL') ?: ''), '/'));
define('SUPABASE_SERVICE_KEY', (string)(getenv('SUPABASE_SERVICE_KEY') ?: ''));
define('SUPABASE_BUCKET', (string)(getenv('SUPABASE_BUCKET') ?: 'portfolio-media'));