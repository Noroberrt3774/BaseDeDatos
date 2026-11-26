<?php
declare(strict_types=1);

require __DIR__ . '/config.php';

function request_to_api(array $row): array
{
    $toIso = static function ($value): ?string {
        if ($value === null || $value === '') {
            return null;
        }
        $ts = strtotime((string) $value);
        return $ts === false ? null : date('c', $ts);
    };

    return [
        'id'                  => (int) $row['id'],
        'folio'               => $row['folio'],
        'userId'              => (int) $row['usuario_id'],
        'userName'            => $row['solicitante'],
        'campus'              => $row['campus'],
        'municipality'        => $row['municipio'],
        'lugar'               => $row['lugar'],
        'fecha'               => $row['fecha'],
        'categoriaEquipo'     => $row['categoria'],
        'tipoEquipo'          => $row['tipo_equipo'],
        'marca'               => $row['marca'],
        'modelo'              => $row['modelo'],
        'numeroSerie'         => $row['numero_serie'],
        'numeroInventario'    => $row['numero_inventario'],
        'descripcionProblema' => $row['descripcion_problema'],
        'firmaDataURL'        => $row['firma_solicitante'],
        'status'              => $row['status'],
        'diagnostico'         => $row['diagnostico'],
        'firmaAdminDataURL'   => $row['firma_admin'],
        'fechaAceptacion'     => $toIso($row['fecha_aceptacion']),
        'createdAt'           => $toIso($row['created_at']),
        'updatedAt'           => $toIso($row['updated_at']),
    ];
}

function fetch_request(int $id): array
{
    $stmt = db()->prepare('SELECT * FROM solicitudes WHERE id = ? LIMIT 1');
    $stmt->execute([$id]);
    $row = $stmt->fetch();
    if (!$row) {
        fail('Solicitud no encontrada.', 404);
    }
    return $row;
}

function valid_status(string $status): bool
{
    return in_array($status, ['Pendiente', 'En revisión', 'Diagnóstico listo', 'Aceptada'], true);
}

$user = require_login();
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    if (isset($_GET['id'])) {
        $id = (int) $_GET['id'];
        $row = fetch_request($id);

        if ($user['role'] !== 'admin') {
            if ((int) $row['usuario_id'] !== $user['id']) {
                fail('No tienes acceso a esta solicitud.', 403);
            }
            if (isset($_GET['print']) && $row['status'] !== 'Aceptada') {
                fail('La solicitud aún no está aceptada. No es posible imprimirla.', 403);
            }
        }
        respond(request_to_api($row));
    }

    $where = [];
    $params = [];

    if ($user['role'] !== 'admin') {
        $where[] = 'usuario_id = ?';
        $params[] = $user['id'];
    } else {
        if (!empty($_GET['municipio'])) {
            $where[] = 'municipio = ?';
            $params[] = (string) $_GET['municipio'];
        }
        if (!empty($_GET['campus'])) {
            $where[] = 'campus = ?';
            $params[] = (string) $_GET['campus'];
        }
        if (!empty($_GET['status'])) {
            $where[] = 'status = ?';
            $params[] = (string) $_GET['status'];
        }
        if (!empty($_GET['from'])) {
            $where[] = 'created_at >= ?';
            $params[] = (string) $_GET['from'] . ' 00:00:00';
        }
        if (!empty($_GET['to'])) {
            $where[] = 'created_at <= ?';
            $params[] = (string) $_GET['to'] . ' 23:59:59';
        }
    }

    $sql = 'SELECT * FROM solicitudes';
    if ($where) {
        $sql .= ' WHERE ' . implode(' AND ', $where);
    }
    $sql .= ' ORDER BY created_at DESC, id DESC';

    $stmt = db()->prepare($sql);
    $stmt->execute($params);
    $rows = $stmt->fetchAll();
    respond(array_map('request_to_api', $rows));
}

if ($method !== 'POST') {
    fail('Método no permitido.', 405);
}

$body = request_body();
$action = (string) ($body['action'] ?? '');

