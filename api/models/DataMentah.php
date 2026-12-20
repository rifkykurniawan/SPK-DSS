<?php

declare(strict_types=1);

final class DataMentah
{
    private PDO $pdo;

    public function __construct(PDO $pdo)
    {
        $this->pdo = $pdo;
    }

    public function findAll(): array
    {
        $statement = $this->pdo->query(
            'SELECT dm.id, dm.kurir_id, k.kode AS kode_kurir, k.nama AS nama_kurir,
                    dm.c1, dm.c2, dm.c3, dm.c4, dm.c5, dm.c6, dm.c7,
                    dm.created_at, dm.updated_at
             FROM data_mentah dm
             INNER JOIN kurir k ON k.id = dm.kurir_id
             ORDER BY dm.id DESC'
        );

        return array_map([$this, 'formatRow'], $statement->fetchAll());
    }

    public function findById(int $id): ?array
    {
        $statement = $this->pdo->prepare(
            'SELECT dm.id, dm.kurir_id, k.kode AS kode_kurir, k.nama AS nama_kurir,
                    dm.c1, dm.c2, dm.c3, dm.c4, dm.c5, dm.c6, dm.c7,
                    dm.created_at, dm.updated_at
             FROM data_mentah dm
             INNER JOIN kurir k ON k.id = dm.kurir_id
             WHERE dm.id = :id
             LIMIT 1'
        );
        $statement->execute([':id' => $id]);
        $row = $statement->fetch();

        if ($row === false) {
            return null;
        }

        return $this->formatRow($row);
    }

    public function kurirExists(int $kurirId): bool
    {
        $statement = $this->pdo->prepare('SELECT id FROM kurir WHERE id = :id LIMIT 1');
        $statement->execute([':id' => $kurirId]);

        return $statement->fetch() !== false;
    }

    public function create(array $data): array
    {
        $statement = $this->pdo->prepare(
            'INSERT INTO data_mentah (kurir_id, c1, c2, c3, c4, c5, c6, c7)
             VALUES (:kurir_id, :c1, :c2, :c3, :c4, :c5, :c6, :c7)'
        );

        $statement->execute([
            ':kurir_id' => $data['kurir_id'],
            ':c1' => $data['c1'],
            ':c2' => $data['c2'],
            ':c3' => $data['c3'],
            ':c4' => $data['c4'],
            ':c5' => $data['c5'],
            ':c6' => $data['c6'],
            ':c7' => $data['c7'],
        ]);

        $created = $this->findById((int) $this->pdo->lastInsertId());

        if ($created === null) {
            throw new RuntimeException('Data mentah yang dibuat tidak dapat ditemukan.');
        }

        return $created;
    }

    public function update(int $id, array $data): ?array
    {
        $statement = $this->pdo->prepare(
            'UPDATE data_mentah
             SET kurir_id = :kurir_id,
                 c1 = :c1, c2 = :c2, c3 = :c3, c4 = :c4, c5 = :c5, c6 = :c6, c7 = :c7
             WHERE id = :id'
        );

        $statement->execute([
            ':kurir_id' => $data['kurir_id'],
            ':c1' => $data['c1'],
            ':c2' => $data['c2'],
            ':c3' => $data['c3'],
            ':c4' => $data['c4'],
            ':c5' => $data['c5'],
            ':c6' => $data['c6'],
            ':c7' => $data['c7'],
            ':id' => $id,
        ]);

        return $this->findById($id);
    }

    public function delete(int $id): bool
    {
        $statement = $this->pdo->prepare('DELETE FROM data_mentah WHERE id = :id');
        $statement->execute([':id' => $id]);

        return $statement->rowCount() > 0;
    }

    public function count(): int
    {
        $statement = $this->pdo->query('SELECT COUNT(*) AS total FROM data_mentah');
        $row = $statement->fetch();

        return (int) ($row['total'] ?? 0);
    }

    private function formatRow(array $row): array
    {
        return [
            'id' => (int) $row['id'],
            'kurir_id' => (int) $row['kurir_id'],
            'kode_kurir' => $row['kode_kurir'],
            'nama_kurir' => $row['nama_kurir'],
            'c1' => (float) $row['c1'],
            'c2' => (float) $row['c2'],
            'c3' => (float) $row['c3'],
            'c4' => (float) $row['c4'],
            'c5' => (float) $row['c5'],
            'c6' => (float) $row['c6'],
            'c7' => (float) $row['c7'],
            'created_at' => $row['created_at'],
            'updated_at' => $row['updated_at'],
        ];
    }
}
