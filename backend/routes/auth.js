// ============================================
// MARJIN - Auth Routes
// POST /api/auth/login
// GET  /api/auth/me
// POST /api/auth/logout
// ============================================

const router  = require('express').Router();
const bcrypt  = require('bcryptjs');
const jwt     = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const { get, run }               = require('../db/connection');
const { authenticateToken }      = require('../middleware/auth');

// ---- POST /api/auth/login ----
router.post('/login',
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 4 }),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: 'Datos inválidos', details: errors.array() });
    }

    const { email, password } = req.body;

    try {
      const user = get(
        'SELECT id, name, email, password_hash, role, active FROM users WHERE email = ?',
        [email]
      );

      if (!user) {
        return res.status(401).json({ error: 'Credenciales incorrectas' });
      }

      if (!user.active) {
        return res.status(401).json({ error: 'Cuenta desactivada. Contacta a la administradora.' });
      }

      const validPassword = await bcrypt.compare(password, user.password_hash);
      if (!validPassword) {
        return res.status(401).json({ error: 'Credenciales incorrectas' });
      }

      // Generate JWT
      const payload = { id: user.id, email: user.email, role: user.role, name: user.name };
      const token   = jwt.sign(payload, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN || '7d'
      });

      // Audit log
      run("INSERT INTO audit_log (user_id, user_name, action, module) VALUES (?, ?, ?, ?)",
        [user.id, user.name, `Inicio de sesión: ${user.email}`, 'auth']);

      res.json({
        token,
        user: { id: user.id, name: user.name, email: user.email, role: user.role }
      });

    } catch (err) {
      console.error('[Auth] Login error:', err.message);
      res.status(500).json({ error: 'Error interno del servidor' });
    }
  }
);

// ---- GET /api/auth/me ----
router.get('/me', authenticateToken, (req, res) => {
  const user = get('SELECT id, name, email, role, created_at FROM users WHERE id = ?', [req.user.id]);
  if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });
  res.json(user);
});

// ---- POST /api/auth/logout ----
router.post('/logout', authenticateToken, (req, res) => {
  run("INSERT INTO audit_log (user_id, user_name, action, module) VALUES (?, ?, ?, ?)",
    [req.user.id, req.user.name, 'Cierre de sesión', 'auth']);
  res.json({ message: 'Sesión cerrada correctamente' });
});

// ---- POST /api/auth/change-password ----
router.post('/change-password',
  authenticateToken,
  body('currentPassword').isLength({ min: 4 }),
  body('newPassword').isLength({ min: 6 }),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ error: 'Datos inválidos' });

    const { currentPassword, newPassword } = req.body;
    const user = get('SELECT password_hash FROM users WHERE id = ?', [req.user.id]);
    if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });

    const valid = await bcrypt.compare(currentPassword, user.password_hash);
    if (!valid) return res.status(401).json({ error: 'Contraseña actual incorrecta' });

    const newHash = bcrypt.hashSync(newPassword, 10);
    run('UPDATE users SET password_hash = ? WHERE id = ?', [newHash, req.user.id]);
    run("INSERT INTO audit_log (user_id, user_name, action, module) VALUES (?, ?, ?, ?)",
      [req.user.id, req.user.name, 'Contraseña cambiada', 'usuarios']);

    res.json({ message: 'Contraseña actualizada correctamente' });
  }
);

module.exports = router;
