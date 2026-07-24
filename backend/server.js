// ============================================
// MARJIN - Server Principal
// Node.js + Express REST API
// ============================================

require('dotenv').config();

const express     = require('express');
const cors        = require('cors');
const helmet      = require('helmet');
const morgan      = require('morgan');
const rateLimit   = require('express-rate-limit');
const path        = require('path');
const { initDB }  = require('./db/connection');

const app  = express();
const PORT = process.env.PORT || 3001;

// ============================================
// MIDDLEWARE
// ============================================

// Security headers
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: false,
}));

// CORS — permite el frontend
const allowedOrigins = [
  process.env.FRONTEND_URL || 'http://localhost:5500',
  'http://127.0.0.1:5500',
  'http://localhost:5500',
  'http://127.0.0.1:3000',
  'http://localhost:3000',
  'null', // file:// protocol
];

app.use(cors({
  origin: (origin, cb) => {
    // Allow requests with no origin (mobile apps, file://, etc.)
    if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
    cb(null, true); // En desarrollo, permitimos todo
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
}));

// Parse JSON
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Logging
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 500,
  message: { error: 'Demasiadas peticiones. Intenta en 15 minutos.' },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api', limiter);

// Auth rate limit (stricter)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { error: 'Demasiados intentos de login. Espera 15 minutos.' },
});
app.use('/api/auth/login', authLimiter);

// ============================================
// ROUTES
// ============================================

const authRoutes = require('./routes/auth');
const taskRoutes = require('./routes/tasks');
const userRoutes = require('./routes/users');
const apiRoutes  = require('./routes/api');

app.use('/api/auth',  authRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/users', userRoutes);
app.use('/api',       apiRoutes);

// ============================================
// HEALTH CHECK
// ============================================
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    app: 'Marjin Backend',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    node: process.version,
  });
});

// ============================================
// SERVE FRONTEND (opcional, para producción)
// ============================================
// Si quieres servir el frontend desde el mismo servidor:
// app.use(express.static(path.join(__dirname, '../')));
// app.get('*', (req, res) => res.sendFile(path.join(__dirname, '../index.html')));

// ============================================
// 404 HANDLER
// ============================================
app.use((req, res) => {
  res.status(404).json({ error: `Ruta no encontrada: ${req.method} ${req.path}` });
});

// ============================================
// ERROR HANDLER
// ============================================
app.use((err, req, res, next) => {
  console.error('[Error]', err.stack || err.message);
  res.status(err.status || 500).json({
    error: process.env.NODE_ENV === 'production'
      ? 'Error interno del servidor'
      : err.message,
  });
});

// ============================================
// START SERVER
// ============================================
async function start() {
  try {
    await initDB();
    app.listen(PORT, () => {
      console.log('');
      console.log('  ╔═══════════════════════════════════════╗');
      console.log('  ║       MARJIN BACKEND v1.0.0           ║');
      console.log('  ╚═══════════════════════════════════════╝');
      console.log(`  🚀 Servidor:  http://localhost:${PORT}`);
      console.log(`  📋 Tareas:    http://localhost:${PORT}/api/tasks`);
      console.log(`  👥 Usuarios:  http://localhost:${PORT}/api/users`);
      console.log(`  💊 Health:    http://localhost:${PORT}/health`);
      console.log(`  🌍 Entorno:   ${process.env.NODE_ENV || 'development'}`);
      console.log('');
    });
  } catch (err) {
    console.error('[Server] Error al iniciar:', err.message);
    process.exit(1);
  }
}

start();
