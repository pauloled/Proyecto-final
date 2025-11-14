-- Crear base de datos
CREATE DATABASE IF NOT EXISTS alquileres;
USE alquileres;

-- Tabla de usuarios
CREATE TABLE usuarios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('admin', 'empleado') DEFAULT 'empleado',
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabla de productos
CREATE TABLE productos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    descripcion TEXT,
    precio DECIMAL(10,2) NOT NULL,
    stock INT NOT NULL DEFAULT 0,
    categoria VARCHAR(50),
    imagen VARCHAR(255),
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabla de combos
CREATE TABLE combos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    descripcion TEXT,
    precio DECIMAL(10,2) NOT NULL,
    imagen VARCHAR(255),
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabla de combo_detalle (relación combo-productos)
CREATE TABLE combo_detalle (
    id INT AUTO_INCREMENT PRIMARY KEY,
    id_combo INT NOT NULL,
    id_producto INT NOT NULL,
    cantidad INT NOT NULL,
    FOREIGN KEY (id_combo) REFERENCES combos(id) ON DELETE CASCADE,
    FOREIGN KEY (id_producto) REFERENCES productos(id) ON DELETE CASCADE
);

-- Tabla de clientes
CREATE TABLE clientes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    email VARCHAR(100),
    telefono VARCHAR(20),
    direccion TEXT,
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabla de reservas
CREATE TABLE reservas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    id_cliente INT NOT NULL,
    id_usuario INT NOT NULL,
    fecha_inicio DATE NOT NULL,
    fecha_fin DATE NOT NULL,
    estado ENUM('pendiente', 'confirmada', 'cancelada', 'finalizada', 'devuelto') DEFAULT 'pendiente',
    total DECIMAL(10,2) NOT NULL,
    notas TEXT,
    id_usuario_confirmacion INT,
    fecha_confirmacion TIMESTAMP NULL,
    id_usuario_devolucion INT,
    fecha_devolucion TIMESTAMP NULL,
    id_usuario_cancelacion INT,
    fecha_cancelacion TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_cliente) REFERENCES clientes(id),
    FOREIGN KEY (id_usuario) REFERENCES usuarios(id),
    FOREIGN KEY (id_usuario_confirmacion) REFERENCES usuarios(id),
    FOREIGN KEY (id_usuario_devolucion) REFERENCES usuarios(id),
    FOREIGN KEY (id_usuario_cancelacion) REFERENCES usuarios(id)
);

-- Tabla de reserva_items
CREATE TABLE reserva_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    id_reserva INT NOT NULL,
    tipo ENUM('producto', 'combo') NOT NULL,
    id_item INT NOT NULL,
    cantidad INT NOT NULL,
    precio_unitario DECIMAL(10,2) NOT NULL,
    subtotal DECIMAL(10,2) NOT NULL,
    FOREIGN KEY (id_reserva) REFERENCES reservas(id) ON DELETE CASCADE
);

-- Insertar usuario admin por defecto
INSERT INTO usuarios (nombre, email, password, role) VALUES
('Admin', 'admin@alquileres.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5lw9q3TZ0rTnO', 'admin');
-- Password: admin123

-- Insertar productos de ejemplo
INSERT INTO productos (nombre, descripcion, precio, stock, categoria, imagen) VALUES
('Silla simple', 'Silla de plástico reforzada', 200, 800, 'Sillas', 'imagenes/0001.png'),
('Mesa redonda simple', 'Mesa redonda de plástico reforzado', 600, 200, 'Mesas', 'imagenes/0002.png'),
('Mesa redonda', 'Mesa redonda de madera con base de hierro', 1000, 100, 'Mesas', 'imagenes/0003.png'),
('Silla de madera', 'Silla de madera con asiento acolchado', 400, 200, 'Sillas', 'imagenes/0004.png'),
('Tablón', 'Tablón de madera con base de hierro', 1200, 100, 'Mesas', 'imagenes/0005.png'),
('Juego de sillones', 'Sillones largos de cuero para exterior', 4000, 5, 'Sillones', 'imagenes/0006.png'),
('Juego de bancos', 'Bancos de madera con almohadón y mesa de madera', 1000, 20, 'Bancos', 'imagenes/0007.png');

