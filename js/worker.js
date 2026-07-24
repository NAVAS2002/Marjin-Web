// ===================================
// MARJIN - Worker Dashboard Logic
// ===================================

let currentWorker = null;
let myTasks = [];

// ---- Init ----
document.addEventListener('DOMContentLoaded', () => {
  currentWorker = requireAuth('worker');
  if (!currentWorker) return;

  // Find worker in data
  const data = getData();
  const workerRecord = data.users.find(u => u.email === currentWorker.email) || data.users[1];

  // Set UI
  const [bg1, bg2] = avatarColor(workerRecord.name);
  const avatarEl = document.getElementById('workerAvatar');
  avatarEl.textContent = avatarInitials(workerRecord.name);
  avatarEl.style.background = `linear-gradient(135deg,${bg1},${bg2})`;
  document.getElementById('workerName').textContent = workerRecord.name;
  document.getElementById('menuWName').textContent = workerRecord.name;
  document.getElementById('menuWEmail').textContent = workerRecord.email;

  // Greeting
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Buenos días' : hour < 18 ? 'Buenas tardes' : 'Buenas noches';
  document.getElementById('workerGreeting').textContent = `${greet}, ${workerRecord.name.split(' ')[0]} `;
  document.getElementById('workerDate').textContent = new Date().toLocaleDateString('es-EC', { weekday:'long', day:'numeric', month:'long', year:'numeric' });

  // Load my tasks
  myTasks = data.tasks.filter(t => t.assignedTo === workerRecord.id);

  // Mobile menu toggle
  const menuBtn = document.getElementById('menuToggle');
  if (menuBtn) {
    const updateMenuVisibility = () => {
      menuBtn.style.display = window.innerWidth <= 768 ? 'flex' : 'none';
    };
    updateMenuVisibility();
    window.addEventListener('resize', updateMenuVisibility);
  }

  // Store workerRecord id globally (must be set BEFORE showWorkerSection)
  window._workerId = workerRecord.id;

  // Render
  renderWorkerDashboard(workerRecord, myTasks);
  renderWorkerNotifications(data.notifications);
  updateMsgBadge(workerRecord.id);

  showWorkerSection('w-dashboard');
});

// ---- Section switching ----
function showWorkerSection(section) {
  document.querySelectorAll('[id^="section-"]').forEach(el => el.style.display = 'none');
  document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));

  const target = document.getElementById(`section-${section}`);
  if (target) target.style.display = 'block';
  const nav = document.getElementById(`nav-${section}`);
  if (nav) nav.classList.add('active');

  if (section === 'w-tareas')    renderMyTaskTable();
  if (section === 'w-progreso')  renderMyProgress();
  if (section === 'w-calendario') renderWorkerCalendar();

  document.querySelector('.sidebar')?.classList.remove('open');
}

