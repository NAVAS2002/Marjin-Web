// ============================================
// MARJIN - Remaining Routes
// solicitantes, categories, messages,
// notifications, audit, goals, snapshot
// ============================================

const router  = require('express').Router();
const { v4: uuidv4 } = require('uuid');
const { body, validationResult } = require('express-validator');
const { get, all, run }          = require('../db/connection');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

// ==========================
// SOLICITANTES
// ==========================
router.get('/solicitantes', authenticateToken, (req, res) => {
  const rows = all('SELECT * FROM solicitantes ORDER BY nombre');
  res.json(rows);
});

router.get('/solicitantes/:id', authenticateToken, (req, res) => {
  const s = get('SELECT * FROM solicitantes WHERE id = ?', [req.params.id]);
  if (!s) return res.status(404).json({ error: 'Solicitante no encontrado' });
  res.json(s);
});

router.post('/solicitantes', authenticateToken, requireAdmin,
  body('nombre').trim().notEmpty(),
  (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ error: 'Nombre requerido' });
    const { nombre, email, telefono, ruc, cedula, empresa, notas } = req.body;
    const id = uuidv4();
    run('INSERT INTO solicitantes (id, nombre, email, telefono, ruc, cedula, empresa, notas) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [id, nombre, email || null, telefono || null, ruc || null, cedula || null, empresa || null, notas || null]);
    run("INSERT INTO audit_log (user_id, user_name, action, module) VALUES (?, ?, ?, ?)",
      [req.user.id, req.user.name, `Solicitante creado: ${nombre}`, 'solicitantes']);
    res.status(201).json(get('SELECT * FROM solicitantes WHERE id = ?', [id]));
  }
);

router.put('/solicitantes/:id', authenticateToken, requireAdmin, (req, res) => {
  const s = get('SELECT * FROM solicitantes WHERE id = ?', [req.params.id]);
  if (!s) return res.status(404).json({ error: 'No encontrado' });
  const { nombre, email, telefono, ruc, cedula, empresa, notas } = req.body;
  run('UPDATE solicitantes SET nombre=?, email=?, telefono=?, ruc=?, cedula=?, empresa=?, notas=? WHERE id=?',
    [nombre||s.nombre, email||s.email, telefono||s.telefono, ruc||s.ruc,
     cedula||s.cedula, empresa||s.empresa, notas||s.notas, s.id]);
  res.json(get('SELECT * FROM solicitantes WHERE id = ?', [s.id]));
});

router.delete('/solicitantes/:id', authenticateToken, requireAdmin, (req, res) => {
  const s = get('SELECT id, nombre FROM solicitantes WHERE id = ?', [req.params.id]);
  if (!s) return res.status(404).json({ error: 'No encontrado' });
  run('DELETE FROM solicitantes WHERE id = ?', [s.id]);
  run("INSERT INTO audit_log (user_id, user_name, action, module) VALUES (?, ?, ?, ?)",
    [req.user.id, req.user.name, `Solicitante eliminado: ${s.nombre}`, 'solicitantes']);
  res.json({ message: 'Eliminado', id: s.id });
});

// ==========================
// CATEGORIES
// ==========================
router.get('/categories', authenticateToken, (req, res) => {
  res.json(all('SELECT * FROM categories ORDER BY name'));
});

router.post('/categories', authenticateToken, requireAdmin,
  body('name').trim().notEmpty(),
  (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ error: 'Nombre requerido' });
    const id = uuidv4();
    const { name, icon, color } = req.body;
    run('INSERT INTO categories (id, name, icon, color) VALUES (?, ?, ?, ?)',
      [id, name, icon||'📋', color||'#29B6F6']);
    res.status(201).json(get('SELECT * FROM categories WHERE id = ?', [id]));
  }
);

router.delete('/categories/:id', authenticateToken, requireAdmin, (req, res) => {
  run('DELETE FROM categories WHERE id = ?', [req.params.id]);
  res.json({ message: 'Categoría eliminada' });
});

