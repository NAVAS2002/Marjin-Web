// ============================================
// MARJIN - Tasks Routes (CRUD completo)
// ============================================

const router = require('express').Router();
const { v4: uuidv4 } = require('uuid');
const { body, validationResult } = require('express-validator');
const { get, all, run }          = require('../db/connection');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

// Helper: enrich task with related data
function enrichTask(t) {
  if (!t) return null;
  t.payment  = parseFloat(t.payment) || 0;
  t.paid     = t.paid === 1;
  t.progress = parseInt(t.progress) || 0;
  // Load comments
  t.comments = all(
    `SELECT c.id, c.task_id, c.author_id, c.text, c.created_at,
            u.name as author_name, u.role as author_role
     FROM comments c JOIN users u ON c.author_id = u.id
     WHERE c.task_id = ? ORDER BY c.created_at ASC`,
    [t.id]
  );
  return t;
}

// ---- GET /api/tasks ----
router.get('/', authenticateToken, (req, res) => {
  try {
    const { status, assignedTo, priority, search } = req.query;
    let sql    = `SELECT t.*, u.name as assigned_name, c.name as category_name, c.icon as category_icon,
                         s.nombre as solicitante_nombre
                  FROM tasks t
                  LEFT JOIN users u ON t.assigned_to = u.id
                  LEFT JOIN categories c ON t.category_id = c.id
                  LEFT JOIN solicitantes s ON t.solicitante_id = s.id
                  WHERE 1=1`;
    const params = [];

    // Workers only see their own tasks
    if (req.user.role === 'worker') {
      sql += ' AND t.assigned_to = ?'; params.push(req.user.id);
    } else if (assignedTo) {
      sql += ' AND t.assigned_to = ?'; params.push(assignedTo);
    }

    if (status)   { sql += ' AND t.status = ?';   params.push(status); }
    if (priority) { sql += ' AND t.priority = ?';  params.push(priority); }
    if (search)   { sql += ' AND t.title LIKE ?';  params.push(`%${search}%`); }

    sql += ' ORDER BY t.created_at DESC';

    const tasks = all(sql, params).map(enrichTask);
    res.json(tasks);
  } catch (err) {
    console.error('[Tasks] GET error:', err.message);
    res.status(500).json({ error: 'Error al obtener tareas' });
  }
});

// ---- GET /api/tasks/:id ----
router.get('/:id', authenticateToken, (req, res) => {
  try {
    const task = get(`SELECT t.*, u.name as assigned_name FROM tasks t
                      LEFT JOIN users u ON t.assigned_to = u.id
                      WHERE t.id = ?`, [req.params.id]);
    if (!task) return res.status(404).json({ error: 'Tarea no encontrada' });
    // Workers can only view their own tasks
    if (req.user.role === 'worker' && task.assigned_to !== req.user.id) {
      return res.status(403).json({ error: 'Acceso denegado' });
    }
    res.json(enrichTask(task));
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener tarea' });
  }
});

