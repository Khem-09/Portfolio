<?php
ini_set('display_errors', '0');
ini_set('html_errors', '0');

header('Content-Type: application/json');
header('Cache-Control: no-store');

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/Database.php';
require_once __DIR__ . '/../class/portfolio.php';

const ADMIN_COOKIE_NAME = 'portfolio_admin_session';
const ADMIN_SESSION_TTL = 86400; // 24 hours

function isHttpsRequest(): bool {
    if (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') {
        return true;
    }
    return strtolower((string)($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '')) === 'https';
}

function base64UrlEncode(string $data): string {
    return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
}

function base64UrlDecode(string $data): string {
    $padding = strlen($data) % 4;
    if ($padding > 0) {
        $data .= str_repeat('=', 4 - $padding);
    }
    return (string)base64_decode(strtr($data, '-_', '+/'));
}

function setAdminCookie(bool $loggedIn): void {
    if ($loggedIn) {
        $payload = base64UrlEncode(json_encode([
            'admin' => true,
            'exp' => time() + ADMIN_SESSION_TTL
        ]));
        $sig = hash_hmac('sha256', $payload, SESSION_SECRET);
        $value = $payload . '.' . $sig;
        $expires = time() + ADMIN_SESSION_TTL;
    } else {
        $value = '';
        $expires = time() - 3600;
    }

    setcookie(ADMIN_COOKIE_NAME, $value, [
        'expires' => $expires,
        'path' => '/',
        'secure' => isHttpsRequest(),
        'httponly' => true,
        'samesite' => 'Strict'
    ]);
}

function isAdminAuthenticated(): bool {
    if (ADMIN_PASSWORD === '') {
        return false;
    }
    $token = (string)($_COOKIE[ADMIN_COOKIE_NAME] ?? '');
    if ($token === '' || !str_contains($token, '.')) {
        return false;
    }
    [$payload, $sig] = explode('.', $token, 2);
    $expected = hash_hmac('sha256', $payload, SESSION_SECRET);
    if (!hash_equals($expected, $sig)) {
        return false;
    }
    $data = json_decode(base64UrlDecode($payload), true);
    return is_array($data)
        && !empty($data['admin'])
        && isset($data['exp'])
        && (int)$data['exp'] > time();
}

function uploadToSupabaseStorage(string $tmpPath, string $mime, string $extension): string {
    if (SUPABASE_URL === '' || SUPABASE_SERVICE_KEY === '') {
        throw new RuntimeException('Supabase Storage is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_KEY.');
    }

    $fileName = bin2hex(random_bytes(16)) . '.' . $extension;
    $uploadUrl = SUPABASE_URL . '/storage/v1/object/' . rawurlencode(SUPABASE_BUCKET) . '/' . $fileName;

    $fileData = file_get_contents($tmpPath);
    if ($fileData === false) {
        throw new RuntimeException('Unable to read the uploaded image.');
    }

    $ch = curl_init($uploadUrl);
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HTTPHEADER => [
            'Authorization: Bearer ' . SUPABASE_SERVICE_KEY,
            'apikey: ' . SUPABASE_SERVICE_KEY,
            'Content-Type: ' . $mime,
            'x-upsert: true'
        ],
        CURLOPT_POSTFIELDS => $fileData,
        CURLOPT_TIMEOUT => 20
    ]);

    $response = curl_exec($ch);
    $curlError = curl_error($ch);
    $status = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);

    if ($response === false || $status < 200 || $status >= 300) {
        error_log("Supabase Storage upload failed (HTTP {$status}): {$curlError} {$response}");
        throw new RuntimeException('Unable to save the uploaded image to storage.');
    }

    return SUPABASE_URL . '/storage/v1/object/public/' . rawurlencode(SUPABASE_BUCKET) . '/' . $fileName;
}

function readJsonInput(): array {
    $raw = file_get_contents('php://input');
    $input = json_decode(is_string($raw) ? $raw : '');
    if (!is_object($input)) {
        throw new InvalidArgumentException('A valid JSON object is required.');
    }
    return (array)$input;
}

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

