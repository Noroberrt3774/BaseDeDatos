CREATE DATABASE IF NOT EXISTS diagnostico_cgti
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE diagnostico_cgti;

DROP TABLE IF EXISTS solicitudes;
DROP TABLE IF EXISTS usuarios;

CREATE TABLE usuarios (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombre VARCHAR(150) NOT NULL,
  email VARCHAR(190) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  rol ENUM('user','admin') NOT NULL DEFAULT 'user',
  municipio VARCHAR(100) DEFAULT NULL,
  campus VARCHAR(150) DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_usuarios_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE solicitudes (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  folio VARCHAR(20) NOT NULL,
  usuario_id INT UNSIGNED NOT NULL,
  solicitante VARCHAR(150) NOT NULL,
  municipio VARCHAR(100) NOT NULL,
  campus VARCHAR(150) NOT NULL,
  lugar VARCHAR(150) NOT NULL,
  fecha DATE NOT NULL,
  categoria VARCHAR(80) NOT NULL,
  tipo_equipo VARCHAR(100) NOT NULL,
  marca VARCHAR(100) NOT NULL,
  modelo VARCHAR(100) NOT NULL,
  numero_serie VARCHAR(100) DEFAULT NULL,
  numero_inventario VARCHAR(100) DEFAULT NULL,
  descripcion_problema TEXT NOT NULL,
  firma_solicitante LONGTEXT DEFAULT NULL,
  status ENUM('Pendiente','En revisión','Diagnóstico listo','Aceptada') NOT NULL DEFAULT 'Pendiente',
  diagnostico TEXT DEFAULT NULL,
  firma_admin LONGTEXT DEFAULT NULL,
  fecha_aceptacion DATETIME DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_solicitudes_folio (folio),
  KEY idx_solicitudes_usuario (usuario_id),
  KEY idx_solicitudes_status (status),
  KEY idx_solicitudes_created (created_at),
  CONSTRAINT fk_solicitudes_usuario FOREIGN KEY (usuario_id)
    REFERENCES usuarios (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Contraseñas: admin123 para el administrador y 123456 para los usuarios de ejemplo.
INSERT INTO usuarios (nombre, email, password_hash, rol, municipio, campus) VALUES
('Administrador CGTI', 'admin@ucol.mx', '$2y$10$e/BojiNBgguMBPjkOkLkZe075x5kQQqoooJ1Kn67vBv.Fw58P8MY.', 'admin', 'Colima', 'CGTI – Coordinación General de TI'),
('Dr. Arturo Morales Vázquez', 'arturo@ucol.mx', '$2y$10$nbYnGbMeyg55EsBt2TKa5ezfupOfByFROLnUdxBLcvNDKa0xRQVKq', 'user', 'Colima', 'Facultad de Ingeniería Civil'),
('Mtra. Sofía Ramos Hernández', 'sofia@ucol.mx', '$2y$10$nbYnGbMeyg55EsBt2TKa5ezfupOfByFROLnUdxBLcvNDKa0xRQVKq', 'user', 'Colima', 'Facultad de Medicina'),
('Lic. Carlos Estrada López', 'carlos@ucol.mx', '$2y$10$nbYnGbMeyg55EsBt2TKa5ezfupOfByFROLnUdxBLcvNDKa0xRQVKq', 'user', 'Colima', 'Facultad de Derecho');

INSERT INTO solicitudes
(folio, usuario_id, solicitante, municipio, campus, lugar, fecha, categoria, tipo_equipo, marca, modelo, numero_serie, numero_inventario, descripcion_problema, status, diagnostico, created_at, updated_at) VALUES
('CGTI-2026-0001', 2, 'Dr. Arturo Morales Vázquez', 'Colima', 'Facultad de Ingeniería Civil', 'Colima, Colima', CURDATE() - INTERVAL 3 DAY, 'Computadoras', 'Laptop / Notebook', 'Dell', 'Latitude 5520', 'CN07XRMD3', 'INV-FC-0234', 'La laptop no enciende. Al presionar el botón de encendido parpadea el led de batería 3 veces y se apaga. Se intentó cargar por 2 horas sin resultado.', 'En revisión', NULL, NOW() - INTERVAL 3 DAY, NOW() - INTERVAL 3 DAY),
('CGTI-2026-0002', 3, 'Mtra. Sofía Ramos Hernández', 'Colima', 'Facultad de Medicina', 'Colima, Colima', CURDATE() - INTERVAL 7 DAY, 'Audio y video', 'Proyector', 'Epson', 'EB-X49', 'X9KM072083', 'INV-FM-0089', 'El proyector muestra una imagen con líneas horizontales rojas y la imagen se distorsiona después de 10 minutos de uso. También presenta sobrecalentamiento.', 'Diagnóstico listo', 'Se detectó falla en el panel LCD del proyector. El elemento de imagen presenta píxeles muertos en la franja media horizontal causando las líneas rojas. Adicionalmente, el ventilador de enfriamiento opera a baja velocidad debido a acumulación de polvo obstruyendo las aspas, lo que genera el sobrecalentamiento. Se recomienda reemplazo del panel LCD y limpieza completa del sistema de enfriamiento. Tiempo estimado de reparación: 5-7 días hábiles.', NOW() - INTERVAL 7 DAY, NOW() - INTERVAL 1 DAY),
('CGTI-2026-0003', 4, 'Lic. Carlos Estrada López', 'Colima', 'Facultad de Derecho', 'Colima, Colima', CURDATE() - INTERVAL 1 DAY, 'Periféricos', 'Impresora', 'HP', 'LaserJet Pro M404dn', 'VNB3K49087', 'INV-FD-0156', 'La impresora presenta atascos de papel frecuentes en el rodillo de alimentación. Además imprime con manchas negras en el margen izquierdo de cada hoja.', 'Pendiente', NULL, NOW() - INTERVAL 1 DAY, NOW() - INTERVAL 1 DAY);
