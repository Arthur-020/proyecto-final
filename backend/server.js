const express = require('express');
const multer = require('multer');
const path = require('path');
const { Pool } = require('pg');
require('dotenv').config();

const app = express();
const port = process.env.PORT || 3000;

// Conexión a PostgreSQL
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  database: process.env.DB_NAME || 'inventario_ina',
});

// Middleware y configuración
app.set('view engine', 'ejs');
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'servidor')));

// Multer: configuración para subir imágenes
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'servidor/imagenes'),
  filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage });

// ======= RUTAS =======

// Menú principal
app.get('/', (req, res) => {
  res.render('menu');
});

// Inventario: mostrar todos los componentes
app.get('/inventario', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT c.id, c.nombre, c.descripcion, c.cantidad, c.estado, c.imagen,
             cat.nombre AS tipo_nombre,
             ubi.nombre AS ubicacion_nombre
      FROM componentes c
      LEFT JOIN categorias cat ON c.tipo = cat.id
      LEFT JOIN ubicaciones ubi ON c.ubicacion = ubi.id
      ORDER BY c.id;
    `);
    res.render('inventario', { componentes: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).send('Error al cargar inventario');
  }
});

// Formulario registro (GET)
app.get('/registro', async (req, res) => {
  try {
    const categorias = await pool.query('SELECT * FROM categorias ORDER BY nombre');
    const ubicaciones = await pool.query('SELECT * FROM ubicaciones ORDER BY nombre');
    res.render('registro', { categorias: categorias.rows, ubicaciones: ubicaciones.rows });
  } catch (err) {
    console.error(err);
    res.status(500).send('Error al cargar formulario de registro');
  }
});

// Registro componente (POST)
app.post('/agregar', upload.single('imagen'), async (req, res) => {
  const { nombre, descripcion, cantidad, tipo, ubicacion, estado } = req.body;
  const imagen = req.file ? req.file.filename : null;

  try {
    await pool.query(
      `INSERT INTO componentes (nombre, descripcion, cantidad, tipo, ubicacion, estado, imagen)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [nombre, descripcion, cantidad, tipo, ubicacion, estado, imagen]
    );
    res.redirect('/inventario');
  } catch (err) {
    console.error(err);
    res.status(500).send('Error al guardar componente');
  }
});

// Editar componente (GET)
app.get('/editar/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const compRes = await pool.query('SELECT * FROM componentes WHERE id = $1', [id]);
    const categorias = await pool.query('SELECT * FROM categorias ORDER BY nombre');
    const ubicaciones = await pool.query('SELECT * FROM ubicaciones ORDER BY nombre');

    if (compRes.rows.length === 0) return res.status(404).send('Componente no encontrado');

    res.render('editar', { 
      componente: compRes.rows[0], 
      categorias: categorias.rows, 
      ubicaciones: ubicaciones.rows 
    });
  } catch (err) {
    console.error(err);
    res.status(500).send('Error al cargar componente');
  }
});

// Editar componente (POST)
app.post('/editar/:id', upload.single('imagen'), async (req, res) => {
  const id = req.params.id;
  const { nombre, descripcion, cantidad, tipo, ubicacion, estado } = req.body;

  let query, params;
  if (req.file) {
    const imagen = req.file.filename;
    query = `UPDATE componentes SET nombre=$1, descripcion=$2, cantidad=$3, tipo=$4, ubicacion=$5, estado=$6, imagen=$7 WHERE id=$8`;
    params = [nombre, descripcion, cantidad, tipo, ubicacion, estado, imagen, id];
  } else {
    query = `UPDATE componentes SET nombre=$1, descripcion=$2, cantidad=$3, tipo=$4, ubicacion=$5, estado=$6 WHERE id=$7`;
    params = [nombre, descripcion, cantidad, tipo, ubicacion, estado, id];
  }

  try {
    await pool.query(query, params);
    res.redirect('/inventario');
  } catch (err) {
    console.error(err);
    res.status(500).send('Error al actualizar componente');
  }
});

