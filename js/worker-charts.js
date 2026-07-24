// ===================================
// MARJIN - Worker Analytics Module
// ===================================

function renderWorkerAnalytics() {
  const data     = getData();
  const wId      = window._workerId;
  if (!wId) return;

  const worker   = data.users.find(u => u.id === wId);
  const myTasks  = data.tasks.filter(t => t.assignedTo === wId);
  const done     = myTasks.filter(t => t.status === 'completada');
  const inProg   = myTasks.filter(t => t.status === 'en_progreso');
  const pending  = myTasks.filter(t => t.status === 'pendiente');
  const overdue  = myTasks.filter(t => t.status === 'vencida');
  const paid     = myTasks.filter(t => t.paid);
  const owed     = myTasks.filter(t => !t.paid && t.payment > 0);

  const totalEarned  = paid.reduce((s,t) => s + t.payment, 0);
  const totalOwed    = owed.reduce((s,t) => s + t.payment, 0);
  const pct          = myTasks.length ? Math.round(done.length / myTasks.length * 100) : 0;
  const onTime       = done.filter(t => t.completedAt && new Date(t.completedAt) <= new Date(t.dueDate+'T23:59:59')).length;
  const punctuality  = done.length ? Math.round(onTime / done.length * 100) : 0;
  const [bg1, bg2]   = avatarColor(worker?.name || 'Worker');

  // ---- KPI Row ----
  const kpiEl = document.getElementById('wAnalyticsKPI');
  if (kpiEl) {
    kpiEl.innerHTML = [
      ['', 'Total Tareas',   myTasks.length,          'var(--primary-xlight)',     'var(--primary-dark)'],
      ['', 'Completadas',    done.length,              'var(--success-light)',       '#15803D'],
      ['⏳', 'En Progreso',   inProg.length,            'var(--warning-light)',       '#92400E'],
      ['', 'Cobrado',       '$' + totalEarned.toFixed(2), 'var(--success-light)',  '#15803D'],
      ['', 'Por Cobrar',   '$' + totalOwed.toFixed(2), 'var(--warning-light)',     '#92400E'],
      [`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>`, 'Puntualidad',  punctuality + '%',          'var(--info-light)',          'var(--primary-dark)'],
    ].map(([icon, label, val, bg, color]) => `
      <div class="stat-card" style="background:${bg};border:none;">
        <div style="font-size:28px;flex-shrink:0;">${icon}</div>
        <div>
          <div class="stat-card-value" style="color:${color};">${val}</div>
          <div class="stat-card-label">${label}</div>
        </div>
      </div>
    `).join('');
  }

  // ---- Charts ----
  renderWDonut(done.length, inProg.length, pending.length, overdue.length);
  renderWEarnings(myTasks);
  renderWMonthly(myTasks);
  renderWPerformance(pct, punctuality, done.length, overdue.length, myTasks.length);
}

