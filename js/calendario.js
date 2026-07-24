// ===================================
// MARJIN - Calendario Visual de Tareas
// ===================================

let calendarState = {
  year:  new Date().getFullYear(),
  month: new Date().getMonth() // 0-indexed
};

const MONTHS_ES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
const DAYS_ES   = ['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'];

// ---- Render full calendar ---- //
function renderCalendarioVisual(tasks, containerId) {
  const { year, month } = calendarState;
  const container = document.getElementById(containerId);
  if (!container) return;

  container.innerHTML = `
    <!-- Header controls -->
    <div class="calendar-grid-header">
      <button class="btn btn-secondary btn-sm" onclick="changeMonth(-1,'${containerId}')">← Anterior</button>
      <div>
        <div class="calendar-month-label">${MONTHS_ES[month]} ${year}</div>
      </div>
      <button class="btn btn-secondary btn-sm" onclick="changeMonth(1,'${containerId}')">Siguiente →</button>
    </div>

    <!-- Legend -->
    <div style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:14px;">
      ${[
        ['pendiente','#92400E','#FEF3C7','Pendiente'],
        ['en_progreso','#1E40AF','#DBEAFE','En Progreso'],
        ['completada','#166534','#DCFCE7','Completada'],
        ['vencida','#991B1B','#FEE2E2','Vencida'],
      ].map(([,tc,bg,label]) => `
        <div style="display:flex;align-items:center;gap:5px;">
          <span style="width:12px;height:12px;border-radius:3px;background:${bg};border:1px solid ${tc}22;display:inline-block;"></span>
          <span style="font-size:11px;color:var(--gray-600);">${label}</span>
        </div>
      `).join('')}
    </div>

    <!-- Calendar grid -->
    <div class="cal-grid" id="calInnerGrid"></div>

    <!-- Tasks this month -->
    <div style="margin-top:20px;">
      <h3 style="font-size:14px;font-weight:700;color:var(--gray-700);margin-bottom:10px;"> Tareas de ${MONTHS_ES[month]}</h3>
      <div id="monthTaskList" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:10px;"></div>
    </div>
  `;

  buildCalendarGrid(tasks, year, month, containerId);
}

function buildCalendarGrid(tasks, year, month, containerId) {
  const grid = document.getElementById('calInnerGrid');
  if (!grid) return;

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevMonthDays = new Date(year, month, 0).getDate();
  const today = new Date();

  let html = DAYS_ES.map(d => `<div class="cal-day-label">${d}</div>`).join('');

  // Task map: date string -> tasks[]
  const taskMap = {};
  tasks.forEach(t => {
    if (!t.dueDate) return;
    const d = new Date(t.dueDate + 'T12:00:00');
    if (d.getFullYear() === year && d.getMonth() === month) {
      const key = d.getDate();
      if (!taskMap[key]) taskMap[key] = [];
      taskMap[key].push(t);
    }
  });

  // Previous month fill
  for (let i = firstDay - 1; i >= 0; i--) {
    html += `<div class="cal-cell other-month">
      <div class="cal-day-num" style="color:var(--gray-300);">${prevMonthDays - i}</div>
    </div>`;
  }

  // Current month days
  for (let day = 1; day <= daysInMonth; day++) {
    const isToday   = today.getDate() === day && today.getMonth() === month && today.getFullYear() === year;
    const dayOfWeek = new Date(year, month, day).getDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
    const dayTasks  = taskMap[day] || [];
    const maxShow   = 3;
    const extra     = dayTasks.length - maxShow;

    const taskChips = dayTasks.slice(0, maxShow).map(t => `
      <span class="cal-task-chip ${t.status}" onclick="event.stopPropagation();openTaskDetailCal('${t.id}')" title="${t.title}">
        ${t.title.length > 14 ? t.title.slice(0,14)+'…' : t.title}
      </span>
    `).join('');

    html += `
      <div class="cal-cell ${isToday?'today':''} ${isWeekend?'weekend':''}"
        onclick="showDayTasks(${day},${month},${year},'${containerId}')">
        <div class="cal-day-num">${day}</div>
        ${taskChips}
        ${extra > 0 ? `<span class="cal-more">+${extra} más</span>` : ''}
      </div>
    `;
  }

  // Next month fill
  const totalCells = firstDay + daysInMonth;
  const remaining  = totalCells % 7 === 0 ? 0 : 7 - (totalCells % 7);
  for (let i = 1; i <= remaining; i++) {
    html += `<div class="cal-cell other-month">
      <div class="cal-day-num" style="color:var(--gray-300);">${i}</div>
    </div>`;
  }

  grid.innerHTML = html;

  // Render month task list
  const allMonthTasks = tasks.filter(t => {
    if (!t.dueDate) return false;
    const d = new Date(t.dueDate + 'T12:00:00');
    return d.getFullYear() === year && d.getMonth() === month;
  });
  renderMonthTaskList(allMonthTasks);
}