// ==========================
// MESSAGES
// ==========================
router.get('/messages', authenticateToken, (req, res) => {
  const userId = req.user.id;
  // Get conversations: messages where user is sender or receiver
  const msgs = all(
    `SELECT m.*, u1.name as from_name, u1.role as from_role, u2.name as to_name
     FROM messages m
     JOIN users u1 ON m.from_id = u1.id
     JOIN users u2 ON m.to_id = u2.id
     WHERE m.from_id = ? OR m.to_id = ?
     ORDER BY m.created_at ASC`,
    [userId, userId]
  );
  res.json(msgs.map(m => ({ ...m, read: m.read === 1 })));
});

router.post('/messages', authenticateToken,
  body('text').trim().notEmpty(),
  body('toId').notEmpty(),
  (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ error: 'Mensaje vacío o destinatario inválido' });
    const { toId, text } = req.body;
    const id  = uuidv4();
    const now = new Date().toISOString();
    run('INSERT INTO messages (id, from_id, to_id, text, created_at) VALUES (?, ?, ?, ?, ?)',
      [id, req.user.id, toId, text, now]);

    // Create notification for recipient
    const notifId = uuidv4();
    run('INSERT INTO notifications (id, user_id, type, message, created_at) VALUES (?, ?, ?, ?, ?)',
      [notifId, toId, 'mensaje', `Nuevo mensaje de ${req.user.name}: "${text.slice(0,60)}"`, now]);

    const msg = get(
      `SELECT m.*, u.name as from_name FROM messages m JOIN users u ON m.from_id = u.id WHERE m.id = ?`, [id]);
    res.status(201).json({ ...msg, read: false });
  }
);

router.put('/messages/:id/read', authenticateToken, (req, res) => {
  run('UPDATE messages SET read = 1 WHERE id = ? AND to_id = ?', [req.params.id, req.user.id]);
  res.json({ message: 'Marcado como leído' });
});

router.get('/messages/unread-count', authenticateToken, (req, res) => {
  const row = get('SELECT COUNT(*) as count FROM messages WHERE to_id = ? AND read = 0', [req.user.id]);
  res.json({ count: row?.count || 0 });
});

// ==========================
// NOTIFICATIONS
// ==========================
router.get('/notifications', authenticateToken, (req, res) => {
  const userId = req.user.id;
  // Admin sees all; workers see their own
  const rows = req.user.role === 'admin'
    ? all('SELECT * FROM notifications ORDER BY created_at DESC LIMIT 100')
    : all('SELECT * FROM notifications WHERE user_id = ? OR user_id IS NULL ORDER BY created_at DESC LIMIT 50', [userId]);
  res.json(rows.map(n => ({ ...n, read: n.read === 1 })));
});

router.put('/notifications/read-all', authenticateToken, (req, res) => {
  run('UPDATE notifications SET read = 1 WHERE user_id = ? OR user_id IS NULL', [req.user.id]);
  res.json({ message: 'Todas marcadas como leídas' });
});

router.delete('/notifications', authenticateToken, requireAdmin, (req, res) => {
  run('DELETE FROM notifications');
  res.json({ message: 'Historial limpiado' });
});

// ==========================
// AUDIT LOG
// ==========================
router.get('/audit', authenticateToken, requireAdmin, (req, res) => {
  const { limit = 100, module: mod } = req.query;
  let sql = 'SELECT * FROM audit_log WHERE 1=1';
  const params = [];
  if (mod) { sql += ' AND module = ?'; params.push(mod); }
  sql += ` ORDER BY ts DESC LIMIT ?`;
  params.push(parseInt(limit) || 100);
  res.json(all(sql, params));
});

router.post('/audit', authenticateToken, (req, res) => {
  const { action, module: mod } = req.body;
  if (!action) return res.status(400).json({ error: 'Acción requerida' });
  run("INSERT INTO audit_log (user_id, user_name, action, module) VALUES (?, ?, ?, ?)",
    [req.user.id, req.user.name, action, mod || 'general']);
  res.status(201).json({ message: 'Registrado' });
});

