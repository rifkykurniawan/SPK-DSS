<?php

declare(strict_types=1);

final class Criteria
{
    private PDO $pdo;

    public function __construct(PDO $pdo)
    {
        $this->pdo = $pdo;
    }

    public function findAll(): array
    {
        $statement = $this->pdo->query(
            "SELECT id, kode, nama, jenis, bobot, created_at, updated_at
             FROM criteria
             ORDER BY CASE
                 WHEN kode REGEXP '^C[0-9]+$' THEN CAST(SUBSTRING(kode, 2) AS UNSIGNED)
                 ELSE 999999
             END, kode"
        );

        return array_map([$this, 'formatRow'], $statement->fetchAll());
    }

    public function kodeExists(string $kode, ?int $excludeId = null): bool
    {
        if ($excludeId === null) {
            $statement = $this->pdo->prepare('SELECT id FROM criteria WHERE kode = :kode LIMIT 1');
            $statement->execute([':kode' => $kode]);
            return $statement->fetch() !== false;
        }

        $statement = $this->pdo->prepare(
            'SELECT id FROM criteria WHERE kode = :kode AND id <> :id LIMIT 1'
        );
        $statement->execute([
            ':kode' => $kode,
            ':id' => $excludeId,
        ]);

        return $statement->fetch() !== false;
    }

    public function totalBobotForUpdate(?int $excludeId = null): float
    {
        if ($excludeId === null) {
            $statement = $this->pdo->query('SELECT id, bobot FROM criteria FOR UPDATE');
        } else {
            $statement = $this->pdo->prepare(
                'SELECT id, bobot FROM criteria WHERE id <> :id FOR UPDATE'
            );
            $statement->execute([':id' => $excludeId]);
        }

        $total = 0.0;

        foreach ($statement->fetchAll() as $row) {
            $total += (float) $row['bobot'];
        }

        return round($total, 2);
    }

    public function create(array $data): array
    {
        $statement = $this->pdo->prepare(
            'INSERT INTO criteria (kode, nama, jenis, bobot)
             VALUES (:kode, :nama, :jenis, :bobot)'
        );

        $statement->execute([
            ':kode' => $data['kode'],
            ':nama' => $data['nama'],
            ':jenis' => $data['jenis'],
            ':bobot' => $data['bobot'],
        ]);

        $created = $this->findById((int) $this->pdo->lastInsertId());

        if ($created === null) {
            throw new RuntimeException('Data kriteria yang dibuat tidak dapat ditemukan.');
        }

        return $created;
    }

    public function update(int $id, array $data): ?array
    {
        $statement = $this->pdo->prepare(
            'UPDATE criteria
             SET kode = :kode, nama = :nama, jenis = :jenis, bobot = :bobot
             WHERE id = :id'
        );

        $statement->execute([
            ':kode' => $data['kode'],
            ':nama' => $data['nama'],
            ':jenis' => $data['jenis'],
            ':bobot' => $data['bobot'],
            ':id' => $id,
        ]);

        return $this->findById($id);
    }

    public function delete(int $id): bool
    {
        $statement = $this->pdo->prepare('DELETE FROM criteria WHERE id = :id');
        $statement->execute([':id' => $id]);

        return $statement->rowCount() > 0;
    }

    public function findById(int $id): ?array
    {
        $statement = $this->pdo->prepare(
            'SELECT id, kode, nama, jenis, bobot, created_at, updated_at
             FROM criteria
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
            'jenis' => $row['jenis'],
            'bobot' => (float) $row['bobot'],
            'created_at' => $row['created_at'],
            'updated_at' => $row['updated_at'],
        ];
    }
}
