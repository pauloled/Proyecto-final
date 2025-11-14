-- Script para agregar columnas de auditoría a la tabla reservas
-- Ejecutar este script en MySQL para agregar las columnas faltantes

-- Primero eliminar las columnas si existen (para empezar limpio)
ALTER TABLE reservas DROP COLUMN IF EXISTS id_usuario_confirmacion;
ALTER TABLE reservas DROP COLUMN IF EXISTS fecha_confirmacion;
ALTER TABLE reservas DROP COLUMN IF EXISTS id_usuario_devolucion;
ALTER TABLE reservas DROP COLUMN IF EXISTS fecha_devolucion;
ALTER TABLE reservas DROP COLUMN IF EXISTS id_usuario_cancelacion;
ALTER TABLE reservas DROP COLUMN IF EXISTS fecha_cancelacion;

-- Ahora agregar las columnas
ALTER TABLE reservas ADD COLUMN id_usuario_confirmacion INT;
ALTER TABLE reservas ADD COLUMN fecha_confirmacion TIMESTAMP NULL;
ALTER TABLE reservas ADD COLUMN id_usuario_devolucion INT;
ALTER TABLE reservas ADD COLUMN fecha_devolucion TIMESTAMP NULL;
ALTER TABLE reservas ADD COLUMN id_usuario_cancelacion INT;
ALTER TABLE reservas ADD COLUMN fecha_cancelacion TIMESTAMP NULL;

-- Agregar foreign keys
ALTER TABLE reservas ADD CONSTRAINT fk_usuario_confirmacion FOREIGN KEY (id_usuario_confirmacion) REFERENCES usuarios(id);
ALTER TABLE reservas ADD CONSTRAINT fk_usuario_devolucion FOREIGN KEY (id_usuario_devolucion) REFERENCES usuarios(id);
ALTER TABLE reservas ADD CONSTRAINT fk_usuario_cancelacion FOREIGN KEY (id_usuario_cancelacion) REFERENCES usuarios(id);

-- Verificar que se agregaron correctamente
DESCRIBE reservas;