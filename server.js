require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

const Equipo = mongoose.model('Equipo', new mongoose.Schema({
  nombre: String,
  tipo: String,
  ubicacion: String,
  activo: Boolean
}), 'equipos');

const Usuario = mongoose.model('Usuario', new mongoose.Schema({
  nombre: String,
  correo: String,
  rol: String
}), 'usuarios');

const Reporte = mongoose.model('Reporte', new mongoose.Schema({
  equipo: { type: mongoose.Schema.Types.ObjectId, ref: 'Equipo', required: true },
  reportadoPor: { type: mongoose.Schema.Types.ObjectId, ref: 'Usuario', required: true },
  descripcion: { type: String, required: true },
  estado: { type: String, enum: ['pendiente', 'en reparacion', 'resuelto'], default: 'pendiente' },
  fechaReporte: { type: Date, default: Date.now },
  fechaResolucion: Date,
  solucion: String
}), 'reportes');

app.get('/api/equipos', async (req, res) => {
  res.json(await Equipo.find());
});

app.get('/api/usuarios', async (req, res) => {
  res.json(await Usuario.find());
});

app.get('/api/reportes', async (req, res) => {
  const filtro = req.query.estado ? { estado: req.query.estado } : {};
  const reportes = await Reporte.find(filtro)
    .populate('equipo')
    .populate('reportadoPor')
    .sort({ fechaReporte: -1 });
  res.json(reportes);
});

app.post('/api/reportes', async (req, res) => {
  try {
    const nuevo = await Reporte.create(req.body);
    res.status(201).json(nuevo);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

app.put('/api/reportes/:id', async (req, res) => {
  try {
    if (req.body.estado === 'resuelto' && !req.body.fechaResolucion) {
      req.body.fechaResolucion = new Date();
    }
    const actualizado = await Reporte.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });
    res.json(actualizado);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

app.delete('/api/reportes/:id', async (req, res) => {
  await Reporte.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
});

app.get('/api/resumen', async (req, res) => {
  const porEstado = await Reporte.aggregate([
    { $group: { _id: '$estado', total: { $sum: 1 } } }
  ]);
  const masFallan = await Reporte.aggregate([
    { $group: { _id: '$equipo', total: { $sum: 1 } } },
    { $sort: { total: -1 } },
    { $limit: 5 },
    { $lookup: { from: 'equipos', localField: '_id', foreignField: '_id', as: 'equipo' } },
    { $unwind: '$equipo' },
    { $project: { _id: 0, nombre: '$equipo.nombre', total: 1 } }
  ]);
  res.json({ porEstado, masFallan });
});
app.post('/api/equipos', async (req, res) => {
  try {
    const nuevo = await Equipo.create(req.body);
    res.status(201).json(nuevo);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

app.delete('/api/equipos/:id', async (req, res) => {
  const usado = await Reporte.exists({ equipo: req.params.id });
  if (usado) {
    return res.status(400).json({ error: 'No se puede eliminar: el equipo tiene reportes.' });
  }
  await Equipo.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
});

app.post('/api/usuarios', async (req, res) => {
  try {
    const nuevo = await Usuario.create(req.body);
    res.status(201).json(nuevo);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

app.delete('/api/usuarios/:id', async (req, res) => {
  const usado = await Reporte.exists({ reportadoPor: req.params.id });
  if (usado) {
    return res.status(400).json({ error: 'No se puede eliminar: el usuario tiene reportes.' });
  }
  await Usuario.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
});
const PORT = process.env.PORT || 3000;
mongoose.connect(process.env.MONGODB_URI)
  .then(() => {
    console.log('Conectado a MongoDB Atlas');
    app.listen(PORT, () => console.log(`Servidor en http://localhost:${PORT}`));
  })
  .catch(err => console.error('Error de conexión:', err.message));