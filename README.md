# Proyecto Backend Tenis - Docker Compose
Este proyecto es una aplicación backend con Node.js, Express y PostgreSQL que permite gestionar un catálogo de tenis con imágenes. La aplicación está dockerizada para facilitar su despliegue y desarrollo.

## Requisitos
- Docker
- Docker Compose

## Archivos principales
- `docker-compose.yml`: define los servicios backend y base de datos PostgreSQL.
- `backend/`: código fuente del backend (Express + PostgreSQL).
- `.env`: variables de entorno para configurar base de datos y puerto.
- `servidor/img`: carpeta donde se guardan las imágenes subidas.



## Variables de entorno (.env)
Ejemplo del archivo .env:

PORT=3000
DB_HOST=postgres
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=postgres
DB_NAME=tenisdb

## Levantar el entorno
Clona o descarga este repositorio.
https://github.com/Arthur-020/proyectom4.git
git@github.com:Arthur-020/proyectom4.git

Asegúrate que el archivo .env esté configurado
y tambien instalar npm install:

-PS D:\proyectom4\backend> npm install

## Construye y levanta los contenedores con:
-docker-compose up --build
## salirse , poner en pausa:
ctrl+c
## en segundo plano:
-docker-compose up -d

## La aplicación backend estará disponible en:
http://localhost:3000

## registrar:
las images para registrar puedes usarlas si se quiere del archivo: servidor, que tambien sirve como un servidor donde se guardan las imagenes de tenis registrados
 
## Detener y eliminar contenedores:
-docker-compose down

## Adinistrar Base de datos
Puedes usar clientes como pgAdmin o TablePlus para administrar la base.

## Notas
Las imágenes subidas se almacenan en la carpeta servidor/img dentro del contenedor y se mapean a la carpeta local para persistencia.

Asegúrate de tener Docker y Docker Compose instalados y funcionando correctamente.

## ojo: en caso de que nose cree de forma automatica la tabla tenis podes crearlo de forma manual en la terminal:
-docker-compose exec backend node createtb.js


