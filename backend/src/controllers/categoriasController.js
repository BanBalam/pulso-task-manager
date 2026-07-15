const pool = require('../database');

function normalizarTexto(valor) {
  return typeof valor === 'string' ? valor.trim() : '';
}

function validarColor(color) {
  if (color === undefined || color === null || color === '') return true;
  return /^#[0-9A-Fa-f]{6}$/.test(color) || /^[a-zA-Z0-9_-]{3,20}$/.test(color);
}

async function obtenerCategorias(req, res, next) {
  try {
    const activo = req.query.activo === 'false' ? false : true;
    const resultado = await pool.query(
      `SELECT id, nombre, color, activo, fecha_creacion, fecha_actualizacion
       FROM categorias
       WHERE activo = $1
       ORDER BY nombre ASC`,
      [activo]
    );
    res.json(resultado.rows);
  } catch (error) {
    next(error);
  }
}

async function crearCategoria(req, res, next) {
  try {
    const nombre = normalizarTexto(req.body.nombre);
    const color = normalizarTexto(req.body.color) || null;

    if (!nombre) return res.status(400).json({ error: 'El nombre de la categoria es obligatorio.' });
    if (nombre.length > 80) return res.status(400).json({ error: 'El nombre no puede superar 80 caracteres.' });
    if (!validarColor(color)) return res.status(400).json({ error: 'El color debe ser hexadecimal o un token corto.' });

    const duplicada = await pool.query(
      'SELECT id FROM categorias WHERE LOWER(nombre) = LOWER($1) AND activo = TRUE',
      [nombre]
    );
    if (duplicada.rowCount > 0) {
      return res.status(409).json({ error: 'Ya existe una categoria activa con ese nombre.' });
    }

    const resultado = await pool.query(
      `INSERT INTO categorias (nombre, color)
       VALUES ($1, $2)
       RETURNING *`,
      [nombre, color]
    );
    res.status(201).json(resultado.rows[0]);
  } catch (error) {
    next(error);
  }
}

async function actualizarCategoria(req, res, next) {
  try {
    const id = Number(req.params.id);
    const nombre = normalizarTexto(req.body.nombre);
    const color = normalizarTexto(req.body.color) || null;

    if (!Number.isInteger(id)) return res.status(400).json({ error: 'Id invalido.' });
    if (!nombre) return res.status(400).json({ error: 'El nombre de la categoria es obligatorio.' });
    if (nombre.length > 80) return res.status(400).json({ error: 'El nombre no puede superar 80 caracteres.' });
    if (!validarColor(color)) return res.status(400).json({ error: 'El color debe ser hexadecimal o un token corto.' });

    const actual = await pool.query('SELECT id FROM categorias WHERE id = $1 AND activo = TRUE', [id]);
    if (actual.rowCount === 0) return res.status(404).json({ error: 'Categoria activa no encontrada.' });

    const duplicada = await pool.query(
      'SELECT id FROM categorias WHERE LOWER(nombre) = LOWER($1) AND activo = TRUE AND id <> $2',
      [nombre, id]
    );
    if (duplicada.rowCount > 0) {
      return res.status(409).json({ error: 'Ya existe una categoria activa con ese nombre.' });
    }

    const resultado = await pool.query(
      `UPDATE categorias
       SET nombre = $1, color = $2
       WHERE id = $3 AND activo = TRUE
       RETURNING *`,
      [nombre, color, id]
    );
    res.json(resultado.rows[0]);
  } catch (error) {
    next(error);
  }
}

async function desactivarCategoria(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'Id invalido.' });

    const cliente = await pool.connect();
    try {
      await cliente.query('BEGIN');
      const tareasRelacionadas = await cliente.query(
        'SELECT COUNT(*)::int AS total FROM tareas WHERE categoria_id = $1 AND activo = TRUE',
        [id]
      );
      const resultado = await cliente.query(
        `UPDATE categorias
         SET activo = FALSE
         WHERE id = $1 AND activo = TRUE
         RETURNING *`,
        [id]
      );
      if (resultado.rowCount === 0) {
        await cliente.query('ROLLBACK');
        return res.status(404).json({ error: 'Categoria activa no encontrada.' });
      }
      await cliente.query('COMMIT');
      res.json({
        categoria: resultado.rows[0],
        tareas_relacionadas: tareasRelacionadas.rows[0].total,
        mensaje: 'Categoria desactivada. Las tareas relacionadas se conservan.'
      });
    } catch (error) {
      await cliente.query('ROLLBACK');
      throw error;
    } finally {
      cliente.release();
    }
  } catch (error) {
    next(error);
  }
}

async function restaurarCategoria(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'Id invalido.' });

    const categoria = await pool.query('SELECT nombre FROM categorias WHERE id = $1 AND activo = FALSE', [id]);
    if (categoria.rowCount === 0) return res.status(404).json({ error: 'Categoria inactiva no encontrada.' });

    const duplicada = await pool.query(
      'SELECT id FROM categorias WHERE LOWER(nombre) = LOWER($1) AND activo = TRUE',
      [categoria.rows[0].nombre]
    );
    if (duplicada.rowCount > 0) {
      return res.status(409).json({ error: 'No se puede restaurar porque existe una categoria activa con ese nombre.' });
    }

    const resultado = await pool.query(
      `UPDATE categorias
       SET activo = TRUE
       WHERE id = $1
       RETURNING *`,
      [id]
    );
    res.json(resultado.rows[0]);
  } catch (error) {
    next(error);
  }
}

module.exports = {
  obtenerCategorias,
  crearCategoria,
  actualizarCategoria,
  desactivarCategoria,
  restaurarCategoria
};
