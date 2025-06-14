const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  database: process.env.DB_NAME || 'tenisdb',
});

const crearTabla = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS tenis (
        id SERIAL PRIMARY KEY,
        marca TEXT NOT NULL,
        modelo TEXT NOT NULL,
        talla TEXT,
        estado TEXT,
        precio NUMERIC,
        descripcion TEXT,
        imagen_url TEXT,
        fecha_publicacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log("Tabla 'tenis' creada correctamente.");
  } catch (err) {
    console.error("Error creando la tabla:", err);
  } finally {
    await pool.end();
  }
};

crearTabla();
