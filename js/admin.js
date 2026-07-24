// ===================================
// MARJIN - Admin Dashboard Logic v2
// ===================================

let currentUser = null;

// ---- Init ----
document.addEventListener('DOMContentLoaded', () => {
  currentUser = requireAuth('admin');
  if (!currentUser) return;

  // Set user info
  document.getElementById('topbarName').textContent  = currentUser.name;
  document.getElementById('topbarAvatar').textContent = avatarInitials(currentUser.name);
  document.getElementById('menuUserName').textContent = currentUser.name;
  document.getElementById('menuUserEmail').textContent = currentUser.email;

  const hour    = new Date().getHours();
  const greeting = hour < 12 ? 'Buenos días' : hour < 18 ? 'Buenas tardes' : 'Buenas noches';
  document.getElementById('dashboardGreeting').textContent =
    `${greeting}, ${currentUser.name.split(' ')[0]}  - ${new Date().toLocaleDateString('es-EC',{weekday:'long',day:'numeric',month:'long'})}`;

  // Ensure demo data exists
  const data = getData();
  if (!data.solicitantes) { data.solicitantes = getDefaultSolicitantes(); saveData(data); }
  if (!data.documents)    { data.documents = getDefaultDocuments();    saveData(data); }

  // Populate form selects
  populateSelects();
  populateSolicitanteSelects();
  populateDocSelects();

  // Set default due date
  const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 1);
  document.getElementById('newTaskDue').value = tomorrow.toISOString().split('T')[0];

  // Render
  renderDashboard();
  renderNotifications();
  updatePendingBadge();

  // Mobile menu toggle visibility
  const menuBtn = document.getElementById('menuToggle');
  if (menuBtn) {
    const updateMenuVisibility = () => {
      menuBtn.style.display = window.innerWidth <= 768 ? 'flex' : 'none';
    };
    updateMenuVisibility();
    window.addEventListener('resize', updateMenuVisibility);
  }

  showSection('dashboard');
});

// ---- Populate form selects ----
function populateSelects() {
  const data = getData();

  const filterWorker = document.getElementById('filterWorker');
  if (filterWorker) {
    const workers = data.users.filter(u => u.role === 'worker');
    workers.forEach(u => {
      filterWorker.innerHTML += `<option value="${u.id}">${u.name}</option>`;
    });
  }

  const newTaskWorker = document.getElementById('newTaskWorker');
  if (newTaskWorker) {
    data.users.filter(u => u.role === 'worker').forEach(u => {
      newTaskWorker.innerHTML += `<option value="${u.id}">${u.name}</option>`;
    });
  }

  const newTaskCat = document.getElementById('newTaskCategory');
  if (newTaskCat) {
    data.categories.forEach(c => {
      newTaskCat.innerHTML += `<option value="${c.id}">${c.icon} ${c.name}</option>`;
    });
  }
}

// ---- Section switching ----
function showSection(section) {
  document.querySelectorAll('[id^="section-"]').forEach(el => el.style.display = 'none');
  document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));

  const target = document.getElementById(`section-${section}`);
  if (target) { target.style.display = 'block'; target.classList.add('animate-fade'); }

  const navBtn = document.getElementById(`nav-${section}`);
  if (navBtn) navBtn.classList.add('active');

  // Lazy-render sections
  const renders = {
    tareas:       renderTaskTable,
    trabajadoras: renderWorkerDetail,
    solicitantes: renderSolicitantes,
    documentos:   renderDocuments,
    pagos:        renderPayments,
    calendario:   renderCalendar,
    calidad:      renderQuality,
    reportes:     renderReportes
  };
  if (renders[section]) renders[section]();

  document.querySelector('.sidebar')?.classList.remove('open');
}

