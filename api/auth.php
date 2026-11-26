<?php
declare(strict_types=1);

require __DIR__ . '/config.php';

$action = $_GET['action'] ?? '';
$method = $_SERVER['REQUEST_METHOD'];

if ($action === 'me') {
    respond(['user' => current_user()]);
}

if ($action === 'logout') {
    if ($method !== 'POST') {
        fail('Método no permitido.', 405);
    }
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $params = session_get_cookie_params();
        setcookie(session_name(), '', time() - 42000, $params['path'], $params['domain'], $params['secure'], $params['httponly']);
    }
    session_destroy();
    respond(['ok' => true]);
}

if ($action === 'login') {
    if ($method !== 'POST') {
        fail('Método no permitido.', 405);
    }
    $body = request_body();
    $email = trim((string) ($body['email'] ?? ''));
    $password = (string) ($body['password'] ?? '');
    $role = (string) ($body['role'] ?? 'user');

    if ($email === '' || $password === '') {
        fail('Por favor ingresa tu correo y contraseña.');
    }

    $stmt = db()->prepare('SELECT * FROM usuarios WHERE email = ? LIMIT 1');
    $stmt->execute([$email]);
    $row = $stmt->fetch();

    if (!$row || !password_verify($password, $row['password_hash'])) {
        fail('Correo o contraseña incorrectos. Verifica tus datos.', 401);
    }
    if ($role === 'admin' && $row['rol'] !== 'admin') {
        fail('Esta cuenta no tiene permisos de administrador.', 403);
    }
    if ($role !== 'admin' && $row['rol'] === 'admin') {
        fail('Por favor selecciona "Administrador" para iniciar sesión con esta cuenta.', 403);
    }

    session_regenerate_id(true);
    $_SESSION['user_id'] = (int) $row['id'];
    respond(['user' => user_to_api($row)]);
}

if ($action === 'register') {
    if ($method !== 'POST') {
        fail('Método no permitido.', 405);
    }
    $body = request_body();
    $name = trim((string) ($body['name'] ?? ''));
    $email = trim((string) ($body['email'] ?? ''));
    $password = (string) ($body['password'] ?? '');
    $municipality = trim((string) ($body['municipality'] ?? ''));
    $campus = trim((string) ($body['campus'] ?? ''));

    if ($name === '') {
        fail('El nombre es obligatorio.');
    }
    if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        fail('Ingresa un correo electrónico válido.');
    }
    if (strlen($password) < 6) {
        fail('La contraseña debe tener al menos 6 caracteres.');
    }
    if ($municipality === '') {
        fail('Selecciona tu municipio.');
    }
    if ($campus === '') {
        fail('Selecciona tu plantel o dependencia.');
    }

    $pdo = db();
    $stmt = $pdo->prepare('SELECT id FROM usuarios WHERE email = ? LIMIT 1');
    $stmt->execute([$email]);
    if ($stmt->fetch()) {
        fail('Ya existe una cuenta con ese correo electrónico.', 409);
    }

    $hash = password_hash($password, PASSWORD_DEFAULT);
    $stmt = $pdo->prepare('INSERT INTO usuarios (nombre, email, password_hash, rol, municipio, campus) VALUES (?, ?, ?, ?, ?, ?)');
    $stmt->execute([$name, $email, $hash, 'user', $municipality, $campus]);

    $id = (int) $pdo->lastInsertId();
    session_regenerate_id(true);
    $_SESSION['user_id'] = $id;

    respond([
        'user' => [
            'id'           => $id,
            'name'         => $name,
            'email'        => $email,
            'role'         => 'user',
            'municipality' => $municipality,
            'campus'       => $campus,
        ],
    ], 201);
}

fail('Acción no válida.', 404);