// Donut: Task Status
function renderWDonut(done, inProg, pending, overdue) {
  const canvas = document.getElementById('wChartDonut');
  if (!canvas) return;
  if (canvas._chart) canvas._chart.destroy();
  canvas._chart = new Chart(canvas, {
    type: 'doughnut',
    data: {
      labels: ['Completadas', 'En Progreso', 'Pendientes', 'Vencidas'],
      datasets: [{
        data:            [done, inProg, pending, overdue],
        backgroundColor: ['#22C55E', '#F59E0B', '#94A3B8', '#EF4444'],
        borderWidth: 2,
        borderColor: 'transparent',
        hoverOffset: 8
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false, cutout: '70%',
      plugins: {
        legend: { position: 'bottom', labels: { padding: 12, font: { size: 11, family: 'Inter' } } },
        tooltip: { callbacks: { label: ctx => ` ${ctx.label}: ${ctx.raw} tarea${ctx.raw!==1?'s':''}` } }
      }
    }
  });
}

// Bar: Earnings timeline (last 6 months)
function renderWEarnings(tasks) {
  const canvas = document.getElementById('wChartEarnings');
  if (!canvas) return;
  if (canvas._chart) canvas._chart.destroy();

  const months = [];
  const earned = [];
  const owed   = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    const label = d.toLocaleDateString('es-EC', { month: 'short' });
    months.push(label);
    const m = d.getMonth(), y = d.getFullYear();
    const monthTasks = tasks.filter(t => {
      const td = new Date(t.dueDate);
      return td.getMonth() === m && td.getFullYear() === y;
    });
    earned.push(monthTasks.filter(t => t.paid).reduce((s,t)=>s+t.payment, 0));
    owed.push(monthTasks.filter(t => !t.paid).reduce((s,t)=>s+t.payment, 0));
  }

  canvas._chart = new Chart(canvas, {
    type: 'bar',
    data: {
      labels: months,
      datasets: [
        { label: 'Cobrado', data: earned, backgroundColor: 'rgba(34,197,94,0.8)', borderRadius: 6 },
        { label: 'Pendiente', data: owed, backgroundColor: 'rgba(245,158,11,0.6)', borderRadius: 6 }
      ]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      scales: {
        x: { stacked: false, grid: { display: false }, ticks: { font: { size: 10, family: 'Inter' } } },
        y: { beginAtZero: true, ticks: { callback: v => '$'+v, font: { size: 10, family: 'Inter' } }, grid: { color: 'rgba(0,0,0,0.05)' } }
      },
      plugins: { legend: { position: 'bottom', labels: { font: { size: 11, family: 'Inter' } } } }
    }
  });
}

// Line: Tasks per month
function renderWMonthly(tasks) {
  const canvas = document.getElementById('wChartMonthly');
  if (!canvas) return;
  if (canvas._chart) canvas._chart.destroy();

  const months = [];
  const counts = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    months.push(d.toLocaleDateString('es-EC', { month: 'short', year: '2-digit' }));
    const m = d.getMonth(), y = d.getFullYear();
    counts.push(tasks.filter(t => {
      const td = new Date(t.createdAt || t.dueDate);
      return td.getMonth() === m && td.getFullYear() === y;
    }).length);
  }

  canvas._chart = new Chart(canvas, {
    type: 'line',
    data: {
      labels: months,
      datasets: [{
        label: 'Tareas recibidas',
        data: counts,
        borderColor: '#29B6F6',
        backgroundColor: 'rgba(41,182,246,0.08)',
        tension: 0.4, fill: true, pointRadius: 5,
        pointBackgroundColor: '#29B6F6', pointBorderColor: 'white', pointBorderWidth: 2
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      scales: {
        x: { grid: { display: false }, ticks: { font: { size: 10, family: 'Inter' } } },
        y: { beginAtZero: true, ticks: { stepSize: 1, font: { size: 10, family: 'Inter' } }, grid: { color: 'rgba(0,0,0,0.05)' } }
      },
      plugins: { legend: { display: false } }
    }
  });
}

// Radar: Performance dimensions
function renderWPerformance(completion, punctuality, completed, overdue, total) {
  const canvas = document.getElementById('wChartPerformance');
  if (!canvas) return;
  if (canvas._chart) canvas._chart.destroy();

  const velocity = total ? Math.min(100, Math.round((completed / Math.max(total * 0.8, 1)) * 100)) : 0;
  const quality  = Math.max(0, 100 - (overdue * 15));
  const activity = Math.min(100, total * 10);

  canvas._chart = new Chart(canvas, {
    type: 'radar',
    data: {
      labels: ['Completación', 'Puntualidad', 'Velocidad', 'Calidad', 'Actividad'],
      datasets: [{
        label: 'Mi rendimiento',
        data: [completion, punctuality, velocity, quality, activity],
        backgroundColor: 'rgba(41,182,246,0.15)',
        borderColor: '#29B6F6',
        pointBackgroundColor: '#29B6F6',
        pointBorderColor: 'white', pointBorderWidth: 2, pointRadius: 5
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      scales: {
        r: {
          min: 0, max: 100, beginAtZero: true,
          ticks: { display: false },
          pointLabels: { font: { size: 10, family: 'Inter' } },
          grid: { color: 'rgba(0,0,0,0.08)' }
        }
      },
      plugins: { legend: { display: false } }
    }
  });
}
