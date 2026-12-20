<?php

declare(strict_types=1);

final class Kurir
{
    private PDO $pdo;

    public function __construct(PDO $pdo)
    {
        $this->pdo = $pdo;
    }

    public function findAll(): array
    {
        $statement = $this->pdo->query(
            "SELECT id, kode, nama, created_at, updated_at
             FROM kurir
             ORDER BY CASE
                 WHEN kode REGEXP '^[A-Z][0-9]+$' THEN CAST(SUBSTRING(kode, 2) AS UNSIGNED)
                 ELSE 999999
             END, kode"
        );

        return array_map([$this, 'formatRow'], $statement->fetchAll());
    }

    public function kodeExists(string $kode, ?int $excludeId = null): bool
    {
        if ($excludeId === null) {
            $statement = $this->pdo->prepare('SELECT id FROM kurir WHERE kode = :kode LIMIT 1');
            $statement->execute([':kode' => $kode]);
            return $statement->fetch() !== false;
        }

        $statement = $this->pdo->prepare(
            'SELECT id FROM kurir WHERE kode = :kode AND id <> :id LIMIT 1'
        );
        $statement->execute([
            ':kode' => $kode,
            ':id' => $excludeId,
        ]);

        return $statement->fetch() !== false;
    }

    public function create(array $data): array
    {
        $statement = $this->pdo->prepare(
            'INSERT INTO kurir (kode, nama)
             VALUES (:kode, :nama)'
        );

        $statement->execute([
            ':kode' => $data['kode'],
            ':nama' => $data['nama'],
        ]);

        $created = $this->findById((int) $this->pdo->lastInsertId());

        if ($created === null) {
            throw new RuntimeException('Data kurir yang dibuat tidak dapat ditemukan.');
        }

        return $created;
    }

    public function update(int $id, array $data): ?array
    {
        $statement = $this->pdo->prepare(
            'UPDATE kurir
             SET kode = :kode, nama = :nama
             WHERE id = :id'
        );

        $statement->execute([
            ':kode' => $data['kode'],
            ':nama' => $data['nama'],
            ':id' => $id,
        ]);

        return $this->findById($id);
    }

    public function delete(int $id): bool
    {
        $statement = $this->pdo->prepare('DELETE FROM kurir WHERE id = :id');
        $statement->execute([':id' => $id]);

        return $statement->rowCount() > 0;
    }

    public function findById(int $id): ?array
    {
        $statement = $this->pdo->prepare(
            'SELECT id, kode, nama, created_at, updated_at
             FROM kurir
             WHERE id = :id
             LIMIT 1'
        );
        $statement->execute([':id' => $id]);
        $row = $statement->fetch();

        if ($row === false) {
            return null;
        }

        return $this->formatRow($row);
    }

    private function formatRow(array $row): array
    {
        return [
            'id' => (int) $row['id'],
            'kode' => $row['kode'],
            'nama' => $row['nama'],
            'created_at' => $row['created_at'],
            'updated_at' => $row['updated_at'],
        ];
    }
}
