// ===================================
// MARJIN - Notification Center
// Centro completo de notificaciones
// ===================================

// ---- Tipos de notificación ----
const NOTIF_ICONS = {
  tarea:     { icon: '', color: '#29B6F6', bg: '#E1F5FE' },
  pago:      { icon: '', color: '#22C55E', bg: '#DCFCE7' },
  mensaje:   { icon: '', color: '#7C3AED', bg: '#EDE9FE' },
  sri:       { icon: '', color: '#EF4444', bg: '#FEE2E2' },
  sistema:   { icon: '️', color: '#64748B', bg: '#F1F5F9' },
  meta:      { icon: '', color: '#F59E0B', bg: '#FEF3C7' },
};

// ---- SRI urgency badge for sidebar ----
function updateSRIBadge() {
  const badge = document.getElementById('sriNavBadge');
  if (!badge) return;

  const today = new Date();
  const in7   = new Date(today); in7.setDate(today.getDate() + 7);
  const todayStr = today.toISOString().slice(0,10);
  const in7Str   = in7.toISOString().slice(0,10);

  // Use SRI_DEADLINES from calendario-sri.js if available
  if (typeof SRI_DEADLINES === 'undefined') return;
  const urgent = SRI_DEADLINES.filter(e => e.date >= todayStr && e.date <= in7Str);
  if (urgent.length > 0) {
    badge.textContent = urgent.length;
    badge.style.display = 'inline';
  } else {
    badge.style.display = 'none';
  }
}

// ---- Full Notification Center Page ----
function renderNotifCenter() {
  const container = document.getElementById('notifCenterContent');
  if (!container) return;

  const data = getData();
  const notifs = [...(data.notifications || [])].sort((a,b) => new Date(b.ts) - new Date(a.ts));

  // Stats
  const unread   = notifs.filter(n => !n.read).length;
  const today    = new Date().toISOString().slice(0,10);
  const todayN   = notifs.filter(n => n.ts?.startsWith(today)).length;

  container.innerHTML = `
    <div class="stats-grid" style="margin-bottom:20px;">
      <div class="stat-card">
        <div class="stat-icon-box" style="background:#EDE9FE;color:#8B5CF6;"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg></div>
        <div><div class="stat-card-value">${notifs.length}</div><div class="stat-card-label">Total</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon-box" style="background:#FEE2E2;color:var(--danger);"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline></svg></div>
        <div><div class="stat-card-value">${unread}</div><div class="stat-card-label">Sin leer</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon-box" style="background:#E1F5FE;color:var(--primary);"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg></div>
        <div><div class="stat-card-value">${todayN}</div><div class="stat-card-label">Hoy</div></div>
      </div>
    </div>

    <div class="card">
      <div class="card-header" style="justify-content:space-between;">
        <h3 style="font-size:15px;"> Historial de Notificaciones</h3>
        <div style="display:flex;gap:8px;">
          <button class="btn btn-secondary btn-sm" onclick="markAllNotifsRead()"> Marcar todas leídas</button>
          <button class="btn btn-ghost btn-sm" style="color:var(--danger);" onclick="clearAllNotifs()">️ Limpiar</button>
        </div>
      </div>
      <div class="card-body" style="padding:0;max-height:600px;overflow-y:auto;">
        ${notifs.length === 0
          ? `<div style="padding:48px;text-align:center;color:var(--gray-400);">
               <div style="font-size:48px;margin-bottom:12px;"></div>
               <p style="font-size:14px;">No hay notificaciones todavía.</p>
             </div>`
          : notifs.map(n => renderNotifItem(n)).join('')
        }
      </div>
    </div>

    <!-- SRI upcoming alert -->
    ${buildSRIAlertCard()}
  `;
}

function renderNotifItem(n) {
  const meta    = NOTIF_ICONS[n.type] || NOTIF_ICONS.sistema;
  const ts      = n.ts ? new Date(n.ts).toLocaleString('es-EC', { day:'numeric', month:'short', hour:'2-digit', minute:'2-digit' }) : '—';
  const unread  = !n.read;

  return `
    <div style="display:flex;align-items:flex-start;gap:14px;padding:14px 18px;border-bottom:1px solid var(--gray-100);
      background:${unread ? 'var(--primary-xlight)' : 'transparent'};transition:background 0.2s;"
      onmouseover="this.style.background='var(--gray-50)'" onmouseout="this.style.background='${unread?'var(--primary-xlight)':'transparent'}'">
      <div style="width:38px;height:38px;border-radius:10px;background:${meta.bg};display:flex;align-items:center;justify-content:center;font-size:18px;flex-shrink:0;">
        ${meta.icon}
      </div>
      <div style="flex:1;min-width:0;">
        <div style="font-size:13px;font-weight:${unread?'700':'500'};color:var(--gray-900);margin-bottom:2px;">${n.message || n.text || '—'}</div>
        <div style="font-size:11px;color:var(--gray-400);">${ts}</div>
      </div>
      ${unread ? `<div style="width:8px;height:8px;border-radius:50%;background:var(--primary);flex-shrink:0;margin-top:6px;"></div>` : ''}
    </div>
  `;
}