// ===================================
// WORKER DASHBOARD RENDER
// ===================================
function renderWorkerDashboard(worker, tasks) {
  const done    = tasks.filter(t => t.status === 'completada').length;
  const inProg  = tasks.filter(t => t.status === 'en_progreso').length;
  const pending = tasks.filter(t => t.status === 'pendiente').length;
  const overdue = tasks.filter(t => t.status === 'vencida').length;
  const earned  = tasks.filter(t => t.paid).reduce((s,t) => s + t.payment, 0);
  const owed    = tasks.filter(t => !t.paid).reduce((s,t) => s + t.payment, 0);

  // Update pending badge
  const badge = document.getElementById('myPendingBadge');
  if (badge) { badge.textContent = pending + inProg; badge.style.display = (pending+inProg) > 0 ? 'inline' : 'none'; }

  // Stats
  document.getElementById('workerStats').innerHTML = `
    <div class="stat-card" style="animation-delay:0.05s">
      <div class="stat-icon-box" style="background:#E1F5FE;color:var(--primary);"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"></path><rect x="8" y="2" width="8" height="4" rx="1" ry="1"></rect></svg></div>
      <div>
        <div class="stat-card-value">${tasks.length}</div>
        <div class="stat-card-label">Mis Tareas</div>
      </div>
    </div>
    <div class="stat-card" style="animation-delay:0.10s">
      <div class="stat-icon-box" style="background:#FEF3C7;color:var(--warning);"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg></div>
      <div>
        <div class="stat-card-value">${inProg}</div>
        <div class="stat-card-label">En Progreso</div>
      </div>
    </div>
    <div class="stat-card" style="animation-delay:0.15s">
      <div class="stat-icon-box" style="background:#DCFCE7;color:var(--success);"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg></div>
      <div>
        <div class="stat-card-value">${done}</div>
        <div class="stat-card-label">Completadas</div>
        <div class="stat-card-change up">¡Buen trabajo!</div>
      </div>
    </div>
    <div class="stat-card" style="animation-delay:0.20s">
      <div class="stat-icon-box" style="background:${overdue?'#FEE2E2':'#DCFCE7'};color:${overdue?'var(--danger)':'var(--success)'};"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg></div>
      <div>
        <div class="stat-card-value">${overdue}</div>
        <div class="stat-card-label">Vencidas</div>
        ${overdue > 0 ? '<div class="stat-card-change down">Requiere atención</div>' : '<div class="stat-card-change up">¡Sin vencidas!</div>'}
      </div>
    </div>
    <div class="stat-card" style="animation-delay:0.25s">
      <div class="stat-icon-box" style="background:#DCFCE7;color:var(--success);"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="1" x2="12" y2="23"></line><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path></svg></div>
      <div>
        <div class="stat-card-value">$${earned.toFixed(2)}</div>
        <div class="stat-card-label">Cobrado</div>
      </div>
    </div>
    <div class="stat-card" style="animation-delay:0.30s">
      <div class="stat-icon-box" style="background:#FEF3C7;color:var(--warning);"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"></rect><line x1="1" y1="10" x2="23" y2="10"></line></svg></div>
      <div>
        <div class="stat-card-value">$${owed.toFixed(2)}</div>
        <div class="stat-card-label">Por Cobrar</div>
      </div>
    </div>
  `;

  // Active tasks (not completed)
  const activeTasks = tasks.filter(t => t.status !== 'completada')
    .sort((a,b) => new Date(a.dueDate) - new Date(b.dueDate))
    .slice(0, 5);

  const list = document.getElementById('myTasksList');
  list.innerHTML = activeTasks.length
    ? activeTasks.map(t => workerTaskItemHTML(t)).join('')
    : '<div class="empty-state"><div class="empty-icon"></div><p>¡No tienes tareas pendientes por ahora!</p></div>';

  // Performance
  const total     = tasks.length;
  const pct       = total ? Math.round(done/total*100) : 0;
  const onTime    = tasks.filter(t => t.status === 'completada' && t.completedAt && new Date(t.completedAt) <= new Date(t.dueDate + 'T23:59:59')).length;
  const onTimePct = done ? Math.round(onTime/done*100) : 0;

  document.getElementById('myPerformance').innerHTML = `
    <div style="display:flex;flex-direction:column;gap:12px;">
      <div>
        <div class="flex justify-between" style="margin-bottom:4px;">
          <span style="font-size:12px;color:var(--gray-600);">Tareas completadas</span>
          <span style="font-size:12px;font-weight:700;">${pct}%</span>
        </div>
        <div class="progress" style="height:8px;"><div class="progress-bar" style="width:${pct}%"></div></div>
      </div>
      <div>
        <div class="flex justify-between" style="margin-bottom:4px;">
          <span style="font-size:12px;color:var(--gray-600);">Puntualidad</span>
          <span style="font-size:12px;font-weight:700;color:${onTimePct>=80?'#15803D':'#92400E'};">${onTimePct}%</span>
        </div>
        <div class="progress" style="height:8px;"><div class="progress-bar" style="width:${onTimePct}%;background:${onTimePct>=80?'var(--success)':'var(--warning)'}"></div></div>
      </div>
      <div class="flex justify-between" style="padding:10px;background:var(--gray-50);border-radius:var(--radius-md);">
        <span style="font-size:13px;color:var(--gray-600);">A tiempo</span>
        <span style="font-size:13px;font-weight:700;color:#15803D;">${onTime} / ${done}</span>
      </div>
    </div>
  `;

  // Upcoming deadlines (next 3 days)
  const upcoming = tasks.filter(t => {
    const d = daysUntil(t.dueDate);
    return d >= 0 && d <= 5 && t.status !== 'completada';
  }).sort((a,b) => new Date(a.dueDate) - new Date(b.dueDate));

  const deadlinesEl = document.getElementById('upcomingDeadlines');
  deadlinesEl.innerHTML = upcoming.length
    ? upcoming.map(t => `
        <div style="display:flex;align-items:center;gap:10px;padding:10px;background:var(--gray-50);border-radius:var(--radius-md);cursor:pointer;" onclick="openWorkerTaskDetail('${t.id}')">
          <div style="font-size:20px;">${daysUntil(t.dueDate) === 0 ? '' : daysUntil(t.dueDate) <= 2 ? ' ' : ''}</div>
          <div style="flex:1;min-width:0;">
            <div style="font-size:13px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${t.title}</div>
            <div style="font-size:11px;color:var(--gray-400);">${formatDate(t.dueDate)}</div>
          </div>
          ${dueBadge(t.dueDate)}
        </div>
      `).join('')
    : '<div style="font-size:13px;color:var(--gray-400);padding:10px;text-align:center;">Sin vencimientos próximos </div>';
}

