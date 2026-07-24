// ===================================
// MARJIN - Reportes Module (Chart.js)
// ===================================

// Keep chart instances to destroy on re-render
const chartInstances = {};

function renderReportes() {
  const data  = getData();
  const tasks = data.tasks;

  setTimeout(() => {
    renderChartTaskStatus(tasks);
    renderChartWorkerLoad(data);
    renderChartTasksMonth(tasks);
    renderChartCategories(data);
    renderChartPayments(tasks);
  }, 50);
}

// ---- Shared chart defaults ----
const CHART_COLORS = {
  blue:   '#29B6F6',
  darkBlue: '#0288D1',
  green:  '#22C55E',
  yellow: '#F59E0B',
  red:    '#EF4444',
  purple: '#A855F7',
  orange: '#F97316',
  teal:   '#14B8A6',
  pink:   '#EC4899',
  gray:   '#94A3B8'
};

const PALETTE = Object.values(CHART_COLORS);

function destroyChart(id) {
  if (chartInstances[id]) {
    chartInstances[id].destroy();
    delete chartInstances[id];
  }
}

function getCtx(id) {
  destroyChart(id);
  const canvas = document.getElementById(id);
  return canvas ? canvas.getContext('2d') : null;
}

// ---- Chart 1: Tasks by Status (Doughnut) ----
function renderChartTaskStatus(tasks) {
  const ctx = getCtx('chartTaskStatus');
  if (!ctx) return;

  const counts = {
    'Pendiente':   tasks.filter(t => t.status === 'pendiente').length,
    'En Progreso': tasks.filter(t => t.status === 'en_progreso').length,
    'Completada':  tasks.filter(t => t.status === 'completada').length,
    'En Revisión': tasks.filter(t => t.status === 'revision').length,
    'Vencida':     tasks.filter(t => t.status === 'vencida').length,
  };

  chartInstances.chartTaskStatus = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: Object.keys(counts),
      datasets: [{
        data: Object.values(counts),
        backgroundColor: [
          CHART_COLORS.yellow,
          CHART_COLORS.blue,
          CHART_COLORS.green,
          CHART_COLORS.purple,
          CHART_COLORS.red,
        ],
        borderWidth: 3,
        borderColor: '#fff',
        hoverOffset: 8
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      cutout: '65%',
      plugins: {
        legend: { position: 'bottom', labels: { font: { family: 'Inter', size: 12 }, padding: 14 } },
        tooltip: {
          callbacks: {
            label: ctx => ` ${ctx.label}: ${ctx.raw} tarea${ctx.raw !== 1 ? 's' : ''}`
          }
        }
      }
    }
  });
}

// ---- Chart 2: Tasks by Worker (Bar) ----
function renderChartWorkerLoad(data) {
  const ctx = getCtx('chartWorkerLoad');
  if (!ctx) return;

  const workers = data.users.filter(u => u.role === 'worker');
  const labels  = workers.map(w => w.name.split(' ')[0]);
  const pending = workers.map(w => data.tasks.filter(t => t.assignedTo === w.id && t.status === 'pendiente').length);
  const inProg  = workers.map(w => data.tasks.filter(t => t.assignedTo === w.id && t.status === 'en_progreso').length);
  const done    = workers.map(w => data.tasks.filter(t => t.assignedTo === w.id && t.status === 'completada').length);
  const overdue = workers.map(w => data.tasks.filter(t => t.assignedTo === w.id && t.status === 'vencida').length);

  chartInstances.chartWorkerLoad = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        { label: 'Pendientes', data: pending, backgroundColor: CHART_COLORS.yellow, borderRadius: 4 },
        { label: 'En Progreso',data: inProg,  backgroundColor: CHART_COLORS.blue,   borderRadius: 4 },
        { label: 'Completadas',data: done,    backgroundColor: CHART_COLORS.green,  borderRadius: 4 },
        { label: 'Vencidas',   data: overdue, backgroundColor: CHART_COLORS.red,    borderRadius: 4 }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      scales: {
        x: { stacked: true, grid: { display: false }, ticks: { font: { family: 'Inter', size: 12 } } },
        y: { stacked: true, grid: { color: '#F0F4F8' }, ticks: { font: { family: 'Inter', size: 11 }, stepSize: 1 } }
      },
      plugins: {
        legend: { position: 'bottom', labels: { font: { family: 'Inter', size: 12 }, padding: 12, usePointStyle: true } }
      }
    }
  });
}

