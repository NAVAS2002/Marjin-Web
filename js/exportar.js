// ===================================
// MARJIN - Exportación & Auditoría
// ===================================

// ---- AUDIT TRAIL ----

function logAudit(action, module = 'general') {
  const data = getData();
  if (!data.audit) data.audit = [];

  const user = JSON.parse(sessionStorage.getItem('marjin_user') || localStorage.getItem('marjin_user') || '{}');
  data.audit.unshift({
    id:        generateId(),
    action,
    module,
    user:      user.name || 'Sistema',
    userId:    user.id   || 'system',
    ts:        new Date().toISOString()
  });

  // Keep last 100 entries
  data.audit = data.audit.slice(0, 100);
  saveData(data);
}

function renderAuditoria() {
  const data    = getData();
  const entries = data.audit || [];

  const container = document.getElementById('auditLog');
  if (!container) return;

  // Stats
  const statsEl = document.getElementById('auditStats');
  if (statsEl) {
    const today = new Date().toLocaleDateString();
    const todayCount = entries.filter(e => new Date(e.ts).toLocaleDateString() === today).length;
    statsEl.innerHTML = `
      <div class="stat-card">
        <div class="stat-icon-box" style="background:#E1F5FE;color:var(--primary);"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"></ellipse><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"></path><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"></path></svg></div>
        <div><div class="stat-card-value">${entries.length}</div><div class="stat-card-label">Total eventos</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon-box" style="background:#DCFCE7;color:var(--success);"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg></div>
        <div><div class="stat-card-value">${todayCount}</div><div class="stat-card-label">Hoy</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon-box" style="background:#FEF3C7;color:var(--warning);"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg></div>
        <div><div class="stat-card-value">${[...new Set(entries.map(e=>e.userId))].length}</div><div class="stat-card-label">Usuarios activos</div></div>
      </div>
    `;
  }

  if (!entries.length) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon"></div>
        <p>No hay eventos de auditoría aún. Se registrarán automáticamente.</p>
      </div>
    `;
    return;
  }

  const moduleIcons = {
    tareas: '', pagos: '', usuarios: '', documentos: '',
    solicitantes: '‍', mensajeria: '', general: '️'
  };
  const moduleColors = {
    tareas: '#DBEAFE', pagos: '#DCFCE7', usuarios: '#F3E5F5',
    documentos: '#FFF3E0', solicitantes: '#E8F5E9', mensajeria: '#E1F5FE',
    general: '#F1F5F9'
  };

  container.innerHTML = entries.map(e => {
    const [bg1,bg2] = avatarColor(e.user);
    const icon  = moduleIcons[e.module] || '️';
    const color = moduleColors[e.module] || '#F1F5F9';
    const date  = new Date(e.ts);
    const timeStr = date.toLocaleTimeString('es-EC', { hour:'2-digit', minute:'2-digit' });
    const dateStr = date.toLocaleDateString('es-EC', { day:'numeric', month:'short', year:'numeric' });

    return `
      <div style="display:flex;align-items:center;gap:12px;padding:10px 14px;border-bottom:1px solid var(--gray-100);transition:background var(--transition);"
        onmouseover="this.style.background='var(--gray-50)'" onmouseout="this.style.background=''">
        <div style="width:36px;height:36px;border-radius:var(--radius-md);background:${color};display:flex;align-items:center;justify-content:center;font-size:18px;flex-shrink:0;">${icon}</div>
        <div style="flex:1;min-width:0;">
          <div style="font-size:13px;color:var(--gray-800);font-weight:500;">${e.action}</div>
          <div style="font-size:11px;color:var(--gray-400);display:flex;align-items:center;gap:6px;margin-top:2px;">
            <div class="avatar avatar-sm" style="width:16px;height:16px;font-size:8px;background:linear-gradient(135deg,${bg1},${bg2});color:white;font-weight:700;">${avatarInitials(e.user)}</div>
            ${e.user}
          </div>
        </div>
        <div style="text-align:right;flex-shrink:0;">
          <div style="font-size:12px;font-weight:600;color:var(--gray-600);">${timeStr}</div>
          <div style="font-size:10px;color:var(--gray-400);">${dateStr}</div>
        </div>
      </div>
    `;
  }).join('');
}

// ---- EXPORTACIÓN ----

// Export tasks to CSV
function exportTasksCSV() {
  const data  = getData();
  const tasks = data.tasks;

  const headers = ['ID','Título','Categoría','Prioridad','Estado','Asignada a','Fecha límite','Pago','Pagado','Progreso','Creada'];
  const rows = tasks.map(t => {
    const worker = getUserById(t.assignedTo);
    const cat    = getCategoryById(t.category);
    return [
      t.id,
      `"${t.title.replace(/"/g,'""')}"`,
      cat ? cat.name : '—',
      t.priority,
      t.status,
      worker ? worker.name : '—',
      t.dueDate,
      `$${t.payment.toFixed(2)}`,
      t.paid ? 'Sí' : 'No',
      `${t.progress}%`,
      new Date(t.createdAt).toLocaleDateString('es-EC')
    ].join(',');
  });

  const csv = [headers.join(','), ...rows].join('\n');
  downloadCSV(csv, `marjin_tareas_${dateTag()}.csv`);
  logAudit('Exportación de tareas a CSV', 'general');
  showToast('Reporte de tareas exportado. ', 'success');
}

