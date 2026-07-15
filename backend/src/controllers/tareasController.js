const pool = require('../database');

const ESTADOS_VALIDOS = ['PENDIENTE', 'COMPLETADA'];
const ESTADOS = new Set(ESTADOS_VALIDOS);
const PRIORIDADES = new Set(['BAJA', 'MEDIA', 'ALTA']);

function texto(valor) {
  return typeof valor === 'string' ? valor.trim() : '';
}

function esBooleano(valor) {
  return typeof valor === 'boolean';
}

function booleanoDesdeQuery(valor) {
  if (valor === 'true') return true;
  if (valor === 'false') return false;
  return null;
}

function fechaValida(valor) {
  if (valor === null || valor === undefined || valor === '') return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
  const fecha = new Date(`${valor}T00:00:00`);
  return !Number.isNaN(fecha.getTime()) && fecha.toISOString().startsWith(valor);
}

async function categoriaActivaExiste(categoriaId) {
  if (categoriaId === null || categoriaId === undefined || categoriaId === '') return true;
  const id = Number(categoriaId);
  if (!Number.isInteger(id)) return false;
  const resultado = await pool.query('SELECT id FROM categorias WHERE id = $1 AND activo = TRUE', [id]);
  return resultado.rowCount > 0;
}

function construirOrden(orden) {
  const opciones = {
    creacion: 't.fecha_creacion DESC',
    actualizacion: 't.fecha_actualizacion DESC',
    fecha_limite: 't.fecha_limite ASC NULLS LAST, t.fecha_creacion DESC',
    prioridad: `CASE t.prioridad WHEN 'ALTA' THEN 1 WHEN 'MEDIA' THEN 2 ELSE 3 END, t.fecha_limite ASC NULLS LAST`,
    estado: 't.estado ASC, t.fecha_limite ASC NULLS LAST'
  };
  return opciones[orden] || opciones.fecha_limite;
}

function mapearTarea(row) {
  return {
    id: row.id,
    titulo: row.titulo,
    descripcion: row.descripcion,
    estado: row.estado,
    prioridad: row.prioridad,
    fecha_limite: row.fecha_limite,
    importante: row.importante,
    categoria_id: row.categoria_id,
    categoria_nombre: row.categoria_nombre,
    categoria_color: row.categoria_color,
    fecha_completada: row.fecha_completada,
    activo: row.activo,
    fecha_creacion: row.fecha_creacion,
    fecha_actualizacion: row.fecha_actualizacion
  };
}

async function obtenerTareas(req, res, next) {
  try {
    const condiciones = [];
    const valores = [];
    let indice = 1;
    const activo = req.query.activo === 'false' ? false : true;

    condiciones.push(`t.activo = $${indice++}`);
    valores.push(activo);

    if (req.query.estado) {
      const estado = texto(req.query.estado).toUpperCase();
      if (!ESTADOS.has(estado)) {
        return res.status(400).json({
          success: false,
          message: 'El estado debe ser PENDIENTE o COMPLETADA'
        });
      }
      condiciones.push(`t.estado = $${indice++}`);
      valores.push(estado);
    }

    if (req.query.prioridad) {
      const prioridad = texto(req.query.prioridad).toUpperCase();
      if (!PRIORIDADES.has(prioridad)) return res.status(400).json({ error: 'Prioridad invalida.' });
      condiciones.push(`t.prioridad = $${indice++}`);
      valores.push(prioridad);
    }

    if (req.query.categoria) {
      const categoria = Number(req.query.categoria);
      if (!Number.isInteger(categoria)) return res.status(400).json({ error: 'Categoria invalida.' });
      condiciones.push(`t.categoria_id = $${indice++}`);
      valores.push(categoria);
    }

    const importante = booleanoDesdeQuery(req.query.importante);
    if (importante !== null) {
      condiciones.push(`t.importante = $${indice++}`);
      valores.push(importante);
    }

    if (req.query.busqueda) {
      condiciones.push(`(t.titulo ILIKE $${indice} OR COALESCE(t.descripcion, '') ILIKE $${indice})`);
      valores.push(`%${texto(req.query.busqueda)}%`);
      indice += 1;
    }

    const vencidas = booleanoDesdeQuery(req.query.vencidas);
    if (vencidas === true) {
      condiciones.push("t.fecha_limite < CURRENT_DATE AND t.estado <> 'COMPLETADA'");
    }

    const resultado = await pool.query(
      `SELECT t.*, c.nombre AS categoria_nombre, c.color AS categoria_color
       FROM tareas t
       LEFT JOIN categorias c ON c.id = t.categoria_id
       WHERE ${condiciones.join(' AND ')}
       ORDER BY ${construirOrden(req.query.orden)}`,
      valores
    );

    res.json(resultado.rows.map(mapearTarea));
  } catch (error) {
    next(error);
  }
}