// ==========================
// GOALS / METAS
// ==========================
router.get('/goals', authenticateToken, (req, res) => {
  let g = get('SELECT * FROM goals WHERE id = 1');
  if (!g) {
    run('INSERT INTO goals (id, tasks_monthly, revenue_monthly, completion_rate) VALUES (1, 10, 500, 85)');
    g = get('SELECT * FROM goals WHERE id = 1');
  }
  res.json(g);
});

router.put('/goals', authenticateToken, requireAdmin, (req, res) => {
  const { tasksMonthly, revenueMonthly, completionRate } = req.body;
  const now = new Date().toISOString();
  run('UPDATE goals SET tasks_monthly = ?, revenue_monthly = ?, completion_rate = ?, updated_at = ? WHERE id = 1',
    [tasksMonthly || 10, revenueMonthly || 500, completionRate || 85, now]);
  run("INSERT INTO audit_log (user_id, user_name, action, module) VALUES (?, ?, ?, ?)",
    [req.user.id, req.user.name, 'Metas mensuales actualizadas', 'configuracion']);
  res.json(get('SELECT * FROM goals WHERE id = 1'));
});

// ==========================
// SNAPSHOT - Para compatibilidad con frontend actual
// Devuelve todo el estado del sistema en un solo objeto
// ==========================
router.get('/snapshot', authenticateToken, (req, res) => {
  try {
    const userId = req.user.id;
    const isAdmin = req.user.role === 'admin';

    const tasks = isAdmin
      ? all('SELECT * FROM tasks ORDER BY created_at DESC')
      : all('SELECT * FROM tasks WHERE assigned_to = ? ORDER BY created_at DESC', [userId]);

    // Enrich tasks with comments
    const enrichedTasks = tasks.map(t => ({
      ...t,
      payment: parseFloat(t.payment) || 0,
      paid: t.paid === 1,
      progress: parseInt(t.progress) || 0,
      comments: all(
        `SELECT c.*, u.name as author_name, u.role as author_role
         FROM comments c JOIN users u ON c.author_id = u.id
         WHERE c.task_id = ? ORDER BY c.created_at ASC`,
        [t.id]
      )
    }));

    const users = isAdmin
      ? all('SELECT id, name, email, role FROM users WHERE active = 1')
      : [get('SELECT id, name, email, role FROM users WHERE id = ?', [userId])].filter(Boolean);

    const solicitantes = all('SELECT * FROM solicitantes ORDER BY nombre');
    const categories   = all('SELECT * FROM categories ORDER BY name');
    const goals        = get('SELECT * FROM goals WHERE id = 1') || {};
    const messages     = all(
      `SELECT m.*, u.name as from_name FROM messages m JOIN users u ON m.from_id = u.id
       WHERE m.from_id = ? OR m.to_id = ? ORDER BY m.created_at ASC`,
      [userId, userId]
    ).map(m => ({ ...m, read: m.read === 1 }));

    const notifications = isAdmin
      ? all('SELECT * FROM notifications ORDER BY created_at DESC LIMIT 100')
      : all('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50', [userId]);

    const audit = isAdmin
      ? all('SELECT * FROM audit_log ORDER BY ts DESC LIMIT 200')
      : [];

    res.json({
      tasks: enrichedTasks,
      users,
      solicitantes,
      categories,
      goals: {
        tasksMonthly:   goals.tasks_monthly   || 10,
        revenueMonthly: goals.revenue_monthly || 500,
        completionRate: goals.completion_rate || 85,
      },
      messages,
      notifications: notifications.map(n => ({ ...n, read: n.read === 1 })),
      audit,
    });
  } catch (err) {
    console.error('[Snapshot] Error:', err.message);
    res.status(500).json({ error: 'Error al obtener estado del sistema' });
  }
});

module.exports = router;
