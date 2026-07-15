# Pulso

Pulso es una aplicación web para crear, organizar y completar tareas. Está desarrollada con HTML, CSS y JavaScript en el frontend, Node.js y Express en el backend, y PostgreSQL como base de datos.

## Características

- Crear tareas.
- Consultar tareas.
- Editar tareas.
- Marcar tareas como completadas.
- Reabrir tareas completadas.
- Asignar prioridades.
- Agregar fechas límite.
- Organizar mediante categorías.
- Marcar tareas importantes.
- Buscar y filtrar tareas.
- Consultar la sección Mi día.
- Desactivar y restaurar registros mediante eliminación lógica.
- Ver un resumen básico de productividad.

## Tecnologías

- HTML: estructura de la interfaz.
- CSS: diseño visual.
- JavaScript: interacción del frontend.
- Fetch API: comunicación con el backend.
- Node.js: ejecución del backend.
- Express: creación de la API REST.
- PostgreSQL: almacenamiento de los datos.
- `pg`: conexión entre Node.js y PostgreSQL.

## Arquitectura

```text
Frontend  API REST con Express  PostgreSQL
```

El frontend muestra la interfaz y envía solicitudes HTTP. Express recibe esas solicitudes, valida los datos y ejecuta la lógica de la aplicación. PostgreSQL almacena las tareas y categorías.

## Estructura del proyecto

```text
pulso/
  frontend/
    index.html
    styles.css
    app.js
  backend/
    src/
      controllers/
        categoriasController.js
        tareasController.js
      routes/
        categoriasRoutes.js
        tareasRoutes.js
      database.js
      app.js
      server.js
    .env.example
    package.json
    package-lock.json
  database/
    database.sql
    seed.sql
    remove-en-progreso.sql
  .gitignore
  README.md
```

## Modelo de base de datos

La base de datos usa dos tablas principales:

- `categorias`
- `tareas`

Una categoría puede estar asociada con varias tareas. Una tarea puede tener una categoría o quedar sin categoría.

Campos importantes de `tareas`:

- `estado`: indica si la tarea está `PENDIENTE` o `COMPLETADA`.
- `activo`: indica si el registro está disponible o fue desactivado.
- `fecha_completada`: registra cuándo se completó la tarea.
- `fecha_limite`: indica cuándo debe realizarse.
- `prioridad`: puede ser `BAJA`, `MEDIA` o `ALTA`.

Completar una tarea no la desactiva. La eliminación lógica cambia `activo` a `FALSE`. La interfaz no elimina físicamente los registros.

## Requisitos

- Node.js.
- npm.
- PostgreSQL.
- Un navegador web moderno.

## Instalación

### 1. Clonar el repositorio

```bash
git clone https://github.com/BanBalam/pulso-task-manager.git
cd pulso-task-manager
```

Sustituye `URL_DEL_REPOSITORIO` por la URL del repositorio publicado.

### 2. Crear la base de datos

Crea la base de datos en PostgreSQL:

```sql
CREATE DATABASE pulso_db;
```

Luego ejecuta el esquema y los datos iniciales desde la carpeta raíz del proyecto:

```bash
psql -U postgres -d pulso_db -f database/database.sql
psql -U postgres -d pulso_db -f database/seed.sql
```

También puedes ejecutar esos archivos desde pgAdmin o DBeaver.

Si tienes una base creada antes de esta versión, ejecuta este script una sola vez:

```bash
psql -U postgres -d pulso_db -f database/remove-en-progreso.sql
```

### 3. Configurar el backend

```bash
cd backend
npm install
```

Copia el archivo de ejemplo de variables de entorno.

En Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

En Linux, macOS o Git Bash:

```bash
cp .env.example .env
```

Edita `backend/.env` y coloca tus credenciales locales de PostgreSQL. No subas ese archivo al repositorio.

### 4. Iniciar el backend

Desde `backend/`:

```bash
npm run dev
```

La API queda disponible en:

```text
http://localhost:3000
```

También puedes iniciar el servidor sin recarga automática:

```bash
npm start
```

### 5. Abrir el frontend

Abre este archivo en el navegador:

```text
frontend/index.html
```

El frontend usa Fetch API para comunicarse con `http://localhost:3000/api`, por lo que el backend debe estar iniciado.

## Endpoints

### Tareas

| Método | Ruta | Función |
| --- | --- | --- |
| GET | `/api/tareas` | Lista tareas activas. Permite filtros por estado, prioridad, categoría, búsqueda, vencidas y orden. |
| GET | `/api/tareas/:id` | Obtiene una tarea activa por id. |
| POST | `/api/tareas` | Crea una tarea. Toda tarea nueva inicia como `PENDIENTE`. |
| PUT | `/api/tareas/:id` | Edita una tarea activa. |
| PATCH | `/api/tareas/:id/estado` | Cambia el estado a `PENDIENTE` o `COMPLETADA`. |
| PATCH | `/api/tareas/:id/desactivar` | Desactiva una tarea mediante eliminación lógica. |
| PATCH | `/api/tareas/:id/restaurar` | Restaura una tarea inactiva. |

### Categorías

| Método | Ruta | Función |
| --- | --- | --- |
| GET | `/api/categorias` | Lista categorías activas. Permite `activo=false` para listar inactivas. |
| POST | `/api/categorias` | Crea una categoría. |
| PUT | `/api/categorias/:id` | Edita una categoría activa. |
| PATCH | `/api/categorias/:id/desactivar` | Desactiva una categoría mediante eliminación lógica. |
| PATCH | `/api/categorias/:id/restaurar` | Restaura una categoría inactiva. |

### Resumen y Mi día

| Método | Ruta | Función |
| --- | --- | --- |
| GET | `/api/resumen` | Devuelve total de tareas activas, pendientes, completadas, vencidas y porcentaje completado. |
| GET | `/api/mi-dia` | Devuelve tareas pendientes relevantes para hoy, vencidas, importantes y de prioridad alta. |
| GET | `/api/salud` | Comprueba que la API está activa. |

## Flujo para completar una tarea

1. El usuario presiona `Marcar como completada`.
2. El frontend envía una petición `PATCH` a `/api/tareas/:id/estado`.
3. El backend cambia `estado` a `COMPLETADA`.
4. PostgreSQL guarda `fecha_completada` con la fecha y hora actual.
5. La interfaz actualiza la lista y el resumen.

Cuando el usuario presiona `Marcar como pendiente`, el backend cambia `estado` a `PENDIENTE` y deja `fecha_completada` en `NULL`.

## Eliminación lógica

Pulso usa el campo `activo` para ocultar registros sin eliminarlos físicamente. Esto conserva la información y evita inconsistencias con relaciones existentes.

Ejemplo para desactivar una tarea:

```sql
UPDATE tareas
SET activo = FALSE
WHERE id = $1;
```

Para restaurarla, la aplicación cambia `activo` a `TRUE`.

## Capturas de pantalla

No hay capturas incluidas en el repositorio. Puedes agregarlas más adelante en una carpeta como `docs/` o `screenshots/` si no contienen información personal.

## Autor

Proyecto desarrollado como demostración de una aplicación web full stack.