// ---- Worker task item HTML ----
function workerTaskItemHTML(t) {
  const cat = getCategoryById(t.category);
  const statusColors = { pendiente:'status-pending', en_progreso:'status-inprogress', completada:'status-done', vencida:'status-overdue', revision:'status-inprogress' };
  return `
    <div class="task-item" onclick="openWorkerTaskDetail('${t.id}')">
      <div class="task-status-dot ${statusColors[t.status] || ''}"></div>
      <div class="task-info">
        <div class="task-name">${t.title}</div>
        <div class="task-meta">
          <span class="task-meta-item"> ${formatDate(t.dueDate)}</span>
          ${cat ? `<span class="task-meta-item">${cat.icon} ${cat.name}</span>` : ''}
          ${priorityBadge(t.priority)}
        </div>
        <div style="margin-top:6px;">
          <div class="progress" style="height:4px;">
            <div class="progress-bar" style="width:${t.progress}%"></div>
          </div>
        </div>
      </div>
      <span style="font-size:11px;color:var(--gray-400);white-space:nowrap;">${t.progress}%</span>
    </div>
  `;
}

// ===================================
// MY TASK TABLE
// ===================================
function renderMyTaskTable() {
  const data   = getData();
  const wId    = window._workerId;
  let tasks    = data.tasks.filter(t => t.assignedTo === wId);
  const statF  = document.getElementById('myFilterStatus')?.value;
  if (statF) tasks = tasks.filter(t => t.status === statF);

  const tbody = document.getElementById('myTaskTableBody');
  if (!tbody) return;

  tbody.innerHTML = tasks.map(t => {
    const cat = getCategoryById(t.category);
    return `
      <tr style="border-bottom:1px solid var(--gray-100);" onmouseover="this.style.background='var(--gray-50)'" onmouseout="this.style.background=''">
        <td style="padding:12px 16px;">
          <div style="font-size:13px;font-weight:600;max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${t.title}</div>
          ${priorityBadge(t.priority)}
        </td>
        <td style="padding:12px 16px;" class="hide-mobile">
          <span style="font-size:12px;color:var(--gray-500);">${cat ? cat.icon+' '+cat.name : '-'}</span>
        </td>
        <td style="padding:12px 16px;">${statusBadge(t.status)}</td>
        <td style="padding:12px 16px;" class="hide-mobile">
          <div style="font-size:12px;color:var(--gray-600);">${formatDate(t.dueDate)}</div>
          ${dueBadge(t.dueDate)}
        </td>
        <td style="padding:12px 16px;" class="hide-mobile">
          <div style="display:flex;align-items:center;gap:8px;">
            <div class="progress" style="width:80px;"><div class="progress-bar" style="width:${t.progress}%"></div></div>
            <span style="font-size:12px;font-weight:600;">${t.progress}%</span>
          </div>
        </td>
        <td style="padding:12px 16px;text-align:center;">
          <button class="btn btn-secondary btn-sm" onclick="openWorkerTaskDetail('${t.id}')"> Ver</button>
        </td>
      </tr>
    `;
  }).join('');

  if (!tasks.length) {
    tbody.innerHTML = `<tr><td colspan="6" style="padding:40px;text-align:center;color:var(--gray-400);font-size:14px;">No se encontraron tareas.</td></tr>`;
  }
}