async function obtenerTareaPorId(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'Id invalido.' });

    const resultado = await pool.query(
      `SELECT t.*, c.nombre AS categoria_nombre, c.color AS categoria_color
       FROM tareas t
       LEFT JOIN categorias c ON c.id = t.categoria_id
       WHERE t.id = $1 AND t.activo = TRUE`,
      [id]
    );

    if (resultado.rowCount === 0) return res.status(404).json({ error: 'Tarea activa no encontrada.' });
    res.json(mapearTarea(resultado.rows[0]));
  } catch (error) {
    next(error);
  }
}

async function crearTarea(req, res, next) {
  try {
    const titulo = texto(req.body.titulo);
    const descripcion = texto(req.body.descripcion) || null;
    const estado = 'PENDIENTE';
    const prioridad = texto(req.body.prioridad || 'MEDIA').toUpperCase();
    const fechaLimite = req.body.fecha_limite || null;
    const importante = req.body.importante === undefined ? false : req.body.importante;
    const categoriaId = req.body.categoria_id || null;

    if (!titulo) return res.status(400).json({ error: 'El titulo de la tarea es obligatorio.' });
    if (titulo.length > 150) return res.status(400).json({ error: 'El titulo no puede superar 150 caracteres.' });
    if (!PRIORIDADES.has(prioridad)) return res.status(400).json({ error: 'Prioridad invalida.' });
    if (!fechaValida(fechaLimite)) return res.status(400).json({ error: 'Fecha limite invalida. Usa YYYY-MM-DD.' });
    if (!esBooleano(importante)) return res.status(400).json({ error: 'El campo importante debe ser booleano.' });
    if (!(await categoriaActivaExiste(categoriaId))) return res.status(400).json({ error: 'La categoria no existe o esta inactiva.' });

    const resultado = await pool.query(
      `INSERT INTO tareas
       (titulo, descripcion, estado, prioridad, fecha_limite, importante, categoria_id, fecha_completada)
       VALUES ($1, $2, $3, $4, $5, $6, $7, CASE WHEN $3::VARCHAR = 'COMPLETADA' THEN CURRENT_TIMESTAMP ELSE NULL END)
       RETURNING *`,
      [titulo, descripcion, estado, prioridad, fechaLimite, importante, categoriaId]
    );
    res.status(201).json(resultado.rows[0]);
  } catch (error) {
    next(error);
  }
}

async function actualizarTarea(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'Id invalido.' });

    const actual = await pool.query('SELECT * FROM tareas WHERE id = $1 AND activo = TRUE', [id]);
    if (actual.rowCount === 0) return res.status(404).json({ error: 'Tarea activa no encontrada.' });

    const tareaActual = actual.rows[0];
    const titulo = req.body.titulo === undefined ? tareaActual.titulo : texto(req.body.titulo);
    const descripcion = req.body.descripcion === undefined ? tareaActual.descripcion : (texto(req.body.descripcion) || null);
    const estado = req.body.estado === undefined ? tareaActual.estado : texto(req.body.estado).toUpperCase();
    const prioridad = req.body.prioridad === undefined ? tareaActual.prioridad : texto(req.body.prioridad).toUpperCase();
    const fechaLimite = req.body.fecha_limite === undefined || req.body.fecha_limite === '' ? null : req.body.fecha_limite;
    const importante = req.body.importante === undefined ? tareaActual.importante : req.body.importante;
    const categoriaId = req.body.categoria_id === undefined || req.body.categoria_id === '' ? null : req.body.categoria_id;

    if (!titulo) return res.status(400).json({ error: 'El titulo de la tarea es obligatorio.' });
    if (titulo.length > 150) return res.status(400).json({ error: 'El titulo no puede superar 150 caracteres.' });
    if (!ESTADOS.has(estado)) {
      return res.status(400).json({
        success: false,
        message: 'El estado debe ser PENDIENTE o COMPLETADA'
      });
    }
    if (!PRIORIDADES.has(prioridad)) return res.status(400).json({ error: 'Prioridad invalida.' });
    if (!fechaValida(fechaLimite)) return res.status(400).json({ error: 'Fecha limite invalida. Usa YYYY-MM-DD.' });
    if (!esBooleano(importante)) return res.status(400).json({ error: 'El campo importante debe ser booleano.' });
    if (!(await categoriaActivaExiste(categoriaId))) return res.status(400).json({ error: 'La categoria no existe o esta inactiva.' });

    const resultado = await pool.query(
      `UPDATE tareas
       SET titulo = $1,
           descripcion = $2,
           estado = $3,
           prioridad = $4,
           fecha_limite = $5,
           importante = $6,
           categoria_id = $7,
           fecha_completada = CASE
             WHEN $3::VARCHAR = 'COMPLETADA' AND fecha_completada IS NULL THEN CURRENT_TIMESTAMP
             WHEN $3::VARCHAR <> 'COMPLETADA' THEN NULL
             ELSE fecha_completada
           END
       WHERE id = $8 AND activo = TRUE
       RETURNING *`,
      [titulo, descripcion, estado, prioridad, fechaLimite, importante, categoriaId, id]
    );
    res.json(resultado.rows[0]);
  } catch (error) {
    next(error);
  }
}