try {
    $portfolio = new Portfolio((new Database())->getConnection());
    $method = $_SERVER['REQUEST_METHOD'];
    $action = $_GET['action'] ?? '';
    $section = $_GET['section'] ?? '';

    if ($method === 'GET') {
        echo json_encode([
            'status' => 'success',
            'portfolio' => [
                'content' => $portfolio->getContent(),
                'updated_at' => $portfolio->getUpdatedAt()
            ],
            'authenticated' => isAdminAuthenticated()
        ]);
        exit;
    }

    if ($method === 'POST' && $action === 'login') {
        if (ADMIN_PASSWORD === '') {
            http_response_code(503);
            echo json_encode(['status' => 'error', 'message' => 'Owner sign-in is not configured. Set PORTFOLIO_ADMIN_PASSWORD in the server environment.']);
            exit;
        }
        $input = readJsonInput();
        if (hash_equals(ADMIN_PASSWORD, (string)($input['password'] ?? ''))) {
            setAdminCookie(true);
            echo json_encode(['status' => 'success', 'message' => 'Signed in successfully.']);
        } else {
            http_response_code(401);
            echo json_encode(['status' => 'error', 'message' => 'Incorrect password.']);
        }
        exit;
    }

    if ($method === 'DELETE' && $action === 'logout') {
        setAdminCookie(false);
        echo json_encode(['status' => 'success', 'message' => 'Signed out.']);
        exit;
    }

    if (!isAdminAuthenticated()) {
        http_response_code(401);
        echo json_encode(['status' => 'error', 'message' => 'Administrator sign-in required.']);
        exit;
    }

    if ($method === 'POST' && $action === 'upload') {
        $file = $_FILES['image'] ?? null;
        if (!is_array($file) || ($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
            throw new InvalidArgumentException('Choose an image to upload.');
        }
        if (($file['size'] ?? 0) > 5 * 1024 * 1024) {
            throw new InvalidArgumentException('Images must be 5 MB or smaller.');
        }

        $imageInfo = @getimagesize($file['tmp_name']);
        $mime = (new finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name']);
        $extensions = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/gif' => 'gif', 'image/webp' => 'webp'];
        if (!$imageInfo || !isset($extensions[$mime]) || $imageInfo['mime'] !== $mime) {
            throw new InvalidArgumentException('Upload a valid JPEG, PNG, GIF, or WebP image.');
        }

        $publicUrl = uploadToSupabaseStorage($file['tmp_name'], $mime, $extensions[$mime]);
        echo json_encode(['status' => 'success', 'path' => $publicUrl]);
        exit;
    }

    $input = in_array($method, ['POST', 'PUT'], true) ? readJsonInput() : [];
    $id = (int)($_GET['id'] ?? ($input['id'] ?? 0));

    if ($section === 'profile' || $section === 'footer') {
        if ($method !== 'PUT') throw new InvalidArgumentException('Profile and footer support updates only.');
        $portfolio->saveSingleton($section, $input);
    } elseif ($method === 'POST') {
        if ($section === 'custom_section_items') $input['section_id'] = (int)($_GET['section_id'] ?? 0);
        $newId = $portfolio->createRow($section, $input);
        echo json_encode(['status' => 'success', 'message' => 'Item created successfully.', 'id' => $newId]);
        exit;
    } elseif ($method === 'PUT') {
        if ($id < 1) throw new InvalidArgumentException('A valid item ID is required.');
        $portfolio->updateRow($section, $id, $input);
    } elseif ($method === 'DELETE') {
        if ($id < 1) throw new InvalidArgumentException('A valid item ID is required.');
        $portfolio->deleteRow($section, $id);
    } else {
        throw new InvalidArgumentException('Unsupported request.');
    }

    echo json_encode(['status' => 'success', 'message' => 'Changes saved successfully.']);
} catch (InvalidArgumentException $exception) {
    http_response_code(400);
    echo json_encode(['status' => 'error', 'message' => $exception->getMessage()]);
} catch (Throwable $exception) {
    error_log($exception->__toString());
    http_response_code(500);
    echo json_encode(['status' => 'error', 'message' => 'Unable to process the request.']);
}