function buildSRIAlertCard() {
  if (typeof SRI_DEADLINES === 'undefined') return '';
  const today  = new Date();
  const in14   = new Date(today); in14.setDate(today.getDate() + 14);
  const todayStr = today.toISOString().slice(0,10);
  const in14Str  = in14.toISOString().slice(0,10);

  const upcoming = SRI_DEADLINES
    .filter(e => e.date >= todayStr && e.date <= in14Str)
    .sort((a,b) => a.date.localeCompare(b.date));

  if (!upcoming.length) return '';

  return `
    <div class="card" style="margin-top:16px;border-left:4px solid #EF4444;">
      <div class="card-header"><h3 style="font-size:15px;">️ Vencimientos SRI próximos (14 días)</h3></div>
      <div class="card-body" style="padding:0;">
        ${upcoming.map(e => {
          const days = Math.ceil((new Date(e.date) - today) / 86400000);
          const meta = typeof SRI_TYPES !== 'undefined' ? SRI_TYPES[e.type] : { icon:'', color:'#EF4444', bg:'#FEE2E2', label:e.type };
          return `
            <div style="display:flex;align-items:center;gap:12px;padding:12px 16px;border-bottom:1px solid var(--gray-100);">
              <div style="width:36px;height:36px;border-radius:8px;background:${meta.bg};display:flex;align-items:center;justify-content:center;font-size:16px;">${meta.icon}</div>
              <div style="flex:1;">
                <div style="font-size:13px;font-weight:600;">${e.title}</div>
                <div style="font-size:11px;color:var(--gray-400);">${new Date(e.date+'T00:00:00').toLocaleDateString('es-EC',{weekday:'long',day:'numeric',month:'long'})}</div>
              </div>
              <span style="font-size:12px;font-weight:700;color:${days<=3?'#EF4444':'#F59E0B'};">${days===0?'¡Hoy!':days+'d'}</span>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

function markAllNotifsRead() {
  const data = getData();
  (data.notifications || []).forEach(n => n.read = true);
  saveData(data);
  renderNotifCenter();
  // Update badge
  const dot = document.getElementById('notifDot');
  if (dot) dot.style.display = 'none';
  showToast('Todas las notificaciones marcadas como leídas', 'success');
}

function clearAllNotifs() {
  if (!confirm('¿Eliminar todo el historial de notificaciones?')) return;
  const data = getData();
  data.notifications = [];
  saveData(data);
  renderNotifCenter();
  showToast('Historial limpiado', 'info');
}

// ---- Auto-generate system notifications ----
function generateSystemNotifs() {
  const data = getData();
  if (!data.notifications) data.notifications = [];

  const today   = new Date();
  const todayStr = today.toISOString().slice(0,10);

  // Task overdue notifications
  data.tasks.forEach(t => {
    if (t.status !== 'completada' && t.dueDate < todayStr) {
      const key = `overdue_${t.id}`;
      if (!data.notifications.find(n => n.key === key)) {
        data.notifications.push({
          id: 'n_' + Date.now() + Math.random(),
          key,
          type: 'tarea',
          message: `️ Tarea vencida: "${t.title.slice(0,50)}"`,
          ts: new Date().toISOString(),
          read: false,
        });
      }
    }
  });

  // SRI upcoming notifications (next 3 days)
  if (typeof SRI_DEADLINES !== 'undefined') {
    const in3 = new Date(today); in3.setDate(today.getDate() + 3);
    const in3Str = in3.toISOString().slice(0,10);
    SRI_DEADLINES.filter(e => e.date >= todayStr && e.date <= in3Str).forEach(e => {
      const key = `sri_${e.date}_${e.type}`;
      if (!data.notifications.find(n => n.key === key)) {
        const days = Math.ceil((new Date(e.date) - today) / 86400000);
        data.notifications.push({
          id: 'n_' + Date.now() + Math.random(),
          key,
          type: 'sri',
          message: ` SRI: "${e.title}" vence ${days===0?'hoy':'en '+days+' día(s)'}`,
          ts: new Date().toISOString(),
          read: false,
        });
      }
    });
  }

  saveData(data);

  // Update UI badge
  const unread = data.notifications.filter(n => !n.read).length;
  const dot = document.getElementById('notifDot');
  if (dot) dot.style.display = unread > 0 ? 'block' : 'none';
  const cnt = document.getElementById('notifCount');
  if (cnt) { cnt.textContent = unread; cnt.style.display = unread > 0 ? 'inline' : 'none'; }
}
