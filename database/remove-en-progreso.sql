\connect pulso_db;

UPDATE tareas
SET estado = 'PENDIENTE',
    fecha_actualizacion = CURRENT_TIMESTAMP
WHERE estado = 'EN_PROGRESO';

ALTER TABLE tareas
DROP CONSTRAINT IF EXISTS tareas_estado_check;

ALTER TABLE tareas
ADD CONSTRAINT tareas_estado_check
CHECK (estado IN ('PENDIENTE', 'COMPLETADA'));