async function cambiarEstadoTarea(req, res, next) {
  try {
    const id = Number(req.params.id);
    const estado = texto(req.body.estado).toUpperCase();
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'Id invalido.' });
    if (!ESTADOS.has(estado)) {
      return res.status(400).json({
        success: false,
        message: 'El estado debe ser PENDIENTE o COMPLETADA'
      });
    }

    const resultado = await pool.query(
      `UPDATE tareas
       SET estado = $1,
           fecha_completada = CASE WHEN $1::VARCHAR = 'COMPLETADA' THEN CURRENT_TIMESTAMP ELSE NULL END,
           fecha_actualizacion = CURRENT_TIMESTAMP
       WHERE id = $2 AND activo = TRUE
       RETURNING *`,
      [estado, id]
    );
    if (resultado.rowCount === 0) return res.status(404).json({ error: 'Tarea activa no encontrada.' });
    res.json(resultado.rows[0]);
  } catch (error) {
    next(error);
  }
}

async function desactivarTarea(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'Id invalido.' });

    const resultado = await pool.query(
      `UPDATE tareas
       SET activo = FALSE
       WHERE id = $1 AND activo = TRUE
       RETURNING *`,
      [id]
    );
    if (resultado.rowCount === 0) return res.status(404).json({ error: 'Tarea activa no encontrada.' });
    res.json({ tarea: resultado.rows[0], mensaje: 'Tarea desactivada.' });
  } catch (error) {
    next(error);
  }
}

async function restaurarTarea(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'Id invalido.' });

    const resultado = await pool.query(
      `UPDATE tareas
       SET activo = TRUE
       WHERE id = $1 AND activo = FALSE
       RETURNING *`,
      [id]
    );
    if (resultado.rowCount === 0) return res.status(404).json({ error: 'Tarea inactiva no encontrada.' });
    res.json(resultado.rows[0]);
  } catch (error) {
    next(error);
  }
}

async function obtenerResumen(req, res, next) {
  try {
    const resultado = await pool.query(
      `SELECT
        COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE estado = 'PENDIENTE')::int AS pendientes,
        COUNT(*) FILTER (WHERE estado = 'COMPLETADA')::int AS completadas,
        COUNT(*) FILTER (WHERE fecha_limite < CURRENT_DATE AND estado <> 'COMPLETADA')::int AS vencidas
       FROM tareas
       WHERE activo = TRUE`
    );
    const fila = resultado.rows[0];
    const total = Number(fila.total);
    const completadas = Number(fila.completadas);
    res.json({
      total,
      pendientes: Number(fila.pendientes),
      completadas,
      vencidas: Number(fila.vencidas),
      porcentaje_completado: total === 0 ? 0 : Math.round((completadas / total) * 100)
    });
  } catch (error) {
    next(error);
  }
}

async function obtenerMiDia(req, res, next) {
  try {
    const seleccionarTareas = `
      SELECT t.*, c.nombre AS categoria_nombre, c.color AS categoria_color
      FROM tareas t
      LEFT JOIN categorias c ON c.id = t.categoria_id
    `;
    const ordenar = `
      ORDER BY CASE t.prioridad WHEN 'ALTA' THEN 1 WHEN 'MEDIA' THEN 2 ELSE 3 END, t.fecha_limite ASC NULLS LAST
    `;

    const [hoy, vencidas, importantes, prioridadAlta] = await Promise.all([
      pool.query(`${seleccionarTareas} WHERE t.activo = TRUE AND t.estado = 'PENDIENTE' AND t.fecha_limite = CURRENT_DATE ${ordenar}`),
      pool.query(`${seleccionarTareas} WHERE t.activo = TRUE AND t.estado = 'PENDIENTE' AND t.fecha_limite < CURRENT_DATE ${ordenar}`),
      pool.query(`${seleccionarTareas} WHERE t.activo = TRUE AND t.estado = 'PENDIENTE' AND t.importante = TRUE ${ordenar}`),
      pool.query(`${seleccionarTareas} WHERE t.activo = TRUE AND t.estado = 'PENDIENTE' AND t.prioridad = 'ALTA' ${ordenar}`)
    ]);

    res.json({
      hoy: hoy.rows.map(mapearTarea),
      vencidas: vencidas.rows.map(mapearTarea),
      importantes: importantes.rows.map(mapearTarea),
      prioridad_alta: prioridadAlta.rows.map(mapearTarea)
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  obtenerTareas,
  obtenerTareaPorId,
  crearTarea,
  actualizarTarea,
  cambiarEstadoTarea,
  desactivarTarea,
  restaurarTarea,
  obtenerResumen,
  obtenerMiDia
};