// ===================================
// DASHBOARD
// ===================================
function renderDashboard() {
  const data  = getData();
  const tasks = data.tasks;

  const total     = tasks.length;
  const pending   = tasks.filter(t => t.status === 'pendiente').length;
  const inProg    = tasks.filter(t => t.status === 'en_progreso').length;
  const done      = tasks.filter(t => t.status === 'completada').length;
  const overdue   = tasks.filter(t => t.status === 'vencida').length;
  const totalPaid = tasks.filter(t => t.paid).reduce((s,t) => s+t.payment, 0);
  const pendPay   = tasks.filter(t => !t.paid).reduce((s,t) => s+t.payment, 0);

  document.getElementById('statsGrid').innerHTML = `
    <div class="stat-card" style="animation-delay:.05s;cursor:pointer;" onclick="showSection('tareas')">
      <div class="stat-icon-box" style="background:#E1F5FE;"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"></path><rect x="8" y="2" width="8" height="4" rx="1" ry="1"></rect></svg></div>
      <div><div class="stat-card-value" data-count="${total}">0</div><div class="stat-card-label">Total Tareas</div></div>
    </div>
    <div class="stat-card" style="animation-delay:.10s;">
      <div class="stat-icon-box" style="background:#FEF3C7;"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg></div>
      <div><div class="stat-card-value" data-count="${pending + inProg}">0</div><div class="stat-card-label">En Proceso</div>
      <div class="stat-card-change up">&uarr; ${inProg} en progreso</div></div>
    </div>
    <div class="stat-card" style="animation-delay:.15s;">
      <div class="stat-icon-box" style="background:#DCFCE7;"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg></div>
      <div><div class="stat-card-value" data-count="${done}">0</div><div class="stat-card-label">Completadas</div>
      <div class="stat-card-change up">&iexcl;Buen ritmo!</div></div>
    </div>
    <div class="stat-card" style="animation-delay:.20s;">
      <div class="stat-icon-box" style="background:${overdue?'#FEE2E2':'#DCFCE7'};"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg></div>
      <div><div class="stat-card-value" data-count="${overdue}">0</div><div class="stat-card-label">Vencidas</div>
      ${overdue>0?'<div class="stat-card-change down">&starf; Requieren atenci&oacute;n</div>':'<div class="stat-card-change up">Sin vencidas</div>'}</div>
    </div>
    <div class="stat-card" style="animation-delay:.25s;cursor:pointer;" onclick="showSection('pagos')">
      <div class="stat-icon-box" style="background:#DCFCE7;"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="1" x2="12" y2="23"></line><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path></svg></div>
      <div><div class="stat-card-value" data-money="${totalPaid.toFixed(2)}">$0</div><div class="stat-card-label">Cobrado</div></div>
    </div>
    <div class="stat-card" style="animation-delay:.30s;">
      <div class="stat-icon-box" style="background:#FEF3C7;"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"></rect><line x1="1" y1="10" x2="23" y2="10"></line></svg></div>
      <div><div class="stat-card-value" data-money="${pendPay.toFixed(2)}">$0</div><div class="stat-card-label">Por Cobrar</div>
      <div class="stat-card-change down">Pendiente</div></div>
    </div>
  `;
  // Animate counters after insert
  animateCounters();

  // Recent tasks
  const recent = [...tasks].sort((a,b) => new Date(b.createdAt)-new Date(a.createdAt)).slice(0,5);
  document.getElementById('recentTasksList').innerHTML =
    recent.map(t => taskItemHTML(t)).join('') ||
    '<div class="empty-state"><div class="empty-icon"></div><p>No hay tareas aún. Crea la primera.</p></div>';

  // Worker cards
  const workers = data.users.filter(u => u.role === 'worker');
  document.getElementById('workerCards').innerHTML = workers.map(w => {
    const wTasks = tasks.filter(t => t.assignedTo === w.id);
    const wDone  = wTasks.filter(t => t.status === 'completada').length;
    const pct    = wTasks.length ? Math.round(wDone/wTasks.length*100) : 0;
    const [bg1,bg2] = avatarColor(w.name);
    const hasOverdue = wTasks.some(t => t.status === 'vencida');
    return `
      <div class="worker-card" onclick="showSection('trabajadoras')">
        <div class="avatar avatar-md" style="background:linear-gradient(135deg,${bg1},${bg2});color:white;font-weight:700;">${avatarInitials(w.name)}</div>
        <div class="worker-card-info">
          <div class="worker-name">${w.name} ${hasOverdue?' ':''}</div>
          <div class="worker-tasks-count">${wTasks.length} tareas · ${wDone} completadas</div>
          <div class="progress" style="margin-top:6px;">
            <div class="progress-bar" style="width:${pct}%;background:${pct>=80?'var(--success)':pct>=50?'var(--primary)':'var(--warning)'}"></div>
          </div>
        </div>
        <span class="badge ${pct>=80?'badge-success':pct>=50?'badge-primary':'badge-warning'}">${pct}%</span>
      </div>
    `;
  }).join('');

  // Quality summary
  const onTime    = tasks.filter(t => t.status==='completada' && t.completedAt && new Date(t.completedAt)<=new Date(t.dueDate+'T23:59:59')).length;
  const totalDone = tasks.filter(t => t.status==='completada').length;
  const onTimePct = totalDone ? Math.round(onTime/totalDone*100) : 0;
  document.getElementById('qualitySummary').innerHTML = `
    <div style="display:flex;flex-direction:column;gap:12px;">
      <div>
        <div class="flex justify-between" style="margin-bottom:4px;">
          <span style="font-size:13px;color:var(--gray-600);">Puntualidad global</span>
          <span style="font-size:13px;font-weight:700;color:${onTimePct>=80?'#15803D':'#92400E'};">${onTimePct}%</span>
        </div>
        <div class="progress"><div class="progress-bar" style="width:${onTimePct}%;background:${onTimePct>=80?'var(--success)':'var(--warning)'}"></div></div>
      </div>
      <div class="flex justify-between" style="padding:10px;background:var(--gray-50);border-radius:var(--radius-md);">
        <span style="font-size:13px;color:var(--gray-600);">A tiempo</span>
        <span style="font-size:13px;font-weight:700;">${onTime} / ${totalDone}</span>
      </div>
      <div class="flex justify-between" style="padding:10px;background:${overdue?'var(--danger-light)':'var(--gray-50)'};border-radius:var(--radius-md);">
        <span style="font-size:13px;color:var(--gray-600);">Tasa vencidas</span>
        <span style="font-size:13px;font-weight:700;color:${overdue?'var(--danger)':'var(--gray-800)'};">${tasks.filter(t=>t.status==='vencida').length}</span>
      </div>
      <button class="btn btn-secondary btn-sm" onclick="showSection('calidad')">Ver calidad detallada -></button>
    </div>
  `;

  updatePendingBadge();

  // Update SRI sidebar badge
  if (typeof updateSRIBadge === 'function') updateSRIBadge();

  // SRI mini-panel on dashboard
  const sriPanel = document.getElementById('dashboardSRIPanel');
  if (sriPanel && typeof SRI_DEADLINES !== 'undefined') {
    const td = new Date();
    const i7 = new Date(td); i7.setDate(td.getDate() + 7);
    const tStr = td.toISOString().slice(0,10);
    const iStr = i7.toISOString().slice(0,10);
    const up = SRI_DEADLINES.filter(e => e.date >= tStr && e.date <= iStr).sort((a,b) => a.date.localeCompare(b.date));
    if (up.length) {
      const meta = typeof SRI_TYPES !== 'undefined' ? SRI_TYPES : {};
      sriPanel.innerHTML = up.slice(0,4).map(e => {
        const d = Math.ceil((new Date(e.date) - td) / 86400000);
        const m = meta[e.type] || {icon:'',color:'#EF4444',bg:'#FEE2E2'};
        return `<div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--gray-100);">`
          + `<div style="width:32px;height:32px;border-radius:8px;background:${m.bg};display:flex;align-items:center;justify-content:center;font-size:14px;">${m.icon}</div>`
          + `<div style="flex:1;font-size:12px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${e.title}</div>`
          + `<span style="font-size:11px;font-weight:700;color:${d<=3?'#EF4444':'#F59E0B'};">${d===0?'Hoy':d+'d'}</span></div>`;
      }).join('') + (up.length > 4 ? `<div style="font-size:11px;color:var(--gray-400);text-align:center;padding:8px;"><a href="#" onclick="showSection('calendario');return false;">Ver todos (${up.length}) -></a></div>` : '');
    } else {
      sriPanel.innerHTML = '<div style="font-size:13px;color:var(--gray-400);padding:8px 0;"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg> Sin vencimientos esta semana</div>';
    }
  }
}

