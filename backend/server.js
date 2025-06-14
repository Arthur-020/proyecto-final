
const express = require('express');
const path = require('path');
const multer = require('multer');
const { Pool } = require('pg');
const fs = require('fs');

require('dotenv').config();

const app = express();
const port = process.env.PORT || 3000;

// Pool PostgreSQL
const pool = new Pool({
  host: process.env.DB_HOST || 'postgres',
  port: process.env.DB_PORT || 5432,
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  database: process.env.DB_NAME || 'tenisdb',
});

// Multer configuración para subir imágenes a /servidor/img/
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, path.join(__dirname, 'servidor', 'img'));
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname);
    const nombreArchivo = file.fieldname + '-' + Date.now() + ext;
    cb(null, nombreArchivo);
  }
});
const upload = multer({ storage });

// Middlewares
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use('/servidor', express.static(path.join(__dirname, 'servidor')));

// Rutas

// Lista tenis
app.get('/', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM tenis ORDER BY fecha_publicacion DESC');
    res.render('tenis', { tenis: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).send('Error al consultar la base de datos');
  }
});

// Muestra formulario registro
app.get('/registro', (req, res) => {
  res.render('registro');
});

// Guarda nuevo tenis con imagen
app.post('/registro', upload.single('imagen'), async (req, res) => {
  const { marca, modelo, talla, estado, precio, descripcion } = req.body;
  let imagen_url = '';

  if (req.file) {
    imagen_url = '/servidor/img/' + req.file.filename;
  }

  try {
    await pool.query(
      `INSERT INTO tenis (marca, modelo, talla, estado, precio, descripcion, imagen_url, fecha_publicacion) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())`,
      [marca, modelo, talla, estado, precio, descripcion, imagen_url]
    );
    res.redirect('/');
  } catch (err) {
    console.error(err);
    res.status(500).send('Error al registrar tenis');
  }
});

// Muestra formulario editar
app.get('/editar/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query('SELECT * FROM tenis WHERE id = $1', [id]);
    if (result.rows.length === 0) {
      return res.status(404).send('Tenis no encontrado');
    }
    res.render('editar', { tenis: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).send('Error al consultar tenis');
  }
});

// Guarda edita posible nueva imagen
app.post('/editar/:id', upload.single('imagen'), async (req, res) => {
  const { id } = req.params;
  const { marca, modelo, talla, estado, precio, descripcion } = req.body;
  let imagen_url = '';

  if (req.file) {
    imagen_url = '/servidor/img/' + req.file.filename;
  } else {
    // Mantiene imagen anterior si no se subió nueva
    try {
      const old = await pool.query('SELECT imagen_url FROM tenis WHERE id = $1', [id]);
      if (old.rows.length > 0) {
        imagen_url = old.rows[0].imagen_url;
      }
    } catch (err) {
      console.error(err);
    }
  }

  try {
    await pool.query(
      `UPDATE tenis SET marca=$1, modelo=$2, talla=$3, estado=$4, precio=$5, descripcion=$6, imagen_url=$7 WHERE id=$8`,
      [marca, modelo, talla, estado, precio, descripcion, imagen_url, id]
    );
    res.redirect('/');
  } catch (err) {
    console.error(err);
    res.status(500).send('Error al actualizar tenis');
  }
});

app.post('/eliminar-tenis/:id', async (req, res) => {
  const { id } = req.params;

  try {
    // Primero  la URL de la imagen
    const result = await pool.query('SELECT imagen_url FROM tenis WHERE id = $1', [id]);

    if (result.rows.length === 0) {
      return res.status(404).send('Tenis no encontrado');
    }

    const imagen_url = result.rows[0].imagen_url;

    //  elimina el tenis de la base de datos
    await pool.query('DELETE FROM tenis WHERE id = $1', [id]);

    // Si hay imagen, elimínala del sistema de archivos
    if (imagen_url) {
      const rutaImagen = path.join(__dirname, imagen_url);
      fs.unlink(rutaImagen, (err) => {
        if (err) {
          console.error('Error al eliminar la imagen:', err);
        } else {
          console.log('Imagen eliminada:', rutaImagen);
        }
      });
    }

    res.redirect('/');
  } catch (err) {
    console.error(err);
    res.status(500).send('Error al eliminar tenis');
  }
});


// Iniciar servidor
app.listen(port, () => {
  console.log(`Servidor escuchando en http://localhost:${port}`);
});