// Eliminar componente
app.get('/eliminar/:id', async (req, res) => {
  try {
    const id = req.params.id;
    await pool.query('DELETE FROM componentes WHERE id = $1', [id]);
    res.redirect('/inventario');
  } catch (err) {
    console.error(err);
    res.status(500).send('Error al eliminar componente');
  }
});

// Ruta unificada para mostrar categorías y ubicaciones
app.get('/categorias_ubicaciones', async (req, res) => {
  try {
    const categorias = await pool.query('SELECT * FROM categorias ORDER BY nombre');
    const ubicaciones = await pool.query('SELECT * FROM ubicaciones ORDER BY nombre');
    res.render('categorias_ubicaciones', { categorias: categorias.rows, ubicaciones: ubicaciones.rows });
  } catch (err) {
    console.error(err);
    res.status(500).send('Error al cargar categorías y ubicaciones');
  }
});

// Agregar categoría
app.post('/categorias_ubicaciones/categorias', async (req, res) => {
  try {
    const { nombre } = req.body;
    await pool.query('INSERT INTO categorias (nombre) VALUES ($1)', [nombre]);
    res.redirect('/categorias_ubicaciones');
  } catch (err) {
    console.error(err);
    res.status(500).send('Error al crear categoría');
  }
});

// Agregar ubicación
app.post('/categorias_ubicaciones/ubicaciones', async (req, res) => {
  try {
    const { nombre } = req.body;
    await pool.query('INSERT INTO ubicaciones (nombre) VALUES ($1)', [nombre]);
    res.redirect('/categorias_ubicaciones');
  } catch (err) {
    console.error(err);
    res.status(500).send('Error al crear ubicación');
  }
});

// Eliminar categoría
app.post('/categorias_ubicaciones/categorias/eliminar/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM categorias WHERE id = $1', [id]);
    res.redirect('/categorias_ubicaciones');
  } catch (err) {
    console.error(err);
    res.status(500).send('Error al eliminar categoría');
  }
});

// Eliminar ubicación
app.post('/categorias_ubicaciones/ubicaciones/eliminar/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM ubicaciones WHERE id = $1', [id]);
    res.redirect('/categorias_ubicaciones');
  } catch (err) {
    console.error(err);
    res.status(500).send('Error al eliminar ubicación');
  }
});


// Historial movimientos: listado y registro
app.get('/historial', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT h.*, c.nombre AS componente_nombre 
      FROM historial h 
      JOIN componentes c ON h.componente_id = c.id
      ORDER BY h.fecha DESC
    `);
    res.render('historial', { movimientos: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).send('Error al cargar historial');
  }
});

app.post('/historial', async (req, res) => {
  try {
    let { componente_id, movimiento, cantidad, persona, observaciones } = req.body;
    cantidad = parseInt(cantidad);

    await pool.query(
      `INSERT INTO historial (componente_id, movimiento, cantidad, persona, observaciones) 
       VALUES ($1, $2, $3, $4, $5)`,
      [componente_id, movimiento, cantidad, persona, observaciones]
    );

    if (movimiento === 'ingreso' || movimiento === 'devolución') {
      await pool.query(
        'UPDATE componentes SET cantidad = cantidad + $1 WHERE id = $2',
        [cantidad, componente_id]
      );
    } else if (movimiento === 'salida' || movimiento === 'préstamo') {
      await pool.query(
        'UPDATE componentes SET cantidad = cantidad - $1 WHERE id = $2',
        [cantidad, componente_id]
      );
    }

    res.redirect('/historial');
  } catch (err) {
    console.error(err);
    res.status(500).send('Error al registrar movimiento');
  }
});

// Iniciar servidor
app.listen(port, () => {
  console.log(`Servidor corriendo en http://localhost:${port}`);
});
