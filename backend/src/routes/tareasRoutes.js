const express = require('express');
const tareasController = require('../controllers/tareasController');

const router = express.Router();

router.get('/', tareasController.obtenerTareas);
router.get('/:id', tareasController.obtenerTareaPorId);
router.post('/', tareasController.crearTarea);
router.put('/:id', tareasController.actualizarTarea);
router.patch('/:id/estado', tareasController.cambiarEstadoTarea);
router.patch('/:id/desactivar', tareasController.desactivarTarea);
router.patch('/:id/restaurar', tareasController.restaurarTarea);

module.exports = router;