// ---- POST /api/tasks ----
router.post('/',
  authenticateToken, requireAdmin,
  body('title').trim().notEmpty().isLength({ max: 200 }),
  body('dueDate').notEmpty(),
  body('payment').isFloat({ min: 0 }),
  (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ error: 'Datos inválidos', details: errors.array() });

    try {
      const id  = uuidv4();
      const now = new Date().toISOString();
      const { title, description, assignedTo, status, priority, payment,
              dueDate, categoryId, solicitanteId } = req.body;

      run(`INSERT INTO tasks (id, title, description, assigned_to, status, priority, payment,
           due_date, category_id, solicitante_id, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, title, description || null, assignedTo || null,
         status || 'pendiente', priority || 'media', payment || 0,
         dueDate, categoryId || null, solicitanteId || null, now, now]);

      run("INSERT INTO audit_log (user_id, user_name, action, module) VALUES (?, ?, ?, ?)",
        [req.user.id, req.user.name, `Tarea creada: "${title}"`, 'tareas']);

      const task = get('SELECT * FROM tasks WHERE id = ?', [id]);
      res.status(201).json(enrichTask(task));
    } catch (err) {
      console.error('[Tasks] POST error:', err.message);
      res.status(500).json({ error: 'Error al crear tarea' });
    }
  }
);

// ---- PUT /api/tasks/:id ----
router.put('/:id', authenticateToken, (req, res) => {
  try {
    const task = get('SELECT * FROM tasks WHERE id = ?', [req.params.id]);
    if (!task) return res.status(404).json({ error: 'Tarea no encontrada' });

    // Workers can only update their own tasks (progress/status)
    if (req.user.role === 'worker') {
      if (task.assigned_to !== req.user.id) return res.status(403).json({ error: 'Acceso denegado' });
      // Workers can only update progress and status
      const { progress, status } = req.body;
      const completedAt = (status === 'completada') ? new Date().toISOString() : task.completed_at;
      run(`UPDATE tasks SET progress = ?, status = ?, completed_at = ?, updated_at = ? WHERE id = ?`,
        [progress ?? task.progress, status || task.status, completedAt, new Date().toISOString(), task.id]);
      run("INSERT INTO audit_log (user_id, user_name, action, module) VALUES (?, ?, ?, ?)",
        [req.user.id, req.user.name, `Tarea actualizada: "${task.title}" → ${status || task.status}`, 'tareas']);
      return res.json(enrichTask(get('SELECT * FROM tasks WHERE id = ?', [task.id])));
    }

    // Admin can update everything
    const { title, description, assignedTo, status, priority, payment,
            dueDate, progress, categoryId, solicitanteId } = req.body;
    const completedAt = (status === 'completada' && task.status !== 'completada')
      ? new Date().toISOString() : task.completed_at;

    run(`UPDATE tasks SET
           title = ?, description = ?, assigned_to = ?, status = ?, priority = ?,
           payment = ?, due_date = ?, progress = ?, category_id = ?, solicitante_id = ?,
           completed_at = ?, updated_at = ?
         WHERE id = ?`,
      [title || task.title, description ?? task.description,
       assignedTo || task.assigned_to, status || task.status,
       priority || task.priority, payment ?? task.payment,
       dueDate || task.due_date, progress ?? task.progress,
       categoryId || task.category_id, solicitanteId || task.solicitante_id,
       completedAt, new Date().toISOString(), task.id]);

    run("INSERT INTO audit_log (user_id, user_name, action, module) VALUES (?, ?, ?, ?)",
      [req.user.id, req.user.name, `Tarea editada: "${title || task.title}"`, 'tareas']);

    res.json(enrichTask(get('SELECT * FROM tasks WHERE id = ?', [task.id])));
  } catch (err) {
    console.error('[Tasks] PUT error:', err.message);
    res.status(500).json({ error: 'Error al actualizar tarea' });
  }
});

// ---- PUT /api/tasks/:id/pay ----
router.put('/:id/pay', authenticateToken, requireAdmin, (req, res) => {
  try {
    const task = get('SELECT * FROM tasks WHERE id = ?', [req.params.id]);
    if (!task) return res.status(404).json({ error: 'Tarea no encontrada' });

    const now = new Date().toISOString();
    run('UPDATE tasks SET paid = 1, paid_at = ?, updated_at = ? WHERE id = ?', [now, now, task.id]);
    run("INSERT INTO audit_log (user_id, user_name, action, module) VALUES (?, ?, ?, ?)",
      [req.user.id, req.user.name, `Pago registrado: "${task.title}" - $${task.payment}`, 'pagos']);

    res.json(enrichTask(get('SELECT * FROM tasks WHERE id = ?', [task.id])));
  } catch (err) {
    res.status(500).json({ error: 'Error al registrar pago' });
  }
});

// ---- DELETE /api/tasks/:id ----
router.delete('/:id', authenticateToken, requireAdmin, (req, res) => {
  try {
    const task = get('SELECT id, title FROM tasks WHERE id = ?', [req.params.id]);
    if (!task) return res.status(404).json({ error: 'Tarea no encontrada' });

    run('DELETE FROM tasks WHERE id = ?', [task.id]);
    run("INSERT INTO audit_log (user_id, user_name, action, module) VALUES (?, ?, ?, ?)",
      [req.user.id, req.user.name, `Tarea eliminada: "${task.title}"`, 'tareas']);

    res.json({ message: 'Tarea eliminada', id: task.id });
  } catch (err) {
    res.status(500).json({ error: 'Error al eliminar tarea' });
  }
});

// ---- POST /api/tasks/:id/comments ----
router.post('/:id/comments', authenticateToken,
  body('text').trim().notEmpty(),
  (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ error: 'Comentario vacío' });

    try {
      const task = get('SELECT id FROM tasks WHERE id = ?', [req.params.id]);
      if (!task) return res.status(404).json({ error: 'Tarea no encontrada' });

      const id  = uuidv4();
      const now = new Date().toISOString();
      run('INSERT INTO comments (id, task_id, author_id, text, created_at) VALUES (?, ?, ?, ?, ?)',
        [id, task.id, req.user.id, req.body.text, now]);

      const comment = get(
        `SELECT c.*, u.name as author_name, u.role as author_role
         FROM comments c JOIN users u ON c.author_id = u.id WHERE c.id = ?`, [id]);
      res.status(201).json(comment);
    } catch (err) {
      res.status(500).json({ error: 'Error al agregar comentario' });
    }
  }
);

// ---- GET /api/tasks/stats/summary ----
router.get('/stats/summary', authenticateToken, requireAdmin, (req, res) => {
  try {
    const tasks     = all('SELECT * FROM tasks');
    const total     = tasks.length;
    const done      = tasks.filter(t => t.status === 'completada').length;
    const pending   = tasks.filter(t => t.status === 'pendiente').length;
    const inProg    = tasks.filter(t => t.status === 'en_progreso').length;
    const overdue   = tasks.filter(t => t.status === 'vencida').length;
    const totalPaid = tasks.filter(t => t.paid).reduce((s,t) => s + parseFloat(t.payment), 0);
    const pendPay   = tasks.filter(t => !t.paid).reduce((s,t) => s + parseFloat(t.payment), 0);
    res.json({ total, done, pending, inProg, overdue, totalPaid, pendPay });
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener estadísticas' });
  }
});

module.exports = router;