// ===================================
// MY PROGRESS
// ===================================
function renderMyProgress() {
  const data  = getData();
  const wId   = window._workerId;
  const tasks = data.tasks.filter(t => t.assignedTo === wId);

  const done     = tasks.filter(t => t.status === 'completada').length;
  const onTime   = tasks.filter(t => t.status === 'completada' && t.completedAt && new Date(t.completedAt) <= new Date(t.dueDate + 'T23:59:59')).length;
  const overdue  = tasks.filter(t => t.status === 'vencida').length;
  const total    = tasks.length;
  const pct      = total ? Math.round(done/total*100) : 0;
  const onTimePct = done ? Math.round(onTime/done*100) : 0;
  const score    = Math.max(0, Math.min(100, onTimePct - overdue * 5));
  const earned   = tasks.filter(t => t.paid).reduce((s,t) => s+t.payment, 0);
  const owed     = tasks.filter(t => !t.paid).reduce((s,t) => s+t.payment, 0);

  const grade = score >= 90 ? { label:'Excelente', color:'#15803D', bg:'var(--success-light)' }
              : score >= 70 ? { label:'Bueno', color:'#92400E', bg:'var(--warning-light)' }
              : score >= 50 ? { label:'Regular', color:'#1D4ED8', bg:'var(--info-light)' }
              :               { label:'Mejorar', color:'#B91C1C', bg:'var(--danger-light)' };

  document.getElementById('myProgressContent').innerHTML = `
    <!-- Score card -->
    <div class="card" style="grid-column:1/-1;">
      <div class="card-body" style="display:flex;align-items:center;gap:24px;flex-wrap:wrap;">
        <div style="text-align:center;padding:24px;background:${grade.bg};border-radius:var(--radius-xl);min-width:140px;">
          <div style="font-size:56px;font-weight:900;color:${grade.color};">${score}</div>
          <div style="font-size:14px;font-weight:700;color:${grade.color};">${grade.label}</div>
          <div style="font-size:12px;color:${grade.color};opacity:0.8;">Puntuación de calidad</div>
        </div>
        <div style="flex:1;min-width:220px;display:flex;flex-direction:column;gap:12px;">
          <div>
            <div class="flex justify-between" style="margin-bottom:4px;">
              <span style="font-size:13px;color:var(--gray-600);">Tasa de completitud</span>
              <span style="font-size:13px;font-weight:700;">${pct}%</span>
            </div>
            <div class="progress" style="height:10px;"><div class="progress-bar" style="width:${pct}%"></div></div>
          </div>
          <div>
            <div class="flex justify-between" style="margin-bottom:4px;">
              <span style="font-size:13px;color:var(--gray-600);">Puntualidad</span>
              <span style="font-size:13px;font-weight:700;color:${onTimePct>=80?'#15803D':'#92400E'};">${onTimePct}%</span>
            </div>
            <div class="progress" style="height:10px;"><div class="progress-bar" style="width:${onTimePct}%;background:${onTimePct>=80?'var(--success)':'var(--warning)'}"></div></div>
          </div>
        </div>
      </div>
    </div>

    <!-- Stats breakdown -->
    <div class="card">
      <div class="card-header"><h3 style="font-size:15px;"> Mis Estadísticas</h3></div>
      <div class="card-body">
        <div style="display:flex;flex-direction:column;gap:10px;">
          ${[
            ['Total asignadas', total, '', 'var(--gray-50)'],
            ['Completadas', done, '', 'var(--success-light)'],
            ['A tiempo', onTime, '', 'var(--success-light)'],
            ['Vencidas', overdue, '', overdue?'var(--danger-light)':'var(--gray-50)'],
          ].map(([label,val,icon,bg]) => `
            <div class="flex justify-between items-center" style="padding:12px;background:${bg};border-radius:var(--radius-md);">
              <span style="font-size:13px;color:var(--gray-700);">${icon} ${label}</span>
              <span style="font-size:16px;font-weight:800;">${val}</span>
            </div>
          `).join('')}
        </div>
      </div>
    </div>

    <!-- Earnings -->
    <div class="card">
      <div class="card-header"><h3 style="font-size:15px;"> Mis Ingresos</h3></div>
      <div class="card-body">
        <div style="display:flex;flex-direction:column;gap:10px;">
          <div style="padding:16px;background:var(--success-light);border-radius:var(--radius-md);text-align:center;">
            <div style="font-size:11px;color:#15803D;text-transform:uppercase;font-weight:700;margin-bottom:4px;">Cobrado</div>
            <div style="font-size:32px;font-weight:900;color:#15803D;">$${earned.toFixed(2)}</div>
          </div>
          <div style="padding:16px;background:var(--warning-light);border-radius:var(--radius-md);text-align:center;">
            <div style="font-size:11px;color:#92400E;text-transform:uppercase;font-weight:700;margin-bottom:4px;">Por Cobrar</div>
            <div style="font-size:32px;font-weight:900;color:#92400E;">$${owed.toFixed(2)}</div>
          </div>
          <div class="flex justify-between" style="padding:10px;background:var(--gray-50);border-radius:var(--radius-md);">
            <span style="font-size:13px;color:var(--gray-600);">Total generado</span>
            <span style="font-size:15px;font-weight:800;">$${(earned+owed).toFixed(2)}</span>
          </div>
        </div>
      </div>
    </div>
  `;
}

