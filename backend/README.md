# Marjin Backend — API REST

Sistema de gestión contable Marjin — Backend Node.js + Express + SQLite.

## Inicio Rápido

### 1. Instalar dependencias
```bash
cd backend
npm install
```

### 2. Configurar variables de entorno
El archivo `.env` ya está creado con valores por defecto:
```
PORT=3001
JWT_SECRET=marjin_super_secret_key_2025
DB_PATH=./db/marjin.sqlite
```
> ⚠️ En producción cambia `JWT_SECRET` por una cadena larga y aleatoria.

### 3. Poblar la base de datos (solo la primera vez)
```bash
npm run seed
```
Crea: admin, 3 trabajadoras, 4 clientes, 6 tareas de demo.

### 4. Iniciar el servidor
```bash
node server.js         # producción
npx nodemon server.js  # desarrollo (auto-reload)
```
O desde la raíz del proyecto: **doble clic en `iniciar-servidor.bat`**

El servidor corre en: `http://localhost:3001`

---

## Credenciales por defecto

| Usuario | Email | Contraseña | Rol |
|---|---|---|---|
| Administradora | admin@marjin.ec | admin1234 | admin |
| Ana García | ana@marjin.ec | worker123 | worker |
| María Torres | maria@marjin.ec | worker123 | worker |
| Lucia Mendoza | lucia@marjin.ec | worker123 | worker |

---

## API Endpoints

### Autenticación
| Método | Endpoint | Descripción |
|---|---|---|
| POST | `/api/auth/login` | Login → JWT token |
| GET | `/api/auth/me` | Info del usuario actual |
| POST | `/api/auth/logout` | Cerrar sesión |
| POST | `/api/auth/change-password` | Cambiar contraseña |

### Tareas
| Método | Endpoint | Descripción |
|---|---|---|
| GET | `/api/tasks` | Listar tareas (filtros: status, assignedTo, priority, search) |
| POST | `/api/tasks` | Crear tarea (admin) |
| PUT | `/api/tasks/:id` | Actualizar tarea |
| DELETE | `/api/tasks/:id` | Eliminar tarea (admin) |
| PUT | `/api/tasks/:id/pay` | Marcar como pagada (admin) |
| POST | `/api/tasks/:id/comments` | Agregar comentario |
| GET | `/api/tasks/stats/summary` | Estadísticas globales |

### Otros
- `GET/POST/PUT/DELETE /api/users` — Gestión de usuarios
- `GET/POST/PUT/DELETE /api/solicitantes` — Gestión de clientes
- `GET /api/categories` — Categorías
- `GET/POST /api/messages` — Mensajería interna
- `GET/PUT/DELETE /api/notifications` — Notificaciones
- `GET/POST /api/audit` — Registro de auditoría
- `GET/PUT /api/goals` — Metas mensuales
- `GET /api/snapshot` — Estado completo del sistema (para el frontend)
- `GET /health` — Health check

---

## Arquitectura

```
backend/
├── server.js          — Express app (entry point)
├── .env               — Variables de entorno
├── db/
│   ├── connection.js  — SQLite (sql.js, sin instalación nativa)
│   ├── schema.sql     — Esquema de base de datos
│   └── seed.js        — Datos iniciales
├── middleware/
│   └── auth.js        — JWT verification, admin guard
└── routes/
    ├── auth.js        — Autenticación
    ├── tasks.js       — CRUD tareas + comentarios
    ├── users.js       — CRUD usuarios
    └── api.js         — Resto de endpoints + snapshot
```

## Migración a PostgreSQL

Cuando necesites escalar a PostgreSQL (múltiples usuarios simultáneos, servidor):

1. `npm install pg`
2. Cambiar `connection.js` para usar el driver `pg`
3. Ejecutar el `schema.sql` en PostgreSQL (compatible)
4. Actualizar `.env` con `DATABASE_URL=postgresql://...`

El esquema SQL es compatible con PostgreSQL sin modificaciones.