// Export payments to CSV
function exportPaymentsCSV() {
  const data  = getData();
  const tasks = data.tasks.filter(t => t.payment > 0);

  const headers = ['Tarea','Trabajadora','Monto','Estado Pago','Estado Tarea'];
  const rows = tasks.map(t => {
    const worker = getUserById(t.assignedTo);
    return [
      `"${t.title.replace(/"/g,'""')}"`,
      worker ? worker.name : '—',
      `$${t.payment.toFixed(2)}`,
      t.paid ? 'Pagado' : 'Pendiente',
      t.status
    ].join(',');
  });

  // Summary row
  const totalPaid = tasks.filter(t=>t.paid).reduce((s,t)=>s+t.payment,0);
  const totalPend = tasks.filter(t=>!t.paid).reduce((s,t)=>s+t.payment,0);
  rows.push('');
  rows.push(`"TOTAL COBRADO",,${totalPaid.toFixed(2)},,`);
  rows.push(`"TOTAL PENDIENTE",,${totalPend.toFixed(2)},,`);
  rows.push(`"GRAN TOTAL",,${(totalPaid+totalPend).toFixed(2)},,`);

  const csv = [headers.join(','), ...rows].join('\n');
  downloadCSV(csv, `marjin_pagos_${dateTag()}.csv`);
  logAudit('Exportación de pagos a CSV', 'general');
  showToast('Reporte de pagos exportado. ', 'success');
}

// Export solicitantes to CSV
function exportSolicitantesCSV() {
  const data = getData();
  const list = data.solicitantes || [];
  const headers = ['Nombre','RUC/Cédula','Tipo','Teléfono','Correo','Dirección','Fecha Registro'];
  const rows = list.map(s => [
    `"${s.nombre.replace(/"/g,'""')}"`,
    s.ruc || '—',
    s.tipo,
    s.telefono || '—',
    s.email || '—',
    `"${(s.direccion||'').replace(/"/g,'""')}"`,
    new Date(s.createdAt).toLocaleDateString('es-EC')
  ].join(','));

  const csv = [headers.join(','), ...rows].join('\n');
  downloadCSV(csv, `marjin_solicitantes_${dateTag()}.csv`);
  logAudit('Exportación de solicitantes a CSV', 'general');
  showToast('Lista de solicitantes exportada. ', 'success');
}

// Export report (print to PDF)
function exportReport() {
  logAudit('Exportación de reporte (PDF)', 'general');
  showToast('Preparando reporte para impresión...', 'info');
  setTimeout(() => window.print(), 800);
}