// ===================================
// WORKER CALENDAR
// ===================================
function renderWorkerCalendar() {
  const events = [
    { date: '2026-07-16', title: 'Declaración IVA mensual', type: 'warning', ruc: 'RUC terminados en 1' },
    { date: '2026-07-17', title: 'Declaración IVA mensual', type: 'warning', ruc: 'RUC terminados en 2' },
    { date: '2026-07-22', title: 'Declaración Renta Personas Naturales', type: 'danger', ruc: 'RUC terminados en 7' },
    { date: '2026-07-28', title: 'Retenciones en la fuente', type: 'info', ruc: 'Todos los contribuyentes' },
    { date: '2026-08-01', title: 'Declaración IVA semestral', type: 'primary', ruc: 'Personas naturales' }
  ];

  const container = document.getElementById('workerCalendar');
  if (!container) return;

  container.innerHTML = events.map(ev => {
    const days = daysUntil(ev.date);
    const urgency = days < 0 ? 'badge-danger' : days <= 3 ? 'badge-danger' : days <= 7 ? 'badge-warning' : 'badge-primary';
    return `
      <div class="card" style="transition:transform 0.2s;" onmouseover="this.style.transform='translateY(-3px)'" onmouseout="this.style.transform=''">
        <div class="card-body">
          <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;margin-bottom:10px;">
            <div style="font-size:24px;"></div>
            <span class="badge ${urgency}">${days < 0 ? 'Vencido' : days === 0 ? 'HOY' : `${days}d`}</span>
          </div>
          <div style="font-size:14px;font-weight:700;color:var(--gray-900);margin-bottom:4px;">${ev.title}</div>
          <div style="font-size:12px;color:var(--gray-500);margin-bottom:10px;">${ev.ruc}</div>
          <div style="font-size:13px;font-weight:600;color:var(--primary-dark);"> ${formatDate(ev.date)}</div>
        </div>
      </div>
    `;
  }).join('');
}

