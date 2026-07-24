// ============================================
// MARJIN - Users Routes
// ============================================
const router  = require('express').Router();
const bcrypt  = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { body, validationResult } = require('express-validator');
const { get, all, run }          = require('../db/connection');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

// GET /api/users
router.get('/', authenticateToken, requireAdmin, (req, res) => {
  const users = all('SELECT id, name, email, role, active, created_at FROM users ORDER BY role, name');
  res.json(users.map(u => ({ ...u, active: u.active === 1 })));
});

// GET /api/users/workers
router.get('/workers', authenticateToken, (req, res) => {
  const workers = all("SELECT id, name, email FROM users WHERE role = 'worker' AND active = 1 ORDER BY name");
  res.json(workers);
});

// GET /api/users/:id
router.get('/:id', authenticateToken, (req, res) => {
  const user = get('SELECT id, name, email, role, active, created_at FROM users WHERE id = ?', [req.params.id]);
  if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });
  // Workers can only see themselves
  if (req.user.role === 'worker' && req.user.id !== req.params.id) {
    return res.status(403).json({ error: 'Acceso denegado' });
  }
  res.json({ ...user, active: user.active === 1 });
});

// POST /api/users
router.post('/', authenticateToken, requireAdmin,
  body('name').trim().notEmpty(),
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 6 }),
  body('role').isIn(['admin', 'worker']),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ error: 'Datos inválidos', details: errors.array() });

    const { name, email, password, role } = req.body;
    const existing = get('SELECT id FROM users WHERE email = ?', [email]);
    if (existing) return res.status(409).json({ error: 'Ya existe un usuario con ese email' });

    const id   = uuidv4();
    const hash = bcrypt.hashSync(password, 10);
    run('INSERT INTO users (id, name, email, password_hash, role) VALUES (?, ?, ?, ?, ?)',
      [id, name, email, hash, role]);
    run("INSERT INTO audit_log (user_id, user_name, action, module) VALUES (?, ?, ?, ?)",
      [req.user.id, req.user.name, `Usuario creado: ${name} (${role})`, 'usuarios']);

    const user = get('SELECT id, name, email, role, active FROM users WHERE id = ?', [id]);
    res.status(201).json({ ...user, active: true });
  }
);

// PUT /api/users/:id
router.put('/:id', authenticateToken, requireAdmin,
  body('name').optional().trim().notEmpty(),
  body('email').optional().isEmail().normalizeEmail(),
  async (req, res) => {
    const user = get('SELECT * FROM users WHERE id = ?', [req.params.id]);
    if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });

    const { name, email, role, active, password } = req.body;

    if (email && email !== user.email) {
      const dup = get('SELECT id FROM users WHERE email = ? AND id != ?', [email, user.id]);
      if (dup) return res.status(409).json({ error: 'Email ya en uso' });
    }

    let newHash = user.password_hash;
    if (password && password.length >= 6) {
      newHash = bcrypt.hashSync(password, 10);
    }

    run(`UPDATE users SET name = ?, email = ?, role = ?, active = ?, password_hash = ? WHERE id = ?`,
      [name || user.name, email || user.email, role || user.role,
       active !== undefined ? (active ? 1 : 0) : user.active, newHash, user.id]);
    run("INSERT INTO audit_log (user_id, user_name, action, module) VALUES (?, ?, ?, ?)",
      [req.user.id, req.user.name, `Usuario editado: ${name || user.name}`, 'usuarios']);

    const updated = get('SELECT id, name, email, role, active FROM users WHERE id = ?', [user.id]);
    res.json({ ...updated, active: updated.active === 1 });
  }
);

// DELETE /api/users/:id
router.delete('/:id', authenticateToken, requireAdmin, (req, res) => {
  if (req.params.id === req.user.id) return res.status(400).json({ error: 'No puedes eliminarte a ti misma' });
  const user = get('SELECT id, name FROM users WHERE id = ?', [req.params.id]);
  if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });
  // Soft delete (deactivate)
  run('UPDATE users SET active = 0 WHERE id = ?', [user.id]);
  run("INSERT INTO audit_log (user_id, user_name, action, module) VALUES (?, ?, ?, ?)",
    [req.user.id, req.user.name, `Usuario desactivado: ${user.name}`, 'usuarios']);
  res.json({ message: 'Usuario desactivado' });
});

module.exports = router;
