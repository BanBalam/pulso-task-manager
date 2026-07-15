const express = require('express');
const cors = require('cors');
const tareasRoutes = require('./routes/tareasRoutes');
const categoriasRoutes = require('./routes/categoriasRoutes');
const tareasController = require('./controllers/tareasController');

const app = express();

app.use(cors());
app.use(express.json());

app.get('/api/salud', (req, res) => {
  res.json({ mensaje: 'Pulso API activa' });
});

app.get('/api/resumen', tareasController.obtenerResumen);
app.get('/api/mi-dia', tareasController.obtenerMiDia);
app.use('/api/tareas', tareasRoutes);
app.use('/api/categorias', categoriasRoutes);

app.use((req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada.' });
});

app.use((error, req, res, next) => {
  console.error(error);
  res.status(500).json({
    error: 'No se pudo completar la solicitud.',
    detalle: process.env.NODE_ENV === 'development' ? error.message : undefined
  });
});

module.exports = app;

