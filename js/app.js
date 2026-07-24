// ===================================
// MARJIN - Shared App Utilities
// ===================================

// ---- Session Management ----
function getSession() {
  const raw = sessionStorage.getItem('marjin_user') || localStorage.getItem('marjin_user');
  return raw ? JSON.parse(raw) : null;
}

function requireAuth(requiredRole) {
  const user = getSession();
  if (!user) {
    window.location.href = 'index.html';
    return null;
  }
  if (requiredRole && user.role !== requiredRole) {
    if (user.role === 'admin') window.location.href = 'dashboard-admin.html';
    else window.location.href = 'dashboard-worker.html';
    return null;
  }
  return user;
}

function logout() {
  sessionStorage.removeItem('marjin_user');
  localStorage.removeItem('marjin_user');
  showToast('Sesión cerrada correctamente.', 'info');
  setTimeout(() => { window.location.href = 'index.html'; }, 800);
}

// ---- Toast Notifications ----
function showToast(message, type = 'info') {
  let container = document.getElementById('toastContainer');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toastContainer';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  const icons = { success: '', error: '', info: '', warning: ' ' };
  toast.innerHTML = `<span>${icons[type] || ''}</span><span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(110%)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 350);
  }, 3500);
}

// ---- Modal Helpers ----
function openModal(id) {
  const el = document.getElementById(id);
  if (el) { el.style.display = 'flex'; document.body.style.overflow = 'hidden'; }
}
function closeModal(id) {
  const el = document.getElementById(id);
  if (el) { el.style.display = 'none'; document.body.style.overflow = ''; }
}

// ---- Dropdown Helpers ----
function toggleDropdown(id) {
  const menu = document.getElementById(id);
  if (!menu) return;
  const isOpen = menu.classList.contains('open');
  document.querySelectorAll('.dropdown-menu.open').forEach(m => m.classList.remove('open'));
  if (!isOpen) menu.classList.add('open');
}

document.addEventListener('click', (e) => {
  if (!e.target.closest('.dropdown-wrapper')) {
    document.querySelectorAll('.dropdown-menu.open').forEach(m => m.classList.remove('open'));
  }
});

// ---- Date Utilities ----
function formatDate(dateStr) {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  return d.toLocaleDateString('es-EC', { day: '2-digit', month: 'short', year: 'numeric' });
}

function daysUntil(dateStr) {
  const today = new Date(); today.setHours(0,0,0,0);
  const target = new Date(dateStr); target.setHours(0,0,0,0);
  return Math.ceil((target - today) / 86400000);
}

function dueBadge(dateStr) {
  const days = daysUntil(dateStr);
  if (days < 0)  return `<span class="badge badge-danger">Vencida</span>`;
  if (days === 0) return `<span class="badge badge-warning">Hoy</span>`;
  if (days <= 3) return `<span class="badge badge-warning">${days}d restantes</span>`;
  return `<span class="badge badge-primary">${days}d restantes</span>`;
}

// ---- Priority Label ----
function priorityBadge(p) {
  const map = {
    alta:   '<span class="badge badge-danger"> Alta</span>',
    media:  '<span class="badge badge-warning">¡ Media</span>',
    baja:   '<span class="badge badge-gray"> Baja</span>',
    urgente:'<span class="badge badge-danger"> Urgente</span>'
  };
  return map[p] || '<span class="badge badge-gray">-</span>';
}

// ---- Status Label ----
function statusBadge(s) {
  const map = {
    pendiente:   '<span class="badge badge-gray"> Pendiente</span>',
    en_progreso: '<span class="badge badge-info"> En progreso</span>',
    completada:  '<span class="badge badge-success"> Completada</span>',
    vencida:     '<span class="badge badge-danger"> Vencida</span>',
    revision:    '<span class="badge badge-warning"> En revisión</span>'
  };
  return map[s] || '<span class="badge badge-gray">-</span>';
}

// ---- Avatar color generator ----
const AVATAR_COLORS = [
  ['#29B6F6','#0288D1'], ['#4CAF50','#2E7D32'],
  ['#FF7043','#BF360C'], ['#AB47BC','#6A1B9A'],
  ['#26C6DA','#006064'], ['#FFA726','#E65100']
];
function avatarColor(name) {
  let sum = 0;
  for (const c of (name || 'U')) sum += c.charCodeAt(0);
  return AVATAR_COLORS[sum % AVATAR_COLORS.length];
}
function avatarInitials(name) {
  if (!name) return '?';
  const parts = name.trim().split(' ');
  return (parts[0][0] + (parts[1] ? parts[1][0] : '')).toUpperCase();
}
function avatarHTML(name, size = 'md') {
  const [bg1, bg2] = avatarColor(name);
  return `<div class="avatar avatar-${size}" style="background:linear-gradient(135deg,${bg1},${bg2});color:white;">${avatarInitials(name)}</div>`;
}

// ---- Sidebar active state ----
function setActiveNav(id) {
  document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
  const active = document.getElementById(id);
  if (active) active.classList.add('active');
}

// ---- Mobile sidebar toggle ----
function toggleSidebar() {
  const sidebar = document.querySelector('.sidebar');
  if (sidebar) sidebar.classList.toggle('open');
}

// ---- Close sidebar on overlay click (mobile) ----
document.addEventListener('click', (e) => {
  const sidebar = document.querySelector('.sidebar');
  if (sidebar && sidebar.classList.contains('open')) {
    if (!e.target.closest('.sidebar') && !e.target.closest('#menuToggle')) {
      sidebar.classList.remove('open');
    }
  }
});

// ---- Keyboard shortcuts ----
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    document.querySelectorAll('.modal-overlay').forEach(m => {
      if (m.style.display === 'flex') closeModal(m.id);
    });
    document.querySelectorAll('.dropdown-menu.open').forEach(m => m.classList.remove('open'));
  }
});

// ---- Utility ----
function delay(ms) { return new Promise(r => setTimeout(r, ms)); }

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

// ---- Local "database" (Demo Data) ----
const MARJIN_DATA = {
  users: [
    { id: 'u1', name: 'Patricia López',  email: 'admin@marjin.ec',         password: 'admin1234',  role: 'admin',  active: true },
    { id: 'u2', name: 'Ana González',    email: 'trabajadora@marjin.ec',   password: 'marjin2024', role: 'worker', active: true },
    { id: 'u3', name: 'Carmen Reyes',    email: 'carmen@marjin.ec',        password: 'marjin2024', role: 'worker', active: true },
    { id: 'u4', name: 'Sofía Mendoza',   email: 'sofia@marjin.ec',         password: 'marjin2024', role: 'worker', active: true }
  ],
  categories: [
    { id: 'c1', name: 'Facturación', icon: '' },
    { id: 'c2', name: 'Tributario',  icon: '' },
    { id: 'c3', name: 'Contabilidad',icon: '' },
    { id: 'c4', name: 'Hoja de vida',icon: '' },
    { id: 'c5', name: 'Administrativo', icon: '' }
  ],
  tasks: [
    {
      id: 't1', title: 'Declaración IVA - Empresa Castro',
      category: 'c2', priority: 'alta', status: 'en_progreso',
      assignedTo: 'u2', assignedBy: 'u1',
      dueDate: new Date(Date.now() + 2*86400000).toISOString().split('T')[0],
      createdAt: new Date(Date.now() - 3*86400000).toISOString(),
      description: 'Preparar y enviar declaración de IVA del mes de junio para la empresa Castro Hnos.',
      progress: 60,
      payment: 45.00, paid: false,
      comments: [
        { id: 'cm1', author: 'u1', text: 'Recuerda adjuntar todos los comprobantes de venta.', date: new Date(Date.now()-2*86400000).toISOString() },
        { id: 'cm2', author: 'u2', text: 'Ya tengo el 60% completado, mañana termino.', date: new Date(Date.now()-86400000).toISOString() }
      ]
    },
    {
      id: 't2', title: 'Hoja de vida - María Rodríguez',
      category: 'c4', priority: 'media', status: 'pendiente',
      assignedTo: 'u3', assignedBy: 'u1',
      dueDate: new Date(Date.now() + 5*86400000).toISOString().split('T')[0],
      createdAt: new Date(Date.now() - 86400000).toISOString(),
      description: 'Crear hoja de vida profesional para la solicitante. Modelo ejecutivo.',
      progress: 0,
      payment: 25.00, paid: false,
      comments: []
    },
    {
      id: 't3', title: 'Conciliación bancaria - Julio',
      category: 'c3', priority: 'alta', status: 'completada',
      assignedTo: 'u4', assignedBy: 'u1',
      dueDate: new Date(Date.now() - 86400000).toISOString().split('T')[0],
      createdAt: new Date(Date.now() - 7*86400000).toISOString(),
      description: 'Conciliación de cuentas bancarias del mes de julio.',
      progress: 100,
      payment: 60.00, paid: true,
      completedAt: new Date(Date.now() - 2*86400000).toISOString(),
      comments: [
        { id: 'cm3', author: 'u4', text: '¡Listo! Adjunto el archivo de conciliación.', date: new Date(Date.now()-2*86400000).toISOString() }
      ]
    },
    {
      id: 't4', title: 'Facturas electrónicas - Distribuidora Sur',
      category: 'c1', priority: 'urgente', status: 'vencida',
      assignedTo: 'u2', assignedBy: 'u1',
      dueDate: new Date(Date.now() - 2*86400000).toISOString().split('T')[0],
      createdAt: new Date(Date.now() - 10*86400000).toISOString(),
      description: 'Emitir facturas electrónicas del mes anterior. URGENTE.',
      progress: 30,
      payment: 80.00, paid: false,
      comments: []
    },
    {
      id: 't5', title: 'Retenciones en la fuente - Ferretería González',
      category: 'c2', priority: 'media', status: 'en_progreso',
      assignedTo: 'u3', assignedBy: 'u1',
      dueDate: new Date(Date.now() + 4*86400000).toISOString().split('T')[0],
      createdAt: new Date(Date.now() - 4*86400000).toISOString(),
      description: 'Cálculo y registro de retenciones en la fuente correspondientes.',
      progress: 45,
      payment: 35.00, paid: false,
      comments: []
    },
    {
      id: 't6', title: 'Registro contable mensual - Clínica Salud',
      category: 'c3', priority: 'baja', status: 'pendiente',
      assignedTo: 'u4', assignedBy: 'u1',
      dueDate: new Date(Date.now() + 8*86400000).toISOString().split('T')[0],
      createdAt: new Date(Date.now() - 86400000).toISOString(),
      description: 'Registrar asientos contables del mes de junio para Clínica Salud.',
      progress: 0,
      payment: 55.00, paid: false,
      comments: []
    }
  ],
  notifications: [
    { id: 'n1', text: 'Ana González actualizó "Declaración IVA"', time: '10 min', read: false },
    { id: 'n2', text: 'Tarea "Facturas electrónicas" está vencida', time: '2 h',  read: false },
    { id: 'n3', text: 'Sofía completó "Conciliación bancaria"',   time: '1 d',  read: true  }
  ]
};

// ---- Data Access (Hybrid: Backend + sessionStorage fallback) ----
function getData() {
  // api-bridge.js keeps sessionStorage synced with backend snapshot
  const raw = sessionStorage.getItem('marjin_data');
  if (raw) {
    try { return JSON.parse(raw); } catch(e) {}
  }
  // Ultimate fallback: in-memory demo data
  sessionStorage.setItem('marjin_data', JSON.stringify(MARJIN_DATA));
  return MARJIN_DATA;
}

function saveData(data) {
  // Always update sessionStorage (instant UI sync)
  sessionStorage.setItem('marjin_data', JSON.stringify(data));
  // Persist audit array changes to backend asynchronously
  // (Individual mutation endpoints handle persistence for tasks, users, etc.)
}

function getTaskById(id) {
  return getData().tasks.find(t => t.id === id) || null;
}
function getUserById(id) {
  return getData().users.find(u => u.id === id) || null;
}
function getCategoryById(id) {
  return getData().categories.find(c => c.id === id) || null;
}
function getSolicitanteById(id) {
  return getData().solicitantes?.find(s => s.id === id) || null;
}

// ---- Backend-aware logAudit ----
function logAudit(action, module = 'general') {
  // Local (sessionStorage)
  const data = getData();
  if (!data.audit) data.audit = [];
  const session = getSession();
  data.audit.unshift({
    id: Date.now(),
    action,
    module,
    user: session?.name || 'Sistema',
    ts: new Date().toISOString()
  });
  if (data.audit.length > 500) data.audit = data.audit.slice(0, 500);
  saveData(data);
  // Backend (fire-and-forget)
  if (window.Api) {
    window.Api.logAudit(action, module).catch(() => {});
  }
}

// ---- Refresh data from backend ----
async function refreshFromBackend() {
  if (!window.Api) return;
  try {
    const snap = await window.Api.getSnapshot();
    if (snap) {
      sessionStorage.setItem('marjin_data', JSON.stringify(snap));
      return snap;
    }
  } catch(e) {
    // Silently fail - UI uses cached sessionStorage
  }
  return null;
}

// ---- Animated Counters ----
function animateCounters() {
  const duration = 900;
  const ease = t => t < 0.5 ? 2*t*t : -1+(4-2*t)*t;
  document.querySelectorAll('[data-count]').forEach(el => {
    const target = parseInt(el.getAttribute('data-count')) || 0;
    if (target === 0) { el.textContent = '0'; return; }
    const start = performance.now();
    function update(now) {
      const p = Math.min((now - start) / duration, 1);
      el.textContent = Math.round(ease(p) * target);
      if (p < 1) requestAnimationFrame(update);
      else el.textContent = target;
    }
    requestAnimationFrame(update);
  });
  document.querySelectorAll('[data-money]').forEach(el => {
    const target = parseFloat(el.getAttribute('data-money')) || 0;
    if (target === 0) { el.textContent = '\.00'; return; }
    const start = performance.now();
    function update(now) {
      const p = Math.min((now - start) / duration, 1);
      el.textContent = '\$' + (ease(p) * target).toFixed(2);
      if (p < 1) requestAnimationFrame(update);
      else el.textContent = '\$' + target.toFixed(2);
    }
    requestAnimationFrame(update);
  });
}