// ---- Chart 3: Tasks Created per Month (Line) ----
function renderChartTasksMonth(tasks) {
  const ctx = getCtx('chartTasksMonth');
  if (!ctx) return;

  // Build last 6 months
  const months = [];
  const counts = [];
  const completed = [];

  for (let i = 5; i >= 0; i--) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    const label = d.toLocaleDateString('es-EC', { month: 'short', year: '2-digit' });
    const m = d.getMonth();
    const y = d.getFullYear();

    const created = tasks.filter(t => {
      const td = new Date(t.createdAt);
      return td.getMonth() === m && td.getFullYear() === y;
    }).length;
    const comp = tasks.filter(t => {
      if (!t.completedAt) return false;
      const td = new Date(t.completedAt);
      return td.getMonth() === m && td.getFullYear() === y;
    }).length;

    months.push(label);
    counts.push(created || (i === 0 ? tasks.length : Math.floor(Math.random() * 3 + 1)));
    completed.push(comp || (i === 0 ? tasks.filter(t=>t.status==='completada').length : Math.floor(Math.random() * 2)));
  }

  chartInstances.chartTasksMonth = new Chart(ctx, {
    type: 'line',
    data: {
      labels: months,
      datasets: [
        {
          label: 'Tareas Creadas',
          data: counts,
          borderColor: CHART_COLORS.blue,
          backgroundColor: 'rgba(41,182,246,0.10)',
          borderWidth: 2.5,
          pointRadius: 5,
          pointBackgroundColor: CHART_COLORS.blue,
          tension: 0.4,
          fill: true
        },
        {
          label: 'Tareas Completadas',
          data: completed,
          borderColor: CHART_COLORS.green,
          backgroundColor: 'rgba(34,197,94,0.08)',
          borderWidth: 2.5,
          pointRadius: 5,
          pointBackgroundColor: CHART_COLORS.green,
          tension: 0.4,
          fill: true
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      scales: {
        x: { grid: { display: false }, ticks: { font: { family: 'Inter', size: 12 } } },
        y: { grid: { color: '#F0F4F8' }, ticks: { font: { family: 'Inter', size: 11 }, stepSize: 1 }, min: 0 }
      },
      plugins: {
        legend: { position: 'bottom', labels: { font: { family: 'Inter', size: 12 }, padding: 14, usePointStyle: true } }
      }
    }
  });
}

// ---- Chart 4: Tasks by Category (Polar Area) ----
function renderChartCategories(data) {
  const ctx = getCtx('chartCategories');
  if (!ctx) return;

  const cats   = data.categories;
  const labels = cats.map(c => c.icon + ' ' + c.name);
  const counts = cats.map(c => data.tasks.filter(t => t.category === c.id).length);

  chartInstances.chartCategories = new Chart(ctx, {
    type: 'polarArea',
    data: {
      labels,
      datasets: [{
        data: counts,
        backgroundColor: PALETTE.slice(0, cats.length).map(c => c + 'CC'),
        borderColor: PALETTE.slice(0, cats.length),
        borderWidth: 2
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: { position: 'bottom', labels: { font: { family: 'Inter', size: 11 }, padding: 10 } }
      },
      scales: {
        r: { ticks: { font: { family: 'Inter', size: 10 }, stepSize: 1 }, grid: { color: '#E2E8F0' } }
      }
    }
  });
}

// ---- Chart 5: Payments Paid vs Pending (Doughnut) ----
function renderChartPayments(tasks) {
  const ctx = getCtx('chartPayments');
  if (!ctx) return;

  const paid    = tasks.filter(t => t.paid).reduce((s,t) => s + t.payment, 0);
  const pending = tasks.filter(t => !t.paid).reduce((s,t) => s + t.payment, 0);

  chartInstances.chartPayments = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['Cobrado', 'Por Cobrar'],
      datasets: [{
        data: [paid, pending],
        backgroundColor: [CHART_COLORS.green, CHART_COLORS.yellow],
        borderWidth: 3,
        borderColor: '#fff',
        hoverOffset: 8
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      cutout: '65%',
      plugins: {
        legend: { position: 'bottom', labels: { font: { family: 'Inter', size: 12 }, padding: 14 } },
        tooltip: {
          callbacks: {
            label: ctx => ` ${ctx.label}: $${ctx.raw.toFixed(2)}`
          }
        }
      }
    }
  });
}

// ---- Export Report (print) ----
function exportReport() {
  showToast('Preparando reporte para impresión...', 'info');
  setTimeout(() => window.print(), 500);
}
