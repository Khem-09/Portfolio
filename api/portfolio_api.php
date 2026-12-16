<?php
ini_set('session.use_strict_mode', '1');
session_set_cookie_params([
    'lifetime' => 0,
    'path' => '/',
    'secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
    'httponly' => true,
    'samesite' => 'Strict'
]);
session_start();
header('Content-Type: application/json');
header('Cache-Control: no-store');

require_once 'config.php';
require_once 'Database.php';
require_once '../class/portfolio.php';

function readJsonInput(): array {
    $input = json_decode(file_get_contents('php://input'));
    if (!is_object($input)) throw new InvalidArgumentException('A valid JSON object is required.');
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
        echo json_encode(['status' => 'success', 'portfolio' => ['content' => $portfolio->getContent(), 'updated_at' => $portfolio->getUpdatedAt()], 'authenticated' => !empty($_SESSION['admin'])]);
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
            session_regenerate_id(true);
            $_SESSION['admin'] = true;
            echo json_encode(['status' => 'success', 'message' => 'Signed in successfully.']);
        } else {
            http_response_code(401);
            echo json_encode(['status' => 'error', 'message' => 'Incorrect password.']);
        }
        exit;
    }

    if ($method === 'DELETE' && $action === 'logout') {
        $_SESSION = [];
        session_destroy();
        echo json_encode(['status' => 'success', 'message' => 'Signed out.']);
        exit;
    }

    if (empty($_SESSION['admin'])) {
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

        $uploadDirectory = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'uploads';
        if (!is_dir($uploadDirectory) && !mkdir($uploadDirectory, 0755, true) && !is_dir($uploadDirectory)) {
            throw new RuntimeException('Unable to create the image upload directory.');
        }
        $fileName = bin2hex(random_bytes(16)) . '.' . $extensions[$mime];
        if (!move_uploaded_file($file['tmp_name'], $uploadDirectory . DIRECTORY_SEPARATOR . $fileName)) {
            throw new RuntimeException('Unable to save the uploaded image.');
        }

        echo json_encode(['status' => 'success', 'path' => 'uploads/' . $fileName]);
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
?>