// ---- Task item (for lists) ----
function taskItemHTML(t) {
  const worker = getUserById(t.assignedTo);
  const cat    = getCategoryById(t.category);
  const [bg1,bg2] = avatarColor(worker?.name);
  const statusColors = { pendiente:'status-pending', en_progreso:'status-inprogress', completada:'status-done', vencida:'status-overdue', revision:'status-inprogress' };
  return `
    <div class="task-item" onclick="openTaskDetail('${t.id}')">
      <div class="task-status-dot ${statusColors[t.status]||''}"></div>
      <div class="task-info">
        <div class="task-name">${t.title}</div>
        <div class="task-meta">
          <span class="task-meta-item"> ${formatDate(t.dueDate)}</span>
          ${cat?`<span class="task-meta-item">${cat.icon} ${cat.name}</span>`:''}
          ${dueBadge(t.dueDate)}
        </div>
      </div>
      <div class="avatar avatar-sm" style="background:linear-gradient(135deg,${bg1},${bg2});color:white;font-weight:700;flex-shrink:0;" data-tooltip="${worker?.name||'-'}">${avatarInitials(worker?.name)}</div>
    </div>
  `;
}

// ===================================
// TASK TABLE
// ===================================
function renderTaskTable() {
  const data    = getData();
  let tasks     = [...data.tasks];
  const statF   = document.getElementById('filterStatus')?.value;
  const workerF = document.getElementById('filterWorker')?.value;

  if (statF)   tasks = tasks.filter(t => t.status === statF);
  if (workerF) tasks = tasks.filter(t => t.assignedTo === workerF);

  tasks.sort((a,b) => new Date(b.createdAt)-new Date(a.createdAt));

  const tbody = document.getElementById('taskTableBody');
  if (!tbody) return;

  tbody.innerHTML = tasks.map(t => {
    const worker = getUserById(t.assignedTo);
    const cat    = getCategoryById(t.category);
    const [bg1,bg2] = avatarColor(worker?.name);
    return `
      <tr style="border-bottom:1px solid var(--gray-100);" onmouseover="this.style.background='var(--gray-50)'" onmouseout="this.style.background=''">
        <td style="padding:12px 16px;">
          <div style="font-size:13px;font-weight:600;color:var(--gray-900);max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${t.title}">${t.title}</div>
          ${priorityBadge(t.priority)}
        </td>
        <td style="padding:12px 16px;" class="hide-mobile">
          <div style="display:flex;align-items:center;gap:8px;">
            <div class="avatar avatar-sm" style="background:linear-gradient(135deg,${bg1},${bg2});color:white;font-weight:700;">${avatarInitials(worker?.name)}</div>
            <span style="font-size:13px;">${worker?.name||'-'}</span>
          </div>
        </td>
        <td style="padding:12px 16px;" class="hide-mobile">
          <span style="font-size:12px;color:var(--gray-500);">${cat?cat.icon+' '+cat.name:'-'}</span>
        </td>
        <td style="padding:12px 16px;">${statusBadge(t.status)}</td>
        <td style="padding:12px 16px;" class="hide-mobile">
          <div style="font-size:12px;color:var(--gray-600);">${formatDate(t.dueDate)}</div>
          ${dueBadge(t.dueDate)}
        </td>
        <td style="padding:12px 16px;" class="hide-mobile">
          <div style="font-size:14px;font-weight:700;">$${t.payment.toFixed(2)}</div>
          <span class="badge ${t.paid?'badge-success':'badge-warning'}">${t.paid?'Pagado':'Pendiente'}</span>
        </td>
        <td style="padding:12px 16px;text-align:center;">
          <div style="display:flex;align-items:center;justify-content:center;gap:6px;">
            <button class="btn btn-secondary btn-sm" onclick="openTaskDetail('${t.id}')" data-tooltip="Ver detalle" title="Ver detalle"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:middle;"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg></button>
            ${t.status !== 'completada' ? `<button class="btn btn-sm" style="background:#22C55E22;color:#15803D;border:1px solid #22C55E44;" onclick="quickCompleteTask('${t.id}')" title="Marcar como completada"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:middle;"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg></button>` : ''}
            ${!t.paid ? `<button class="btn btn-sm" style="background:#F59E0B22;color:#92400E;border:1px solid #F59E0B44;" onclick="quickPayTask('${t.id}')" title="Marcar como pagada"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:middle;"><line x1="12" y1="1" x2="12" y2="23"></line><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path></svg></button>` : ''}
            <button class="btn btn-ghost btn-sm" onclick="deleteTask('${t.id}')" style="color:var(--danger);" title="Eliminar tarea"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:middle;"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg></button>
          </div>
        </td>
      </tr>
    `;
  }).join('');

  if (!tasks.length) {
    tbody.innerHTML = `<tr><td colspan="7" style="padding:40px;text-align:center;color:var(--gray-400);font-size:14px;">No se encontraron tareas con los filtros aplicados.</td></tr>`;
  }
}


// ---- Quick Actions from task table ----
function quickCompleteTask(taskId) {
  const data = getData();
  const task = data.tasks.find(t => t.id === taskId);
  if (!task || task.status === 'completada') return;
  task.status = 'completada'; task.progress = 100; task.completedAt = new Date().toISOString();
  saveData(data);
  logAudit(`Tarea completada rápido: "${task.title}"`, 'tareas');
  if (window.Api) window.Api.updateTask(taskId, { status: 'completada', progress: 100 }).catch(() => {});
  renderTaskTable(); renderDashboard();
  showToast(`Tarea completada: ${task.title.slice(0,40)}`, 'success');
}

function quickPayTask(taskId) {
  const data = getData();
  const task = data.tasks.find(t => t.id === taskId);
  if (!task || task.paid) return;
  task.paid = true; task.paidAt = new Date().toISOString();
  saveData(data);
  logAudit(`Pago registrado rápido: "${task.title}" - $${task.payment.toFixed(2)}`, 'pagos');
  if (window.Api) window.Api.payTask(taskId).catch(() => {});
  renderTaskTable(); renderDashboard();
  showToast(`Pago registrado: $${task.payment.toFixed(2)}`, 'success');
}
// ===================================
// WORKER DETAIL
// ===================================
function renderWorkerDetail() {
  const data    = getData();
  const workers = data.users.filter(u => u.role === 'worker');
  const container = document.getElementById('workerDetailCards');
  if (!container) return;

  container.innerHTML = workers.map(w => {
    const wTasks = data.tasks.filter(t => t.assignedTo === w.id);
    const done   = wTasks.filter(t => t.status === 'completada').length;
    const inProg = wTasks.filter(t => t.status === 'en_progreso').length;
    const overdue = wTasks.filter(t => t.status === 'vencida').length;
    const total  = wTasks.length;
    const pct    = total ? Math.round(done/total*100) : 0;
    const earned = wTasks.reduce((s,t) => s+(t.paid?t.payment:0), 0);
    const owed   = wTasks.reduce((s,t) => s+(!t.paid?t.payment:0), 0);
    const [bg1,bg2] = avatarColor(w.name);

    return `
      <div class="card">
        <div class="card-header" style="background:linear-gradient(135deg,${bg1}22,${bg2}11);">
          <div style="display:flex;align-items:center;gap:12px;">
            <div class="avatar avatar-lg" style="background:linear-gradient(135deg,${bg1},${bg2});color:white;font-weight:900;">${avatarInitials(w.name)}</div>
            <div>
              <div style="font-size:17px;font-weight:800;">${w.name}</div>
              <div style="font-size:12px;color:var(--gray-500);">${w.email}</div>
              <span class="badge badge-success" style="margin-top:4px;">Activa</span>
            </div>
          </div>
        </div>
        <div class="card-body">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:16px;">
            <div style="padding:12px;background:var(--gray-50);border-radius:var(--radius-md);text-align:center;">
              <div style="font-size:22px;font-weight:800;">${total}</div>
              <div style="font-size:11px;color:var(--gray-500);">Total</div>
            </div>
            <div style="padding:12px;background:var(--success-light);border-radius:var(--radius-md);text-align:center;">
              <div style="font-size:22px;font-weight:800;color:#15803D;">${done}</div>
              <div style="font-size:11px;color:#15803D;">Completadas</div>
            </div>
            <div style="padding:12px;background:var(--info-light);border-radius:var(--radius-md);text-align:center;">
              <div style="font-size:22px;font-weight:800;color:#1D4ED8;">${inProg}</div>
              <div style="font-size:11px;color:#1D4ED8;">En progreso</div>
            </div>
            <div style="padding:12px;background:${overdue?'var(--danger-light)':'var(--gray-50)'};border-radius:var(--radius-md);text-align:center;">
              <div style="font-size:22px;font-weight:800;color:${overdue?'var(--danger)':'var(--gray-900)'};">${overdue}</div>
              <div style="font-size:11px;color:${overdue?'var(--danger)':'var(--gray-500)'};">Vencidas</div>
            </div>
          </div>
          <div style="margin-bottom:12px;">
            <div class="flex justify-between" style="margin-bottom:4px;">
              <span style="font-size:12px;color:var(--gray-600);">Progreso general</span>
              <span style="font-size:12px;font-weight:700;">${pct}%</span>
            </div>
            <div class="progress" style="height:8px;"><div class="progress-bar" style="width:${pct}%;background:${pct>=80?'var(--success)':pct>=50?'var(--primary)':'var(--warning)'}"></div></div>
          </div>
          <div class="divider"></div>
          <div class="flex justify-between" style="margin-bottom:6px;">
            <span style="font-size:13px;color:var(--gray-600);"> Cobrado</span>
            <span style="font-size:13px;font-weight:700;color:#15803D;">$${earned.toFixed(2)}</span>
          </div>
          <div class="flex justify-between">
            <span style="font-size:13px;color:var(--gray-600);"> Por cobrar</span>
            <span style="font-size:13px;font-weight:700;color:var(--warning);">$${owed.toFixed(2)}</span>
          </div>
        </div>
        <div class="card-footer">
          <button class="btn btn-primary btn-sm" onclick="openModal('modalNewTask');setTimeout(()=>document.getElementById('newTaskWorker').value='${w.id}',50);">
             Asignar tarea
          </button>
        </div>
      </div>
    `;
  }).join('');
}

// ===================================
// PAYMENTS
// ===================================
function renderPayments() {
  const data   = getData();
  const filter = document.getElementById('payFilterStatus')?.value;
  let tasks    = data.tasks.filter(t => t.payment > 0);

  if (filter === 'pending') tasks = tasks.filter(t => !t.paid);
  if (filter === 'paid')    tasks = tasks.filter(t => t.paid);

  const totalPaid = data.tasks.filter(t=>t.paid).reduce((s,t)=>s+t.payment,0);
  const totalPend = data.tasks.filter(t=>!t.paid).reduce((s,t)=>s+t.payment,0);

  // Summary badges
  const summaryEl = document.getElementById('paymentSummaryBadges');
  if (summaryEl) {
    summaryEl.innerHTML = `
      <span class="badge badge-success"> Cobrado: $${totalPaid.toFixed(2)}</span>
      <span class="badge badge-warning"> Pendiente: $${totalPend.toFixed(2)}</span>
      <span class="badge badge-primary"> Total: $${(totalPaid+totalPend).toFixed(2)}</span>
    `;
  }

  const tbody = document.getElementById('paymentsTableBody');
  if (!tbody) return;

  tbody.innerHTML = tasks.map(t => {
    const worker = getUserById(t.assignedTo);
    const [bg1,bg2] = avatarColor(worker?.name);
    return `
      <tr style="border-bottom:1px solid var(--gray-100);" onmouseover="this.style.background='var(--gray-50)'" onmouseout="this.style.background=''">
        <td style="padding:12px 16px;">
          <div style="font-size:13px;font-weight:600;max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${t.title}</div>
          ${statusBadge(t.status)}
        </td>
        <td style="padding:12px 16px;">
          <div style="display:flex;align-items:center;gap:8px;">
            <div class="avatar avatar-sm" style="background:linear-gradient(135deg,${bg1},${bg2});color:white;font-weight:700;">${avatarInitials(worker?.name)}</div>
            <span style="font-size:13px;">${worker?.name||'-'}</span>
          </div>
        </td>
        <td style="padding:12px 16px;">
          <span style="font-size:16px;font-weight:800;">$${t.payment.toFixed(2)}</span>
        </td>
        <td style="padding:12px 16px;">
          <span class="badge ${t.paid?'badge-success':'badge-warning'}">${t.paid?' Pagado':' Pendiente'}</span>
        </td>
        <td style="padding:12px 16px;" class="hide-mobile">
          <span style="font-size:12px;color:var(--gray-500);">${t.paid?formatDate(t.completedAt||t.dueDate):'-'}</span>
        </td>
        <td style="padding:12px 16px;text-align:center;">
          ${!t.paid
            ? `<button class="btn btn-primary btn-sm" onclick="markAsPaid('${t.id}')"> Pagar</button>`
            : '<span style="color:var(--gray-300);font-size:12px;">-</span>'}
        </td>
      </tr>
    `;
  }).join('');

  // Totals footer
  const totalsEl = document.getElementById('paymentsTotals');
  if (totalsEl) {
    totalsEl.innerHTML = `
      <div style="display:flex;justify-content:flex-end;gap:20px;font-size:13px;">
        <span>Total cobrado: <strong style="color:#15803D;">$${totalPaid.toFixed(2)}</strong></span>
        <span>Por cobrar: <strong style="color:var(--warning);">$${totalPend.toFixed(2)}</strong></span>
        <span>Gran total: <strong>$${(totalPaid+totalPend).toFixed(2)}</strong></span>
      </div>
    `;
  }
}

function markAsPaid(taskId) {
  const data = getData();
  const task = data.tasks.find(t => t.id === taskId);
  if (task) {
    task.paid = true;
    task.paidAt = new Date().toISOString();
    saveData(data);
    logAudit(`Pago registrado: "${task.title}" $${task.payment.toFixed(2)}`, 'pagos');
    // Backend persist
    if (window.Api) window.Api.payTask(taskId).catch(() => {});
    renderPayments();
    renderDashboard();
    showToast('Pago registrado exitosamente.', 'success');
  }
}

// ===================================
// CALENDAR SRI
// ===================================
function renderCalendar() {
  const sriEvents = [
    { date:'2026-07-14', title:'Declaración IVA semestral', ruc:'RUC terminados en 1 y 2', tipo:'IVA' },
    { date:'2026-07-16', title:'Declaración IVA mensual',   ruc:'RUC terminados en 1',       tipo:'IVA' },
    { date:'2026-07-17', title:'Declaración IVA mensual',   ruc:'RUC terminados en 2',       tipo:'IVA' },
    { date:'2026-07-18', title:'Declaración IVA mensual',   ruc:'RUC terminados en 3',       tipo:'IVA' },
    { date:'2026-07-22', title:'Retenciones Fuente',        ruc:'RUC terminados en 7',       tipo:'RET' },
    { date:'2026-07-28', title:'Anexo Transaccional',       ruc:'Agentes de retención',      tipo:'ATS' },
    { date:'2026-08-01', title:'Declaración IVA semestral', ruc:'Personas naturales',         tipo:'IVA' },
    { date:'2026-08-15', title:'Impuesto a la Renta',       ruc:'Personas naturales',         tipo:'IR'  }
  ];

  const urgentCount = sriEvents.filter(e => {
    const d = daysUntil(e.date); return d >= 0 && d <= 5;
  }).length;

  const urgentEl = document.getElementById('sriUrgentCount');
  if (urgentEl && urgentCount > 0) {
    urgentEl.textContent = ` ${urgentCount} vencimiento${urgentCount>1?'s':''} próximo${urgentCount>1?'s':''}`;
    urgentEl.style.display = 'inline';
  }

  const typeColors = { IVA:'var(--primary)', RET:'var(--warning)', ATS:'var(--info)', IR:'var(--danger)' };

  const summaryEl = document.getElementById('calendarSummary');
  if (summaryEl) {
    summaryEl.innerHTML = `
      <div style="display:flex;gap:10px;flex-wrap:wrap;">
        ${['IVA','RET','ATS','IR'].map(t=>`
          <div style="display:flex;align-items:center;gap:6px;padding:8px 14px;background:var(--white);border-radius:var(--radius-md);box-shadow:var(--shadow-sm);border:1px solid var(--gray-100);">
            <div style="width:10px;height:10px;border-radius:50%;background:${typeColors[t]};"></div>
            <span style="font-size:13px;font-weight:600;">${t === 'IVA' ? 'IVA' : t === 'RET' ? 'Retenciones' : t === 'ATS' ? 'Anexo ATS' : 'Renta'}</span>
          </div>
        `).join('')}
      </div>
    `;
  }

  const container = document.getElementById('calendarGrid');
  if (!container) return;

  container.innerHTML = sriEvents.map(ev => {
    const days    = daysUntil(ev.date);
    const urgency = days < 0 ? 'badge-danger' : days <= 3 ? 'badge-danger' : days <= 7 ? 'badge-warning' : 'badge-primary';
    const isUrgent = days >= 0 && days <= 3;
    return `
      <div class="card" style="transition:transform 0.2s,box-shadow 0.2s;${isUrgent?'border:1.5px solid var(--danger);':''}"
        onmouseover="this.style.transform='translateY(-4px)';this.style.boxShadow='var(--shadow-lg)'"
        onmouseout="this.style.transform='';this.style.boxShadow=''">
        <div class="card-body">
          <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;margin-bottom:10px;">
            <div style="display:flex;align-items:center;gap:8px;">
              <div style="width:10px;height:10px;border-radius:50%;background:${typeColors[ev.tipo]||'var(--gray-400)'};flex-shrink:0;margin-top:2px;"></div>
              <span style="font-size:11px;font-weight:700;text-transform:uppercase;color:var(--gray-500);">${ev.tipo}</span>
            </div>
            <span class="badge ${urgency}">${days<0?'Vencido':days===0?'HOY':`${days}d`}</span>
          </div>
          <div style="font-size:14px;font-weight:700;color:var(--gray-900);margin-bottom:4px;">${ev.title}</div>
          <div style="font-size:12px;color:var(--gray-500);margin-bottom:10px;"> ${ev.ruc}</div>
          <div style="font-size:13px;font-weight:600;color:var(--primary-dark);"> ${formatDate(ev.date)}</div>
        </div>
      </div>
    `;
  }).join('');
}

// ===================================
// QUALITY CONTROL
// ===================================
function renderQuality() {
  const data    = getData();
  const workers = data.users.filter(u => u.role === 'worker');
  const container = document.getElementById('qualityCards');
  if (!container) return;

  container.innerHTML = workers.map(w => {
    const wTasks  = data.tasks.filter(t => t.assignedTo === w.id);
    const done    = wTasks.filter(t => t.status === 'completada');
    const onTime  = done.filter(t => t.completedAt && new Date(t.completedAt) <= new Date(t.dueDate+'T23:59:59'));
    const overdue = wTasks.filter(t => t.status === 'vencida').length;
    const pct     = done.length ? Math.round(onTime.length/done.length*100) : 0;
    const score   = Math.max(0, Math.min(100, pct - overdue * 5));
    const [bg1,bg2] = avatarColor(w.name);
    const grade   = score>=90?{label:'Excelente',color:'#15803D',bg:'var(--success-light)'}
                  : score>=70?{label:'Bueno',color:'#92400E',bg:'var(--warning-light)'}
                  : score>=50?{label:'Regular',color:'#1D4ED8',bg:'var(--info-light)'}
                  :           {label:'Mejorar',color:'#B91C1C',bg:'var(--danger-light)'};
    return `
      <div class="card">
        <div class="card-header">
          <div style="display:flex;align-items:center;gap:10px;">
            <div class="avatar avatar-md" style="background:linear-gradient(135deg,${bg1},${bg2});color:white;font-weight:700;">${avatarInitials(w.name)}</div>
            <div>
              <div style="font-size:15px;font-weight:700;">${w.name}</div>
              <div style="font-size:12px;color:var(--gray-400);">Control de calidad</div>
            </div>
          </div>
          <div style="text-align:center;padding:8px 14px;background:${grade.bg};border-radius:var(--radius-md);">
            <div style="font-size:26px;font-weight:900;color:${grade.color};">${score}</div>
            <div style="font-size:11px;color:${grade.color};font-weight:700;">${grade.label}</div>
          </div>
        </div>
        <div class="card-body">
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div>
              <div class="flex justify-between" style="margin-bottom:4px;">
                <span style="font-size:12px;color:var(--gray-600);">Puntualidad</span>
                <span style="font-size:12px;font-weight:700;">${pct}%</span>
              </div>
              <div class="progress"><div class="progress-bar" style="width:${pct}%;background:${pct>=80?'var(--success)':'var(--warning)'}"></div></div>
            </div>
            ${[
              ['Total asignadas', wTasks.length, 'var(--gray-50)'],
              ['Completadas', done.length, 'var(--success-light)'],
              ['A tiempo', onTime.length, 'var(--success-light)'],
              ['Vencidas', overdue, overdue?'var(--danger-light)':'var(--gray-50)']
            ].map(([label,val,bg]) => `
              <div class="flex justify-between" style="padding:8px 12px;background:${bg};border-radius:var(--radius-md);">
                <span style="font-size:12px;color:var(--gray-700);">${label}</span>
                <span style="font-size:13px;font-weight:700;">${val}</span>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  }).join('');
}

// ===================================
// CREATE TASK
// ===================================
async function createTask() {
  const title         = document.getElementById('newTaskTitle').value.trim();
  const desc          = document.getElementById('newTaskDesc').value.trim();
  const workerId      = document.getElementById('newTaskWorker').value;
  const catId         = document.getElementById('newTaskCategory').value;
  const priority      = document.getElementById('newTaskPriority').value;
  const dueDate       = document.getElementById('newTaskDue').value;
  const payment       = parseFloat(document.getElementById('newTaskPayment').value) || 0;
  const solicitanteId = document.getElementById('newTaskSolicitante')?.value || null;

  if (!title)    return showToast('El título es requerido.', 'error');
  if (!workerId) return showToast('Debes asignar a una trabajadora.', 'error');
  if (!dueDate)  return showToast('La fecha límite es requerida.', 'error');

  // ---- Optimistic local update ----
  const data = getData();
  const newTask = {
    id: generateId(),
    title, description: desc,
    category: catId || null, category_id: catId || null,
    priority, status: 'pendiente',
    assignedTo: workerId, assigned_to: workerId,
    solicitanteId: solicitanteId || null,
    dueDate, due_date: dueDate,
    payment, paid: false,
    progress: 0,
    createdAt: new Date().toISOString(),
    comments: []
  };
  data.tasks.push(newTask);
  const worker = data.users.find(u => u.id === workerId);
  if (!data.notifications) data.notifications = [];
  data.notifications.unshift({
    id: generateId(), type: 'tarea',
    message: `Nueva tarea: "${title}" -> ${worker?.name}`,
    read: false, ts: new Date().toISOString()
  });
  saveData(data);
  logAudit(`Tarea creada: "${title}" -> ${worker?.name}`, 'tareas');

  // ---- Backend persist (async) ----
  if (window.Api) {
    window.Api.createTask({
      title, description: desc,
      assignedTo: workerId, categoryId: catId || null,
      priority, dueDate, payment,
      solicitanteId: solicitanteId || null
    }).then(async () => {
      // Refresh from backend to get real IDs
      await refreshFromBackend();
      renderDashboard();
      if (document.getElementById('section-tareas')?.style.display !== 'none') renderTaskTable();
    }).catch(() => {});
  }

  ['newTaskTitle','newTaskDesc','newTaskPayment'].forEach(id => {
    const el = document.getElementById(id); if (el) el.value = '';
  });
  document.getElementById('newTaskWorker').value = '';
  document.getElementById('newTaskPriority').value = 'media';

  closeModal('modalNewTask');
  renderDashboard();
  renderNotifications();
  if (document.getElementById('section-tareas')?.style.display !== 'none') renderTaskTable();
  showToast(`Tarea "${title}" asignada a ${worker?.name}. `, 'success');
  updatePendingBadge();
}

// ===================================
// DELETE TASK
// ===================================
function deleteTask(id) {
  if (!confirm('¿Eliminar esta tarea permanentemente?')) return;
  const data  = getData();
  const task  = data.tasks.find(t => t.id === id);
  const title = task?.title || id;
  data.tasks = data.tasks.filter(t => t.id !== id);
  saveData(data);
  logAudit(`Tarea eliminada: "${title}"`, 'tareas');
  // Backend persist
  if (window.Api) window.Api.deleteTask(id).catch(() => {});
  renderTaskTable();
  renderDashboard();
  showToast('Tarea eliminada.', 'info');
  updatePendingBadge();
}

// ===================================
// TASK DETAIL MODAL
// ===================================
function openTaskDetail(taskId) {
  const data   = getData();
  const task   = data.tasks.find(t => t.id === taskId);
  if (!task) return;

  const worker      = getUserById(task.assignedTo);
  const cat         = getCategoryById(task.category);
  const solicitante = task.solicitanteId ? (data.solicitantes||[]).find(s => s.id === task.solicitanteId) : null;
  const [bg1,bg2]   = avatarColor(worker?.name);
  const taskDocs    = (data.documents||[]).filter(d => d.taskId === task.id);

  document.getElementById('detailTaskTitle').textContent = task.title;
  document.getElementById('detailTaskBody').innerHTML = `
    <div style="display:flex;flex-direction:column;gap:16px;">
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        ${statusBadge(task.status)} ${priorityBadge(task.priority)}
        ${cat?`<span class="badge badge-gray">${cat.icon} ${cat.name}</span>`:''}
      </div>

      ${task.description?`<div style="padding:12px;background:var(--gray-50);border-radius:var(--radius-md);font-size:13px;color:var(--gray-700);line-height:1.6;">${task.description}</div>`:''}

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
        <div style="padding:10px;background:var(--gray-50);border-radius:var(--radius-md);">
          <div style="font-size:11px;color:var(--gray-400);text-transform:uppercase;font-weight:700;margin-bottom:3px;">Asignada a</div>
          <div style="display:flex;align-items:center;gap:8px;">
            <div class="avatar avatar-sm" style="background:linear-gradient(135deg,${bg1},${bg2});color:white;font-weight:700;">${avatarInitials(worker?.name)}</div>
            <span style="font-size:13px;font-weight:600;">${worker?.name||'-'}</span>
          </div>
        </div>
        <div style="padding:10px;background:var(--gray-50);border-radius:var(--radius-md);">
          <div style="font-size:11px;color:var(--gray-400);text-transform:uppercase;font-weight:700;margin-bottom:3px;">Fecha límite</div>
          <div style="font-size:13px;font-weight:600;">${formatDate(task.dueDate)}</div>
          ${dueBadge(task.dueDate)}
        </div>
        <div style="padding:10px;background:var(--gray-50);border-radius:var(--radius-md);">
          <div style="font-size:11px;color:var(--gray-400);text-transform:uppercase;font-weight:700;margin-bottom:3px;">Pago</div>
          <div style="font-size:18px;font-weight:800;">$${task.payment.toFixed(2)}</div>
          <span class="badge ${task.paid?'badge-success':'badge-warning'}">${task.paid?'Pagado':'Pendiente'}</span>
        </div>
        <div style="padding:10px;background:var(--gray-50);border-radius:var(--radius-md);">
          <div style="font-size:11px;color:var(--gray-400);text-transform:uppercase;font-weight:700;margin-bottom:3px;">Progreso</div>
          <div style="font-size:18px;font-weight:800;">${task.progress}%</div>
          <div class="progress" style="margin-top:4px;"><div class="progress-bar" style="width:${task.progress}%"></div></div>
        </div>
      </div>

      ${solicitante?`
        <div style="padding:10px;background:var(--primary-xlight);border-radius:var(--radius-md);display:flex;align-items:center;gap:10px;">
          <span style="font-size:20px;"></span>
          <div>
            <div style="font-size:12px;color:var(--gray-500);font-weight:700;text-transform:uppercase;">Solicitante</div>
            <div style="font-size:13px;font-weight:600;">${solicitante.nombre}</div>
            <div style="font-size:11px;color:var(--gray-400);">${solicitante.ruc}</div>
          </div>
        </div>
      `:''}

      <div>
        <label class="form-label">Actualizar estado</label>
        <select class="form-control" id="detailStatus" onchange="updateTaskStatus('${task.id}',this.value)">
          <option value="pendiente"   ${task.status==='pendiente'  ?'selected':''}> Pendiente</option>
          <option value="en_progreso" ${task.status==='en_progreso'?'selected':''}> En progreso</option>
          <option value="revision"    ${task.status==='revision'   ?'selected':''}> En revisión</option>
          <option value="completada"  ${task.status==='completada' ?'selected':''}> Completada</option>
          <option value="vencida"     ${task.status==='vencida'    ?'selected':''}> Vencida</option>
        </select>
      </div>

      ${taskDocs.length>0?`
        <div>
          <div style="font-size:13px;font-weight:700;margin-bottom:8px;"> Documentos adjuntos (${taskDocs.length})</div>
          <div style="display:flex;flex-direction:column;gap:6px;">
            ${taskDocs.map(d=>`
              <div style="display:flex;align-items:center;gap:8px;padding:8px 12px;background:var(--gray-50);border-radius:var(--radius-md);">
                <span></span>
                <span style="font-size:13px;flex:1;">${d.name}.${d.ext}</span>
                <span class="badge badge-gray">${d.ext}</span>
                <button class="btn btn-ghost btn-sm" onclick="downloadDoc('${d.id}')" title="Descargar"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:middle;"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg></button>
              </div>
            `).join('')}
          </div>
        </div>
      `:''}

      <div>
        <div style="font-size:13px;font-weight:700;margin-bottom:10px;"> Comentarios (${task.comments.length})</div>
      ${typeof buildCommentsPanel === 'function' ? buildCommentsPanel(task.id) : ''}
    </div>
  `;

  document.getElementById('detailTaskFooter').innerHTML = `
    <button class="btn btn-ghost btn-sm" onclick="closeModal('modalTaskDetail')">Cerrar</button>
    <button class="btn btn-secondary btn-sm" onclick="openEmailGenerator('${task.id}')"> Email</button>
    <button class="btn btn-secondary btn-sm" onclick="generarRecibo('${task.id}')"> Recibo</button>
    ${!task.paid?`<button class="btn btn-primary btn-sm" onclick="markAsPaid('${task.id}');closeModal('modalTaskDetail');renderDashboard();"> Pagar</button>`:''}
  `;

  openModal('modalTaskDetail');
  // Render comments after modal opens
  setTimeout(() => {
    if (typeof renderComments === 'function') renderComments(task.id);
  }, 100);
}

function updateTaskStatus(taskId, newStatus) {
  const data = getData();
  const task = data.tasks.find(t => t.id === taskId);
  if (!task) return;
  task.status = newStatus;
  if (newStatus === 'completada') { task.progress = 100; task.completedAt = new Date().toISOString(); }
  saveData(data);
  logAudit(`Estado cambiado: "${task.title}" -> ${newStatus}`, 'tareas');
  // Backend persist
  if (window.Api) window.Api.updateTask(taskId, { status: newStatus, progress: task.progress }).catch(() => {});
  renderDashboard();
  if (document.getElementById('section-tareas')?.style.display !== 'none') renderTaskTable();
  showToast(`Estado actualizado: ${newStatus}`, 'success');
  updatePendingBadge();
}

function addComment(taskId) {
  const input = document.getElementById('newCommentInput');
  const text  = input?.value.trim();
  if (!text) return;
  const data = getData();
  const task = data.tasks.find(t => t.id === taskId);
  if (!task) return;
  const session = getSession();
  const comment = {
    id: generateId(), author: session?.id || 'u1',
    author_name: session?.name || 'Administradora',
    text, date: new Date().toISOString()
  };
  if (!task.comments) task.comments = [];
  task.comments.push(comment);
  saveData(data);
  input.value = '';
  // Backend persist
  if (window.Api) window.Api.addComment(taskId, text).catch(() => {});
  openTaskDetail(taskId);
  showToast('Comentario añadido.', 'success');
}

// ===================================
// NOTIFICATIONS
// ===================================
function renderNotifications() {
  const data  = getData();
  const notifs = data.notifications;
  const unread = notifs.filter(n => !n.read).length;

  const dot   = document.getElementById('notifDot');
  const count = document.getElementById('notifCount');
  if (dot)   dot.style.display   = unread > 0 ? 'block' : 'none';
  if (count) { count.textContent = unread; count.style.display = unread > 0 ? 'inline' : 'none'; }

  const list = document.getElementById('notifList');
  if (!list) return;
  list.innerHTML = notifs.slice(0,5).map(n => `
    <div style="padding:10px 14px;border-bottom:1px solid var(--gray-100);display:flex;gap:10px;align-items:flex-start;background:${n.read?'':'var(--primary-xlight)'};">
      <div style="width:8px;height:8px;border-radius:50%;background:${n.read?'var(--gray-300)':'var(--primary)'};margin-top:5px;flex-shrink:0;"></div>
      <div style="flex:1;">
        <div style="font-size:12px;color:var(--gray-700);">${n.text}</div>
        <div style="font-size:11px;color:var(--gray-400);">Hace ${n.time}</div>
      </div>
    </div>
  `).join('') || '<div style="padding:20px;text-align:center;font-size:13px;color:var(--gray-400);">Sin notificaciones</div>';
}

function markAllRead() {
  const data = getData();
  data.notifications.forEach(n => n.read = true);
  saveData(data);
  renderNotifications();
  showToast('Notificaciones marcadas como leídas.', 'info');
  toggleDropdown('notifMenu');
}

function updatePendingBadge() {
  const data    = getData();
  const pending = data.tasks.filter(t => t.status === 'pendiente' || t.status === 'vencida').length;
  const badge   = document.getElementById('pendingBadge');
  if (badge) { badge.textContent = pending; badge.style.display = pending > 0 ? 'inline' : 'none'; }
}

// ===================================
// SEARCH
// ===================================
function handleSearch(query) {
  if (!query.trim()) { renderDashboard(); return; }
  const data    = getData();
  const q       = query.toLowerCase();
  const found   = data.tasks.filter(t =>
    t.title.toLowerCase().includes(q) ||
    (t.description||'').toLowerCase().includes(q) ||
    (getUserById(t.assignedTo)?.name||'').toLowerCase().includes(q)
  );
  const listEl = document.getElementById('recentTasksList');
  if (listEl) {
    listEl.innerHTML = found.length
      ? found.map(t => taskItemHTML(t)).join('')
      : '<div class="empty-state"><div class="empty-icon"></div><p>Sin resultados para tu búsqueda.</p></div>';
  }
}
