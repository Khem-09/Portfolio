<?php
class Database {
    private string $host = 'localhost';
    private string $dbName = 'portfolio_db';
    private string $username = 'root';
    private string $password = '';
    public ?PDO $conn = null;

    public function getConnection(): PDO {
        try {
            $this->conn = new PDO(
                "mysql:host={$this->host};dbname={$this->dbName};charset=utf8mb4",
                $this->username,
                $this->password,
                [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]
            );
        } catch (PDOException $exception) {
            http_response_code(500);
            header('Content-Type: application/json');
            echo json_encode(['status' => 'error', 'message' => 'Database connection failed. Import database.sql first.']);
            exit;
        }

        return $this->conn;
    }
}
?>