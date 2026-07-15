\connect pulso_db;

INSERT INTO categorias (nombre, color) VALUES
  ('Trabajo', '#2F6F73'),
  ('Personal', '#D95D39'),
  ('Casa', '#8B6F47'),
  ('Aprendizaje', '#4B6F9B'),
  ('Compras', '#6D8A3D')
ON CONFLICT DO NOTHING;

INSERT INTO tareas (titulo, descripcion, estado, prioridad, fecha_limite, importante, categoria_id)
VALUES
  (
    'Preparar la presentacion del proyecto',
    'Ordenar los puntos clave, revisar datos finales y dejar la version lista para compartir.',
    'PENDIENTE',
    'ALTA',
    CURRENT_DATE,
    TRUE,
    (SELECT id FROM categorias WHERE nombre = 'Trabajo' AND activo = TRUE LIMIT 1)
  ),
  (
    'Revisar las correcciones del informe',
    'Validar cambios pendientes y enviar comentarios concretos.',
    'PENDIENTE',
    'MEDIA',
    CURRENT_DATE + INTERVAL '2 days',
    FALSE,
    (SELECT id FROM categorias WHERE nombre = 'Trabajo' AND activo = TRUE LIMIT 1)
  ),
  (
    'Organizar documentos pendientes',
    'Clasificar recibos, contratos y archivos personales por fecha.',
    'PENDIENTE',
    'BAJA',
    CURRENT_DATE - INTERVAL '1 day',
    FALSE,
    (SELECT id FROM categorias WHERE nombre = 'Personal' AND activo = TRUE LIMIT 1)
  ),
  (
    'Comprar materiales para la semana',
    'Revisar despensa y completar la lista antes de salir.',
    'PENDIENTE',
    'MEDIA',
    CURRENT_DATE,
    TRUE,
    (SELECT id FROM categorias WHERE nombre = 'Compras' AND activo = TRUE LIMIT 1)
  ),
  (
    'Terminar la documentacion del sistema',
    'Completar instrucciones de instalacion, endpoints y notas de base de datos.',
    'PENDIENTE',
    'ALTA',
    CURRENT_DATE + INTERVAL '4 days',
    TRUE,
    (SELECT id FROM categorias WHERE nombre = 'Aprendizaje' AND activo = TRUE LIMIT 1)
  );