-- Insertar combos de ejemplo
INSERT INTO combos (nombre, descripcion, precio, imagen) VALUES
('Combo mesa redonda simple', 'Incluye 8 sillas plásticas y una mesa redonda plástica', 2000, 'imagenes/0101.png'),
('Combo mesa redonda', 'Incluye 8 sillas plásticas y una mesa redonda de madera', 2500, 'imagenes/0102.png'),
('Promo 1 - 80 personas', '80 sillas plásticas y 10 mesas redondas de madera', 20000, 'imagenes/0201.png'),
('Promo 2 - 200 personas', '200 sillas de madera y 25 mesas redondas de madera', 90000, 'imagenes/0302.png');

-- Detalles de combos
INSERT INTO combo_detalle (id_combo, id_producto, cantidad) VALUES
(1, 1, 8), (1, 2, 1),
(2, 1, 8), (2, 3, 1),
(3, 1, 80), (3, 3, 10),
(4, 4, 200), (4, 3, 25);

-- Insertar clientes de ejemplo
INSERT INTO clientes (nombre, email, telefono, direccion) VALUES
('Juan Pérez', 'juan.perez@email.com', '3515123456', 'Av. Colón 1234, Córdoba'),
('María González', 'maria.gonzalez@email.com', '3516234567', 'Bv. San Juan 567, Córdoba'),
('Carlos Rodríguez', 'carlos.rodriguez@email.com', '3517345678', 'Dean Funes 890, Córdoba'),
('Ana Martínez', 'ana.martinez@email.com', '3518456789', 'Velez Sarsfield 321, Córdoba'),
('Roberto Silva', 'roberto.silva@email.com', '3519567890', 'Humberto Primo 654, Córdoba'),
('Laura Torres', 'laura.torres@email.com', '3510678901', '9 de Julio 987, Córdoba'),
('Diego Fernández', 'diego.fernandez@email.com', '3511789012', 'Chacabuco 147, Córdoba'),
('Sofía López', 'sofia.lopez@email.com', '3512890123', 'Entre Ríos 258, Córdoba'),
('Martín Gómez', 'martin.gomez@email.com', '3513901234', 'Belgrano 369, Córdoba'),
('Valeria Díaz', 'valeria.diaz@email.com', '3514012345', 'Independencia 741, Córdoba');

-- Insertar usuario empleado de ejemplo
INSERT INTO usuarios (nombre, email, password, role) VALUES
('Empleado Test', 'empleado@alquileres.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5lw9q3TZ0rTnO', 'empleado');
-- Password: admin123

-- Insertar reservas de ejemplo (algunas finalizadas para el historial)
INSERT INTO reservas (id_cliente, id_usuario, fecha_inicio, fecha_fin, estado, total, notas) VALUES
(1, 1, '2024-11-01', '2024-11-02', 'devuelto', 2000.00, 'Fiesta de cumpleaños'),
(2, 1, '2024-11-05', '2024-11-05', 'devuelto', 600.00, 'Reunión familiar'),
(3, 1, '2024-11-10', '2024-11-11', 'confirmada', 20000.00, 'Evento empresarial'),
(4, 1, '2024-11-15', '2024-11-15', 'pendiente', 2500.00, 'Casamiento'),
(5, 1, '2024-10-20', '2024-10-21', 'cancelada', 4000.00, 'Evento cancelado por lluvia');

-- Insertar items de reservas
INSERT INTO reserva_items (id_reserva, tipo, id_item, cantidad, precio_unitario, subtotal) VALUES
-- Reserva 1: Combo mesa redonda simple
(1, 'combo', 1, 1, 2000.00, 2000.00),
-- Reserva 2: Mesa redonda simple
(2, 'producto', 2, 1, 600.00, 600.00),
-- Reserva 3: Promo 1 - 80 personas  
(3, 'combo', 3, 1, 20000.00, 20000.00),
-- Reserva 4: Combo mesa redonda
(4, 'combo', 2, 1, 2500.00, 2500.00),
-- Reserva 5: Juego de sillones
(5, 'producto', 6, 1, 4000.00, 4000.00);
