CREATE DATABASE pulso_db;

\connect pulso_db;

CREATE TABLE IF NOT EXISTS categorias (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(80) NOT NULL,
  color VARCHAR(20),
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  fecha_creacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  fecha_actualizacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS categorias_nombre_activo_unico
ON categorias (LOWER(nombre))
WHERE activo = TRUE;

CREATE TABLE IF NOT EXISTS tareas (
  id SERIAL PRIMARY KEY,
  titulo VARCHAR(150) NOT NULL,
  descripcion TEXT,
  estado VARCHAR(20) NOT NULL DEFAULT 'PENDIENTE',
  prioridad VARCHAR(10) NOT NULL DEFAULT 'MEDIA',
  fecha_limite DATE,
  importante BOOLEAN NOT NULL DEFAULT FALSE,
  categoria_id INTEGER REFERENCES categorias(id),
  fecha_completada TIMESTAMP,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  fecha_creacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  fecha_actualizacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT tareas_estado_check CHECK (estado IN ('PENDIENTE', 'COMPLETADA')),
  CONSTRAINT tareas_prioridad_check CHECK (prioridad IN ('BAJA', 'MEDIA', 'ALTA'))
);

CREATE OR REPLACE FUNCTION actualizar_fecha_actualizacion()
RETURNS TRIGGER AS $$
BEGIN
  NEW.fecha_actualizacion = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS categorias_fecha_actualizacion_trigger ON categorias;
CREATE TRIGGER categorias_fecha_actualizacion_trigger
BEFORE UPDATE ON categorias
FOR EACH ROW
EXECUTE FUNCTION actualizar_fecha_actualizacion();

DROP TRIGGER IF EXISTS tareas_fecha_actualizacion_trigger ON tareas;
CREATE TRIGGER tareas_fecha_actualizacion_trigger
BEFORE UPDATE ON tareas
FOR EACH ROW
EXECUTE FUNCTION actualizar_fecha_actualizacion();