// ===================================
// TASK DETAIL MODAL (Worker)
// ===================================
function openWorkerTaskDetail(taskId) {
  const data = getData();
  const task = data.tasks.find(t => t.id === taskId);
  if (!task) return;

  const cat = getCategoryById(task.category);

  document.getElementById('wTaskTitle').textContent = task.title;

  document.getElementById('wTaskBody').innerHTML = `
    <div style="display:flex;flex-direction:column;gap:16px;">
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        ${statusBadge(task.status)}
        ${priorityBadge(task.priority)}
        ${cat ? `<span class="badge badge-gray">${cat.icon} ${cat.name}</span>` : ''}
      </div>

      ${task.description ? `<div style="padding:12px;background:var(--gray-50);border-radius:var(--radius-md);font-size:13px;color:var(--gray-700);line-height:1.6;">${task.description}</div>` : ''}

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
        <div style="padding:10px;background:var(--gray-50);border-radius:var(--radius-md);">
          <div style="font-size:11px;color:var(--gray-400);font-weight:700;text-transform:uppercase;margin-bottom:4px;">Fecha límite</div>
          <div style="font-size:13px;font-weight:600;">${formatDate(task.dueDate)}</div>
          ${dueBadge(task.dueDate)}
        </div>
        <div style="padding:10px;background:var(--gray-50);border-radius:var(--radius-md);">
          <div style="font-size:11px;color:var(--gray-400);font-weight:700;text-transform:uppercase;margin-bottom:4px;">Pago</div>
          <div style="font-size:16px;font-weight:800;">$${task.payment.toFixed(2)}</div>
          <span class="badge ${task.paid ? 'badge-success' : 'badge-warning'}">${task.paid ? 'Pagado' : 'Por cobrar'}</span>
        </div>
      </div>

      <!-- Progress slider -->
      <div>
        <div class="flex justify-between" style="margin-bottom:6px;">
          <label class="form-label" style="margin:0;">Mi progreso</label>
          <span style="font-size:14px;font-weight:700;" id="progressLabel">${task.progress}%</span>
        </div>
        <input type="range" id="progressSlider" min="0" max="100" value="${task.progress}" step="5"
          style="width:100%;accent-color:var(--primary);cursor:pointer;"
          oninput="document.getElementById('progressLabel').textContent=this.value+'%'"
          ${task.status === 'completada' ? 'disabled' : ''}
        />
        <div class="progress" style="margin-top:6px;height:6px;">
          <div class="progress-bar" id="modalProgressBar" style="width:${task.progress}%"></div>
        </div>
      </div>

      <!-- Update status -->
      ${task.status !== 'completada' ? `
        <div>
          <label class="form-label">Actualizar mi estado</label>
          <select class="form-control" id="workerStatusSel">
            <option value="pendiente"   ${task.status==='pendiente'   ?'selected':''}> Pendiente</option>
            <option value="en_progreso" ${task.status==='en_progreso' ?'selected':''}> En progreso</option>
            <option value="revision"    ${task.status==='revision'    ?'selected':''}> Enviar a revisión</option>
            <option value="completada"  ${task.status==='completada'  ?'selected':''}> Completada</option>
          </select>
        </div>
      ` : '<div class="badge badge-success" style="font-size:14px;padding:10px 16px;"> Esta tarea está completada</div>'}

      ${typeof buildCommentsPanel === 'function'
          ? buildCommentsPanel(task.id)
          : `<div style="margin-top:16px;border-top:1px solid var(--gray-100);padding-top:12px;">
              <div style="font-size:13px;font-weight:700;margin-bottom:8px;"> Comentarios</div>
              <div id="commentsList" style="max-height:200px;overflow-y:auto;margin-bottom:8px;"></div>
              <div style="display:flex;gap:8px;">
                <input type="text" id="commentInput" class="form-control" placeholder="Escribe un comentario..." style="flex:1;" onkeydown="if(event.key==='Enter')addComment('${task.id}')" />
                <button class="btn btn-primary btn-sm" onclick="addComment('${task.id}')">Enviar</button>
              </div>
            </div>`
      }
    </div>
  `;

  document.getElementById('wTaskFooter').innerHTML = `
    <button class="btn btn-ghost btn-sm" onclick="closeModal('modalWorkerTask')">Cerrar</button>
    ${task.status !== 'completada' ? `<button class="btn btn-primary btn-sm" onclick="saveWorkerTask('${task.id}')"> Guardar cambios</button>` : ''}
  `;

  openModal('modalWorkerTask');
  setTimeout(() => {
    if (typeof renderComments === 'function') renderComments(task.id);
  }, 100);
  // Sync slider to progress bar
  const slider = document.getElementById('progressSlider');
  if (slider) {
    slider.addEventListener('input', function() {
      const bar = document.getElementById('modalProgressBar');
      if (bar) bar.style.width = this.value + '%';
    });
  }
}

