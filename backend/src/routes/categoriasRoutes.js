const express = require('express');
const categoriasController = require('../controllers/categoriasController');

const router = express.Router();

router.get('/', categoriasController.obtenerCategorias);
router.post('/', categoriasController.crearCategoria);
router.put('/:id', categoriasController.actualizarCategoria);
router.patch('/:id/desactivar', categoriasController.desactivarCategoria);
router.patch('/:id/restaurar', categoriasController.restaurarCategoria);

module.exports = router;
