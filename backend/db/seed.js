// ============================================
// MARJIN - Database Seed
// Crea datos iniciales (admin, workers, categorías)
// ============================================

const { initDB, run, get, all } = require('./connection');
const bcrypt = require('bcryptjs');
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

async function seed() {
  console.log('[Seed] Iniciando...');
  await initDB();

  // ---- Categorías ----
  const cats = [
    { id: 'cat1', name: 'Declaraciones IVA',    icon: '💳', color: '#29B6F6' },
    { id: 'cat2', name: 'Impuesto a la Renta',  icon: '📊', color: '#7C3AED' },
    { id: 'cat3', name: 'Retenciones',           icon: '🔖', color: '#F59E0B' },
    { id: 'cat4', name: 'Nómina / IESS',         icon: '👥', color: '#22C55E' },
    { id: 'cat5', name: 'Contabilidad',          icon: '📒', color: '#EC4899' },
    { id: 'cat6', name: 'Auditoría',             icon: '🔍', color: '#EF4444' },
    { id: 'cat7', name: 'Asesoría Tributaria',   icon: '🏛️', color: '#8B5CF6' },
    { id: 'cat8', name: 'ATS',                   icon: '📋', color: '#06B6D4' },
  ];

  for (const c of cats) {
    const existing = get('SELECT id FROM categories WHERE id = ?', [c.id]);
    if (!existing) {
      run('INSERT INTO categories (id, name, icon, color) VALUES (?, ?, ?, ?)',
        [c.id, c.name, c.icon, c.color]);
      console.log(`[Seed] Categoría: ${c.name}`);
    }
  }

  // ---- Admin ----
  const adminEmail = process.env.DEFAULT_ADMIN_EMAIL || 'admin@marjin.ec';
  const adminPass  = process.env.DEFAULT_ADMIN_PASSWORD || 'admin1234';

  const existingAdmin = get('SELECT id FROM users WHERE email = ?', [adminEmail]);
  if (!existingAdmin) {
    const hash = bcrypt.hashSync(adminPass, 10);
    run('INSERT INTO users (id, name, email, password_hash, role) VALUES (?, ?, ?, ?, ?)',
      ['u1', 'Administradora Marjin', adminEmail, hash, 'admin']);
    console.log(`[Seed] Admin creada: ${adminEmail}`);
  }

  // ---- Workers demo ----
  const workers = [
    { id: 'u2', name: 'Ana García López',     email: 'ana@marjin.ec',    pass: 'worker123' },
    { id: 'u3', name: 'María Torres Reyes',   email: 'maria@marjin.ec',  pass: 'worker123' },
    { id: 'u4', name: 'Lucia Mendoza Silva',  email: 'lucia@marjin.ec',  pass: 'worker123' },
  ];

  for (const w of workers) {
    const existing = get('SELECT id FROM users WHERE email = ?', [w.email]);
    if (!existing) {
      const hash = bcrypt.hashSync(w.pass, 10);
      run('INSERT INTO users (id, name, email, password_hash, role) VALUES (?, ?, ?, ?, ?)',
        [w.id, w.name, w.email, hash, 'worker']);
      console.log(`[Seed] Worker: ${w.name}`);
    }
  }

  // ---- Solicitantes demo ----
  const solicitantes = [
    { id: 's1', nombre: 'Comercial El Sol S.A.',      email: 'elsol@gmail.com',     ruc: '1390012345001' },
    { id: 's2', nombre: 'Ferretería Los Andes',       email: 'losandes@yahoo.com',  ruc: '1305678901001' },
    { id: 's3', nombre: 'Distribuidora Norte Cía.',   email: 'dnorte@hotmail.com',  ruc: '1791234567001' },
    { id: 's4', nombre: 'Consultora Digital EC',      email: 'digital@gmail.com',   ruc: '0912345678001' },
  ];

  for (const s of solicitantes) {
    const existing = get('SELECT id FROM solicitantes WHERE id = ?', [s.id]);
    if (!existing) {
      run('INSERT INTO solicitantes (id, nombre, email, ruc) VALUES (?, ?, ?, ?)',
        [s.id, s.nombre, s.email, s.ruc]);
      console.log(`[Seed] Solicitante: ${s.nombre}`);
    }
  }

  // ---- Tareas demo ----
  const now = new Date();
  const tasks = [
    {
      id: 't1', title: 'Declaración IVA Junio 2026',
      description: 'Formulario 104 para RUC terminado en 1. Mes correspondiente: Junio 2026.',
      assigned_to: 'u2', status: 'completada', priority: 'alta',
      payment: 45.00, paid: 1, paid_at: new Date(now - 5*86400000).toISOString(),
      due_date: '2026-07-10', progress: 100, category_id: 'cat1',
      solicitante_id: 's1', completed_at: new Date(now - 5*86400000).toISOString(),
      created_at: new Date(now - 15*86400000).toISOString(),
    },
    {
      id: 't2', title: 'Retenciones en Fuente Junio 2026',
      description: 'Formulario 103 - Retenciones en la fuente del mes de junio.',
      assigned_to: 'u2', status: 'en_progreso', priority: 'alta',
      payment: 35.00, paid: 0,
      due_date: '2026-07-28', progress: 60, category_id: 'cat3',
      solicitante_id: 's1',
      created_at: new Date(now - 10*86400000).toISOString(),
    },
    {
      id: 't3', title: 'Declaración IVA Junio 2026 - Los Andes',
      description: 'Formulario 104 para Ferretería Los Andes.',
      assigned_to: 'u3', status: 'pendiente', priority: 'media',
      payment: 40.00, paid: 0,
      due_date: '2026-07-14', progress: 0, category_id: 'cat1',
      solicitante_id: 's2',
      created_at: new Date(now - 8*86400000).toISOString(),
    },
    {
      id: 't4', title: 'ATS Junio 2026 - Distribuidora Norte',
      description: 'Anexo Transaccional Simplificado para Distribuidora Norte Cía.',
      assigned_to: 'u3', status: 'revision', priority: 'alta',
      payment: 55.00, paid: 0,
      due_date: '2026-07-28', progress: 85, category_id: 'cat8',
      solicitante_id: 's3',
      created_at: new Date(now - 12*86400000).toISOString(),
    },
    {
      id: 't5', title: 'Nómina Junio 2026 - Consultora Digital',
      description: 'Procesamiento de roles de pago y aportaciones IESS.',
      assigned_to: 'u4', status: 'completada', priority: 'alta',
      payment: 80.00, paid: 1, paid_at: new Date(now - 3*86400000).toISOString(),
      due_date: '2026-07-15', progress: 100, category_id: 'cat4',
      solicitante_id: 's4', completed_at: new Date(now - 3*86400000).toISOString(),
      created_at: new Date(now - 20*86400000).toISOString(),
    },
    {
      id: 't6', title: 'Contabilidad Mensual - El Sol S.A.',
      description: 'Registro contable del mes de junio 2026.',
      assigned_to: 'u2', status: 'pendiente', priority: 'media',
      payment: 120.00, paid: 0,
      due_date: '2026-07-30', progress: 20, category_id: 'cat5',
      solicitante_id: 's1',
      created_at: new Date(now - 5*86400000).toISOString(),
    },
  ];

  for (const t of tasks) {
    const existing = get('SELECT id FROM tasks WHERE id = ?', [t.id]);
    if (!existing) {
      run(`INSERT INTO tasks (id, title, description, assigned_to, status, priority, payment, paid,
           paid_at, due_date, progress, category_id, solicitante_id, completed_at, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [t.id, t.title, t.description, t.assigned_to, t.status, t.priority,
         t.payment, t.paid ? 1 : 0, t.paid_at || null, t.due_date, t.progress,
         t.category_id, t.solicitante_id || null, t.completed_at || null, t.created_at]);
      console.log(`[Seed] Tarea: ${t.title}`);
    }
  }

  // ---- Comentarios demo ----
  const comments = [
    { id: 'c1', task_id: 't1', author_id: 'u1', text: 'Tarea completada. Cliente satisfecho.', created_at: new Date(now - 5*86400000).toISOString() },
    { id: 'c2', task_id: 't2', author_id: 'u2', text: 'Ya tengo las facturas. Termino mañana.', created_at: new Date(now - 2*86400000).toISOString() },
    { id: 'c3', task_id: 't4', author_id: 'u3', text: 'Envié a revisión. Por favor revisar el ATS adjunto.', created_at: new Date(now - 1*86400000).toISOString() },
  ];

  for (const c of comments) {
    const existing = get('SELECT id FROM comments WHERE id = ?', [c.id]);
    if (!existing) {
      run('INSERT INTO comments (id, task_id, author_id, text, created_at) VALUES (?, ?, ?, ?, ?)',
        [c.id, c.task_id, c.author_id, c.text, c.created_at]);
    }
  }

  // ---- Mensajes demo ----
  const msgs = [
    { id: 'm1', from_id: 'u2', to_id: 'u1', text: 'Hola! Ya terminé la declaración de IVA. ¿La reviso contigo?', read: 0, created_at: new Date(now - 2*86400000).toISOString() },
    { id: 'm2', from_id: 'u1', to_id: 'u2', text: 'Perfecto Ana, revisamos el lunes a las 9am.', read: 1, created_at: new Date(now - 1*86400000).toISOString() },
    { id: 'm3', from_id: 'u3', to_id: 'u1', text: 'Administradora, el cliente de Los Andes me falta el estado de cuenta de junio.', read: 0, created_at: new Date().toISOString() },
  ];

  for (const m of msgs) {
    const existing = get('SELECT id FROM messages WHERE id = ?', [m.id]);
    if (!existing) {
      run('INSERT INTO messages (id, from_id, to_id, text, read, created_at) VALUES (?, ?, ?, ?, ?, ?)',
        [m.id, m.from_id, m.to_id, m.text, m.read ? 1 : 0, m.created_at]);
    }
  }

  // ---- Metas iniciales ----
  const existingGoals = get('SELECT id FROM goals WHERE id = 1');
  if (!existingGoals) {
    run('INSERT INTO goals (id, tasks_monthly, revenue_monthly, completion_rate) VALUES (1, 20, 800, 85)');
    console.log('[Seed] Metas iniciales creadas');
  }

  // ---- Audit log inicial ----
  const existingAudit = get('SELECT id FROM audit_log LIMIT 1');
  if (!existingAudit) {
    run("INSERT INTO audit_log (user_id, user_name, action, module) VALUES ('u1', 'Sistema', 'Base de datos inicializada', 'sistema')");
  }

  console.log('[Seed] ✅ Completado exitosamente.');
  process.exit(0);
}

seed().catch(err => {
  console.error('[Seed] Error:', err);
  process.exit(1);
});