function saveWorkerTask(taskId) {
  const data       = getData();
  const task       = data.tasks.find(t => t.id === taskId);
  if (!task) return;

  const progress = parseInt(document.getElementById('progressSlider')?.value || task.progress);
  const status   = document.getElementById('workerStatusSel')?.value || task.status;

  task.progress = progress;
  task.status   = status;
  if (status === 'completada') { task.progress = 100; task.completedAt = new Date().toISOString(); }

  saveData(data);

  // Refresh local myTasks
  const wId = window._workerId;
  myTasks = data.tasks.filter(t => t.assignedTo === wId);
  const worker = data.users.find(u => u.id === wId);
  if (worker) renderWorkerDashboard(worker, myTasks);

  closeModal('modalWorkerTask');
  showToast('Tarea actualizada correctamente. ', 'success');
}

function addWorkerComment(taskId) {
  const input = document.getElementById('wCommentInput');
  const text  = input?.value.trim();
  if (!text) return;

  const data = getData();
  const task = data.tasks.find(t => t.id === taskId);
  if (!task) return;

  task.comments.push({
    id: generateId(),
    author: window._workerId,
    text,
    date: new Date().toISOString()
  });
  saveData(data);
  input.value = '';
  openWorkerTaskDetail(taskId);
  showToast('Comentario enviado. ', 'success');
}

// ---- Filter my tasks ----
function filterMyTasks(query) {
  const q   = query.toLowerCase();
  const filtered = myTasks.filter(t => t.title.toLowerCase().includes(q));
  const list = document.getElementById('myTasksList');
  if (list) {
    list.innerHTML = filtered.length
      ? filtered.map(t => workerTaskItemHTML(t)).join('')
      : '<div class="empty-state"><div class="empty-icon"></div><p>Sin resultados.</p></div>';
  }
}

// ---- Worker Notifications ----
function renderWorkerNotifications(notifs) {
  const wId   = window._workerId;
  const mine  = notifs.filter(n => !n.read);
  const dot   = document.getElementById('notifDotW');
  if (dot) dot.style.display = mine.length > 0 ? 'block' : 'none';

  const list = document.getElementById('workerNotifList');
  if (!list) return;
  list.innerHTML = notifs.slice(0,5).map(n => `
    <div style="padding:10px 14px;border-bottom:1px solid var(--gray-100);background:${n.read?'':'var(--primary-xlight)'};">
      <div style="font-size:12px;color:var(--gray-700);">${n.text}</div>
      <div style="font-size:11px;color:var(--gray-400);">Hace ${n.time}</div>
    </div>
  `).join('') || '<div style="padding:20px;text-align:center;color:var(--gray-400);font-size:13px;">Sin notificaciones</div>';
}