function renderMonthTaskList(tasks) {
  const listEl = document.getElementById('monthTaskList');
  if (!listEl) return;

  if (!tasks.length) {
    listEl.innerHTML = `<div class="empty-state" style="grid-column:1/-1;padding:20px;"><div class="empty-icon"></div><p>No hay tareas para este mes.</p></div>`;
    return;
  }

  listEl.innerHTML = tasks.sort((a,b) => new Date(a.dueDate)-new Date(b.dueDate)).map(t => {
    const worker = getUserById(t.assignedTo);
    const [bg1,bg2] = avatarColor(worker?.name);
    return `
      <div style="display:flex;align-items:center;gap:10px;padding:10px 14px;background:var(--white);border-radius:var(--radius-md);border:1px solid var(--gray-100);cursor:pointer;transition:all var(--transition);"
        onmouseover="this.style.boxShadow='var(--shadow-md)';this.style.transform='translateX(2px)'"
        onmouseout="this.style.boxShadow='';this.style.transform=''"
        onclick="openTaskDetailCal('${t.id}')">
        <div style="width:4px;height:40px;border-radius:4px;flex-shrink:0;background:${t.status==='completada'?'var(--success)':t.status==='vencida'?'var(--danger)':t.status==='en_progreso'?'var(--primary)':'var(--warning)'};"></div>
        <div style="flex:1;min-width:0;">
          <div style="font-size:13px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${t.title}</div>
          <div style="font-size:11px;color:var(--gray-400);"> ${formatDate(t.dueDate)} · ${priorityLabel(t.priority)}</div>
        </div>
        <div style="display:flex;align-items:center;gap:8px;">
          ${statusBadge(t.status)}
          <div class="avatar avatar-sm" style="background:linear-gradient(135deg,${bg1},${bg2});color:white;font-weight:700;">${avatarInitials(worker?.name)}</div>
        </div>
      </div>
    `;
  }).join('');
}

// ---- Show tasks for a specific day (in a toast/mini modal) ----
function showDayTasks(day, month, year, containerId) {
  const data  = getData();
  const dayTasks = data.tasks.filter(t => {
    if (!t.dueDate) return false;
    const d = new Date(t.dueDate + 'T12:00:00');
    return d.getDate() === day && d.getMonth() === month && d.getFullYear() === year;
  });

  if (!dayTasks.length) return;

  const dateStr = new Date(year, month, day).toLocaleDateString('es-EC', { weekday:'long', day:'numeric', month:'long' });
  showToast(`${dateStr}: ${dayTasks.length} tarea${dayTasks.length!==1?'s':''}`, 'info');
}

// ---- Navigate months ----
function changeMonth(dir, containerId) {
  calendarState.month += dir;
  if (calendarState.month > 11) { calendarState.month = 0; calendarState.year++; }
  if (calendarState.month < 0)  { calendarState.month = 11; calendarState.year--; }
  const data  = getData();
  renderCalendarioVisual(data.tasks, containerId);
}

// ---- Open task detail from calendar ----
function openTaskDetailCal(taskId) {
  if (typeof openTaskDetail === 'function') openTaskDetail(taskId);
  else if (typeof openWorkerTaskDetail === 'function') openWorkerTaskDetail(taskId);
}

// ---- Priority label helper ----
function priorityLabel(p) {
  const labels = { baja:' Baja', media:' Media', alta:' Alta', urgente:' Urgente' };
  return labels[p] || p;
}
