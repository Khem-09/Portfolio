<?php
// Apache example: SetEnv PORTFOLIO_ADMIN_PASSWORD "a-long-unique-password"
// Restart Apache after setting the environment variable.
$adminPassword = getenv('PORTFOLIO_ADMIN_PASSWORD');
define('ADMIN_PASSWORD', is_string($adminPassword) ? $adminPassword : '');
?>