// Helper: trigger CSV download
function downloadCSV(content, filename) {
  const BOM  = '\uFEFF'; // UTF-8 BOM for Excel compatibility
  const blob = new Blob([BOM + content], { type: 'text/csv;charset=utf-8;' });
  const url  = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href     = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

function dateTag() {
  return new Date().toISOString().slice(0,10).replace(/-/g,'');
}

// ---- TASK TEMPLATES ----

const TASK_TEMPLATES = [
  { title:'Declaración IVA Mensual',          category:'c2', priority:'alta',   payment:45, desc:'Presentar formulario 104 de IVA mensual ante el SRI.' },
  { title:'Declaración Impuesto a la Renta',  category:'c2', priority:'alta',   payment:80, desc:'Presentar declaración anual de impuesto a la renta.' },
  { title:'Retenciones en la Fuente',         category:'c2', priority:'media',  payment:35, desc:'Registro y presentación de retenciones en la fuente.' },
  { title:'Anexo Transaccional Simplificado', category:'c2', priority:'media',  payment:55, desc:'Presentar ATS con detalles de compras, ventas y retenciones.' },
  { title:'Conciliación Bancaria',            category:'c3', priority:'media',  payment:60, desc:'Conciliación de cuentas bancarias del período.' },
  { title:'Registro Contable Mensual',        category:'c3', priority:'baja',   payment:55, desc:'Registro de asientos contables del mes.' },
  { title:'Facturación Electrónica',          category:'c1', priority:'urgente',payment:75, desc:'Emisión de facturas electrónicas en el sistema SRI.' },
  { title:'Hoja de Vida Profesional',         category:'c4', priority:'media',  payment:25, desc:'Elaboración de hoja de vida en formato profesional.' },
  { title:'Nómina de Empleados',              category:'c5', priority:'alta',   payment:50, desc:'Cálculo y registro de nómina del período.' },
  { title:'Declaración Patrimonial',          category:'c2', priority:'baja',   payment:40, desc:'Declaración de patrimonio ante el SRI.' },
];

function renderTaskTemplates() {
  const container = document.getElementById('taskTemplatesGrid');
  if (!container) return;

  container.innerHTML = TASK_TEMPLATES.map((tpl, i) => {
    const cat = getCategoryById(tpl.category);
    return `
      <div class="card template-card" onclick="applyTemplate(${i})"
        style="cursor:pointer;transition:all 0.2s;"
        onmouseover="this.style.transform='translateY(-3px)';this.style.boxShadow='var(--shadow-lg)'"
        onmouseout="this.style.transform='';this.style.boxShadow=''">
        <div class="card-body" style="padding:14px;">
          <div style="display:flex;align-items:flex-start;gap:10px;margin-bottom:8px;">
            <div style="font-size:24px;flex-shrink:0;">${cat?cat.icon:''}</div>
            <div style="flex:1;min-width:0;">
              <div style="font-size:13px;font-weight:700;color:var(--gray-900);margin-bottom:2px;">${tpl.title}</div>
              <div style="font-size:11px;color:var(--gray-500);">${tpl.desc.slice(0,55)}...</div>
            </div>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;">
            ${priorityBadge(tpl.priority)}
            <span style="font-size:13px;font-weight:700;color:var(--primary-dark);">$${tpl.payment}</span>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function applyTemplate(index) {
  const tpl = TASK_TEMPLATES[index];
  if (!tpl) return;

  // Fill the new task form
  const titleEl    = document.getElementById('newTaskTitle');
  const descEl     = document.getElementById('newTaskDesc');
  const catEl      = document.getElementById('newTaskCategory');
  const priorEl    = document.getElementById('newTaskPriority');
  const paymentEl  = document.getElementById('newTaskPayment');

  if (titleEl)   titleEl.value   = tpl.title;
  if (descEl)    descEl.value    = tpl.desc;
  if (catEl)     catEl.value     = tpl.category;
  if (priorEl)   priorEl.value   = tpl.priority;
  if (paymentEl) paymentEl.value = tpl.payment;

  closeModal('modalTemplates');
  openModal('modalNewTask');
  showToast(`Plantilla "${tpl.title}" aplicada. Completa los datos.`, 'info');
}

// ---- REAL-TIME NOTIFICATIONS SIMULATION ----

let notifInterval = null;

function startNotifPolling(myRole) {
  if (notifInterval) clearInterval(notifInterval);

  // Check every 30 seconds for "new" updates
  notifInterval = setInterval(() => {
    const data = getData();
    const now  = new Date();

    // Check for tasks about to expire
    const soonExpiring = data.tasks.filter(t => {
      const d = daysUntil(t.dueDate);
      return d === 1 && t.status !== 'completada' && !t._notifiedSoon;
    });

    soonExpiring.forEach(t => {
      t._notifiedSoon = true;
      const worker = getUserById(t.assignedTo);
      data.notifications.unshift({
        id: generateId(),
        text: `️ "${t.title}" vence mañana — ${worker?.name||'—'}`,
        time: 'ahora',
        read: false
      });
    });

    if (soonExpiring.length) {
      saveData(data);
      if (typeof renderNotifications === 'function') renderNotifications();
      showToast(`${soonExpiring.length} tarea(s) vencen mañana ️`, 'warning');
    }
  }, 30000);
}