if ($action === 'create') {
    $solicitante = trim((string) ($body['solicitante'] ?? ''));
    $municipio = trim((string) ($body['municipio'] ?? ''));
    $campus = trim((string) ($body['campus'] ?? ''));
    $lugar = trim((string) ($body['lugar'] ?? ''));
    $fecha = trim((string) ($body['fecha'] ?? ''));
    $categoria = trim((string) ($body['categoria'] ?? ''));
    $tipoEquipo = trim((string) ($body['tipoEquipo'] ?? ''));
    $marca = trim((string) ($body['marca'] ?? ''));
    $modelo = trim((string) ($body['modelo'] ?? ''));
    $numeroSerie = trim((string) ($body['numeroSerie'] ?? ''));
    $numeroInventario = trim((string) ($body['numeroInventario'] ?? ''));
    $descripcion = trim((string) ($body['descripcionProblema'] ?? ''));
    $firma = (string) ($body['firmaSolicitante'] ?? '');

    if ($solicitante === '') {
        fail('El nombre del solicitante es obligatorio.');
    }
    if ($municipio === '' || $campus === '' || $lugar === '') {
        fail('Completa el municipio, el centro de trabajo y el lugar de entrega.');
    }
    if ($fecha === '' || !DateTime::createFromFormat('Y-m-d', $fecha)) {
        fail('Selecciona una fecha válida.');
    }
    if ($categoria === '' || $tipoEquipo === '') {
        fail('Selecciona la categoría y el tipo de equipo.');
    }
    if ($marca === '' || $modelo === '') {
        fail('La marca y el modelo del equipo son obligatorios.');
    }
    if ($descripcion === '') {
        fail('Describe el problema o síntomas del equipo.');
    }
    if (strpos($firma, 'data:image/') !== 0) {
        fail('Por favor firma la solicitud en el recuadro de firma.');
    }

    $pdo = db();
    $folio = '';
    $newId = 0;

    for ($attempt = 0; $attempt < 3; $attempt++) {
        try {
            $pdo->beginTransaction();
            $next = (int) $pdo->query('SELECT COALESCE(MAX(id), 0) + 1 FROM solicitudes')->fetchColumn();
            $folio = 'CGTI-' . date('Y') . '-' . str_pad((string) $next, 4, '0', STR_PAD_LEFT);

            $stmt = $pdo->prepare(
                'INSERT INTO solicitudes
                (folio, usuario_id, solicitante, municipio, campus, lugar, fecha, categoria, tipo_equipo, marca, modelo, numero_serie, numero_inventario, descripcion_problema, firma_solicitante, status)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
            );
            $stmt->execute([
                $folio, $user['id'], $solicitante, $municipio, $campus, $lugar, $fecha,
                $categoria, $tipoEquipo, $marca, $modelo, $numeroSerie, $numeroInventario,
                $descripcion, $firma, 'Pendiente',
            ]);
            $newId = (int) $pdo->lastInsertId();
            $pdo->commit();
            break;
        } catch (PDOException $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            if ($e->getCode() === '23000' && $attempt < 2) {
                continue;
            }
            throw $e;
        }
    }

    respond(request_to_api(fetch_request($newId)), 201);
}

if ($action === 'draft') {
    require_admin();
    $id = (int) ($body['id'] ?? 0);
    $status = (string) ($body['status'] ?? '');
    $diagnostico = trim((string) ($body['diagnostico'] ?? ''));
    $firma = (string) ($body['firmaAdmin'] ?? '');

    if ($id <= 0) {
        fail('Solicitud no válida.');
    }
    if (!valid_status($status)) {
        fail('Estado de solicitud no válido.');
    }

    $row = fetch_request($id);
    $firmaFinal = $firma !== '' ? $firma : ($row['firma_admin'] ?? '');
    $fechaAceptacion = null;

    if ($status === 'Aceptada') {
        if ($diagnostico === '') {
            fail('Escribe el diagnóstico antes de aceptar.');
        }
        if ($firmaFinal === '') {
            fail('Debes firmar antes de aceptar la solicitud.');
        }
        $fechaAceptacion = $row['fecha_aceptacion'] ?: date('Y-m-d H:i:s');
    }

    $stmt = db()->prepare('UPDATE solicitudes SET status = ?, diagnostico = ?, firma_admin = ?, fecha_aceptacion = ? WHERE id = ?');
    $stmt->execute([$status, $diagnostico, $firmaFinal ?: null, $fechaAceptacion, $id]);

    respond(request_to_api(fetch_request($id)));
}

if ($action === 'accept') {
    require_admin();
    $id = (int) ($body['id'] ?? 0);
    $diagnostico = trim((string) ($body['diagnostico'] ?? ''));
    $firma = (string) ($body['firmaAdmin'] ?? '');

    if ($id <= 0) {
        fail('Solicitud no válida.');
    }
    if ($diagnostico === '') {
        fail('Escribe el diagnóstico antes de aceptar.');
    }
    if (strpos($firma, 'data:image/') !== 0) {
        fail('Debes firmar antes de aceptar la solicitud.');
    }

    fetch_request($id);
    $stmt = db()->prepare('UPDATE solicitudes SET status = ?, diagnostico = ?, firma_admin = ?, fecha_aceptacion = NOW() WHERE id = ?');
    $stmt->execute(['Aceptada', $diagnostico, $firma, $id]);

    respond(request_to_api(fetch_request($id)));
}

fail('Acción no válida.', 404);
