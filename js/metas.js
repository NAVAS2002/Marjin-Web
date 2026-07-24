// ===================================
// MARJIN - Goals / Metas Mensuales
// ===================================

const GOALS_KEY = 'marjin_goals';

function getGoals() {
  const raw = localStorage.getItem(GOALS_KEY);
  if (raw) return JSON.parse(raw);
  return {
    tasksMonthly:   10,
    revenueMonthly: 500,
    completionRate: 85,
    updatedAt: new Date().toISOString()
  };
}
function saveGoals(g) {
  g.updatedAt = new Date().toISOString();
  localStorage.setItem(GOALS_KEY, JSON.stringify(g));
}

// ---- Render Goals Section ----
function renderGoals() {
  const container = document.getElementById('goalsContent');
  if (!container) return;

  const goals = getGoals();
  const data  = getData();
  const today = new Date();
  const month = today.getMonth();
  const year  = today.getFullYear();

  // Calculate current month stats
  const monthTasks = data.tasks.filter(t => {
    const d = new Date(t.createdAt || t.dueDate);
    return d.getMonth() === month && d.getFullYear() === year;
  });
  const doneTasks   = monthTasks.filter(t => t.status === 'completada');
  const monthRevenue = data.tasks.filter(t => {
    const d = new Date(t.dueDate);
    return d.getMonth() === month && d.getFullYear() === year && t.paid;
  }).reduce((s,t) => s + t.payment, 0);
  const allDone  = data.tasks.filter(t => t.status === 'completada').length;
  const compRate = data.tasks.length ? Math.round(allDone / data.tasks.length * 100) : 0;

  const monthName = today.toLocaleDateString('es-EC', { month: 'long', year: 'numeric' });

  const kpis = [
    {
      icon: '', label: 'Tareas este mes',
      current: monthTasks.length, goal: goals.tasksMonthly,
      unit: 'tareas', color: 'var(--primary)',
      field: 'tasksMonthly'
    },
    {
      icon: '', label: 'Ingresos este mes',
      current: monthRevenue, goal: goals.revenueMonthly,
      unit: '$', prefix: '$', color: '#22C55E',
      field: 'revenueMonthly'
    },
    {
      icon: '', label: 'Tasa de completación',
      current: compRate, goal: goals.completionRate,
      unit: '%', suffix: '%', color: '#F59E0B',
      field: 'completionRate'
    },
  ];

  container.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:20px;flex-wrap:wrap;gap:12px;">
      <div>
        <h2 style="font-size:18px;font-weight:800;color:var(--gray-900);margin-bottom:2px;">Metas de ${monthName}</h2>
        <p style="font-size:12px;color:var(--gray-400);">Progreso actual vs. objetivos definidos. Última actualización: ${new Date(goals.updatedAt).toLocaleDateString('es-EC')}</p>
      </div>
      <button class="btn btn-primary btn-sm" onclick="openGoalsEditor()">️ Editar metas</button>
    </div>

    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:16px;margin-bottom:24px;">
      ${kpis.map(k => {
        const pct     = Math.min(Math.round(k.current / k.goal * 100), 100);
        const reached = k.current >= k.goal;
        const displayCurrent = k.prefix ? `${k.prefix}${typeof k.current === 'number' ? k.current.toFixed(2) : k.current}` : `${k.current}${k.suffix || ''}`;
        const displayGoal    = k.prefix ? `${k.prefix}${k.goal}` : `${k.goal}${k.suffix || ''}`;
        return `
          <div class="card" style="position:relative;overflow:hidden;">
            <div style="position:absolute;top:0;left:0;width:${pct}%;height:3px;background:${k.color};transition:width 1s ease;"></div>
            <div class="card-body">
              <div style="display:flex;align-items:center;gap:12px;margin-bottom:16px;">
                <div style="width:44px;height:44px;border-radius:12px;background:${k.color}22;display:flex;align-items:center;justify-content:center;font-size:22px;flex-shrink:0;">${k.icon}</div>
                <div>
                  <div style="font-size:12px;color:var(--gray-500);font-weight:600;text-transform:uppercase;letter-spacing:0.5px;">${k.label}</div>
                  <div style="font-size:26px;font-weight:900;color:var(--gray-900);line-height:1.1;">${displayCurrent}</div>
                </div>
              </div>
              <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:6px;">
                <span style="color:var(--gray-500);">Meta: <strong>${displayGoal}</strong></span>
                <span style="color:${reached ? '#22C55E' : k.color};font-weight:700;">${pct}%</span>
              </div>
              <div class="progress" style="height:8px;">
                <div class="progress-bar" style="width:${pct}%;background:${k.color};"></div>
              </div>
              ${reached
                ? `<div style="margin-top:8px;font-size:12px;color:#22C55E;font-weight:700;"> ¡Meta alcanzada!</div>`
                : `<div style="margin-top:8px;font-size:12px;color:var(--gray-400);">Faltan ${displayGoal} - ${displayCurrent.replace('$','')}</div>`
              }
            </div>
          </div>
        `;
      }).join('')}
    </div>

    <!-- Worker breakdown -->
    <div class="card">
      <div class="card-header"><h3 style="font-size:15px;">‍ Rendimiento del equipo este mes</h3></div>
      <div class="card-body" style="padding:0;">
        ${data.users.filter(u => u.role === 'worker').map(w => {
          const wTasks  = monthTasks.filter(t => t.assignedTo === w.id);
          const wDone   = wTasks.filter(t => t.status === 'completada').length;
          const wPct    = wTasks.length ? Math.round(wDone / wTasks.length * 100) : 0;
          const wRev    = wTasks.filter(t => t.paid).reduce((s,t) => s+t.payment, 0);
          const [bg1,bg2] = avatarColor(w.name);
          return `
            <div style="display:flex;align-items:center;gap:14px;padding:14px 18px;border-bottom:1px solid var(--gray-100);">
              <div class="avatar" style="background:linear-gradient(135deg,${bg1},${bg2});color:white;font-weight:700;font-size:13px;flex-shrink:0;">
                ${avatarInitials(w.name)}
              </div>
              <div style="flex:1;min-width:0;">
                <div style="font-size:13px;font-weight:700;color:var(--gray-900);margin-bottom:6px;">${w.name}</div>
                <div class="progress" style="height:6px;">
                  <div class="progress-bar" style="width:${wPct}%;"></div>
                </div>
              </div>
              <div style="text-align:right;flex-shrink:0;">
                <div style="font-size:14px;font-weight:700;">${wDone}/${wTasks.length} tareas</div>
                <div style="font-size:11px;color:#22C55E;font-weight:600;">$${wRev.toFixed(2)} cobrado</div>
              </div>
            </div>
          `;
        }).join('') || '<div style="padding:24px;text-align:center;color:var(--gray-400);">Sin trabajadoras registradas.</div>'}
      </div>
    </div>
  `;
}

// ---- Goals Editor Modal ----
function openGoalsEditor() {
  const goals = getGoals();
  if (document.getElementById('goalsEditorModal')) return;

  const modal = document.createElement('div');
  modal.id = 'goalsEditorModal';
  modal.className = 'modal-overlay';
  modal.style.cssText = 'display:flex;';
  modal.innerHTML = `
    <div class="modal" style="max-width:440px;">
      <div class="modal-header">
        <h3 style="font-size:16px;"> Editar Metas Mensuales</h3>
        <button class="modal-close" onclick="closeGoalsEditor()"></button>
      </div>
      <div class="modal-body" style="display:flex;flex-direction:column;gap:16px;">
        <div class="form-group">
          <label class="form-label"> Tareas mensuales (meta)</label>
          <input type="number" id="goalTasks" class="form-control" value="${goals.tasksMonthly}" min="1" max="200" />
        </div>
        <div class="form-group">
          <label class="form-label"> Ingresos mensuales — meta ($)</label>
          <input type="number" id="goalRevenue" class="form-control" value="${goals.revenueMonthly}" min="0" step="10" />
        </div>
        <div class="form-group">
          <label class="form-label"> Tasa de completación mínima (%)</label>
          <input type="number" id="goalCompletion" class="form-control" value="${goals.completionRate}" min="0" max="100" />
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-ghost btn-sm" onclick="closeGoalsEditor()">Cancelar</button>
        <button class="btn btn-primary btn-sm" onclick="saveGoalsFromEditor()"> Guardar metas</button>
      </div>
    </div>
  `;
  modal.addEventListener('click', e => { if (e.target === modal) closeGoalsEditor(); });
  document.body.appendChild(modal);
  document.body.style.overflow = 'hidden';
}

function closeGoalsEditor() {
  document.getElementById('goalsEditorModal')?.remove();
  document.body.style.overflow = '';
}

function saveGoalsFromEditor() {
  const g = getGoals();
  g.tasksMonthly   = parseInt(document.getElementById('goalTasks')?.value)   || 10;
  g.revenueMonthly = parseFloat(document.getElementById('goalRevenue')?.value) || 500;
  g.completionRate = parseInt(document.getElementById('goalCompletion')?.value) || 85;
  saveGoals(g);
  closeGoalsEditor();
  renderGoals();
  if (typeof logAudit === 'function') logAudit('Metas mensuales actualizadas', 'general');
  showToast('Metas guardadas correctamente ', 'success');
}
