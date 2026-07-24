// ===================================
// MARJIN - PWA, Dark Mode & Global Search
// ===================================

// ---- PWA: Register Service Worker ----
if ('serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register('/sw.js');
      console.log('[PWA] Service Worker registrado:', reg.scope);

      // Check for updates
      reg.addEventListener('updatefound', () => {
        const newSW = reg.installing;
        newSW?.addEventListener('statechange', () => {
          if (newSW.state === 'installed' && navigator.serviceWorker.controller) {
            showToast('Nueva versión disponible. Recarga para actualizar.', 'info');
          }
        });
      });
    } catch(err) {
      console.warn('[PWA] Service Worker no disponible:', err);
    }
  });
}

// ---- PWA: Install Prompt ----
let deferredPrompt = null;
const installBtn    = null;

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;

  // Show install banner after 3 seconds
  setTimeout(() => {
    if (deferredPrompt && !localStorage.getItem('marjin_pwa_dismissed')) {
      showInstallBanner();
    }
  }, 3000);
});

function showInstallBanner() {
  if (document.getElementById('pwaInstallBanner')) return;
  const banner = document.createElement('div');
  banner.id = 'pwaInstallBanner';
  banner.style.cssText = `
    position:fixed;bottom:20px;right:20px;z-index:9999;
    background:linear-gradient(135deg,#0F172A,#1E293B);
    color:white;padding:14px 18px;border-radius:12px;
    box-shadow:0 8px 32px rgba(0,0,0,0.4);
    display:flex;align-items:center;gap:12px;
    max-width:320px;border:1px solid #334155;
    animation:slideIn 0.4s ease;
  `;
  banner.innerHTML = `
    <div style="font-size:28px;"></div>
    <div style="flex:1;">
      <div style="font-size:13px;font-weight:700;margin-bottom:2px;">Instalar Marjin</div>
      <div style="font-size:11px;color:#94A3B8;">Accede más rápido desde tu escritorio</div>
    </div>
    <div style="display:flex;gap:6px;">
      <button onclick="installPWA()" style="background:var(--primary,#29B6F6);color:white;border:none;padding:6px 12px;border-radius:8px;font-size:12px;font-weight:700;cursor:pointer;">Instalar</button>
      <button onclick="dismissInstallBanner()" style="background:transparent;color:#64748B;border:none;padding:6px;cursor:pointer;font-size:16px;"></button>
    </div>
  `;
  document.body.appendChild(banner);
}

async function installPWA() {
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  const { outcome } = await deferredPrompt.userChoice;
  deferredPrompt = null;
  dismissInstallBanner();
  if (outcome === 'accepted') showToast('¡Marjin instalado correctamente! ', 'success');
}

function dismissInstallBanner() {
  document.getElementById('pwaInstallBanner')?.remove();
  localStorage.setItem('marjin_pwa_dismissed', '1');
}

window.addEventListener('appinstalled', () => {
  showToast('¡Marjin se instaló correctamente! ', 'success');
  deferredPrompt = null;
});

// ---- Dark Mode ----
function initDarkMode() {
  const saved  = localStorage.getItem('marjin_theme') || 'light';
  const toggle = document.getElementById('darkToggle');
  applyTheme(saved, toggle);
  if (toggle) toggle.setAttribute('aria-label', saved === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro');
}

function toggleDarkMode() {
  const current = document.documentElement.getAttribute('data-theme') || 'light';
  const next    = current === 'dark' ? 'light' : 'dark';
  const toggle  = document.getElementById('darkToggle');
  applyTheme(next, toggle);
  localStorage.setItem('marjin_theme', next);
  if (typeof logAudit === 'function') logAudit(`Tema cambiado a: ${next}`, 'general');
}

function applyTheme(theme, toggleEl) {
  document.documentElement.setAttribute('data-theme', theme);
  if (toggleEl) {
    toggleEl.innerHTML = theme === 'dark' ? `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:middle;flex-shrink:0;"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>` : `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:middle;flex-shrink:0;"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`;
    toggleEl.setAttribute('data-tooltip', theme === 'dark' ? 'Modo claro' : 'Modo oscuro');
  }
}

// ---- Global Search ----
let searchTimeout = null;
let searchModal   = null;

function openGlobalSearch() {
  if (document.getElementById('globalSearchModal')) return;

  const modal = document.createElement('div');
  modal.id = 'globalSearchModal';
  modal.style.cssText = `
    position:fixed;top:0;left:0;width:100%;height:100%;
    background:rgba(0,0,0,0.6);z-index:10000;
    display:flex;align-items:flex-start;justify-content:center;
    padding-top:10vh;backdrop-filter:blur(6px);
    animation:fadeIn 0.2s ease;
  `;
  modal.innerHTML = `
    <div style="width:100%;max-width:640px;margin:0 16px;background:var(--white);border-radius:16px;box-shadow:0 24px 64px rgba(0,0,0,0.5);overflow:hidden;border:1px solid var(--gray-200);">
      <div style="display:flex;align-items:center;gap:12px;padding:14px 18px;border-bottom:1px solid var(--gray-100);">
        <span style="font-size:20px;color:var(--gray-400);"></span>
        <input type="text" id="globalSearchInput" placeholder="Buscar tareas, solicitantes, documentos..."
          style="flex:1;border:none;outline:none;font-size:15px;background:transparent;color:var(--gray-900);font-family:inherit;"
          oninput="runGlobalSearch(this.value)"
          onkeydown="handleSearchKey(event)"
          autofocus />
        <kbd style="font-size:11px;color:var(--gray-400);background:var(--gray-100);padding:2px 6px;border-radius:4px;">ESC</kbd>
      </div>
      <div id="globalSearchResults" style="max-height:60vh;overflow-y:auto;padding:8px 0;">
        <div style="padding:32px;text-align:center;color:var(--gray-400);">
          <div style="font-size:40px;margin-bottom:8px;"></div>
          <p style="font-size:13px;">Escribe para buscar en todo el sistema</p>
        </div>
      </div>
      <div style="padding:10px 18px;border-top:1px solid var(--gray-100);display:flex;gap:16px;">
        <span style="font-size:11px;color:var(--gray-400);">↑↓ Navegar</span>
        <span style="font-size:11px;color:var(--gray-400);">↵ Seleccionar</span>
        <span style="font-size:11px;color:var(--gray-400);">ESC Cerrar</span>
      </div>
    </div>
  `;

  modal.addEventListener('click', (e) => { if (e.target === modal) closeGlobalSearch(); });
  document.body.appendChild(modal);
  searchModal = modal;
  setTimeout(() => document.getElementById('globalSearchInput')?.focus(), 50);
}

function closeGlobalSearch() {
  document.getElementById('globalSearchModal')?.remove();
  searchModal = null;
}

function runGlobalSearch(query) {
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(() => {
    performSearch(query);
  }, 200);
}

function performSearch(query) {
  const resultsEl = document.getElementById('globalSearchResults');
  if (!resultsEl) return;

  const q = query.trim().toLowerCase();
  if (!q) {
    resultsEl.innerHTML = `
      <div style="padding:32px;text-align:center;color:var(--gray-400);">
        <div style="font-size:40px;margin-bottom:8px;"></div>
        <p style="font-size:13px;">Escribe para buscar en todo el sistema</p>
      </div>`;
    return;
  }

  const data    = getData();
  const results = [];

  // Search tasks
  data.tasks.forEach(t => {
    if (t.title.toLowerCase().includes(q) || (t.description||'').toLowerCase().includes(q)) {
      const worker = getUserById(t.assignedTo);
      results.push({
        type: 'tarea', icon: '', label: t.title,
        sub: `${worker?.name||'—'} · ${formatDate(t.dueDate)}`,
        badge: t.status, id: t.id,
        action: () => { closeGlobalSearch(); if (typeof openTaskDetail==='function') openTaskDetail(t.id); else if (typeof openWorkerTaskDetail==='function') openWorkerTaskDetail(t.id); }
      });
    }
  });

  // Search solicitantes
  (data.solicitantes||[]).forEach(s => {
    if (s.nombre.toLowerCase().includes(q) || (s.ruc||'').toLowerCase().includes(q) || (s.email||'').toLowerCase().includes(q)) {
      results.push({
        type: 'solicitante', icon: '‍', label: s.nombre,
        sub: `${s.ruc} · ${s.tipo}`, badge: s.tipo,
        action: () => { closeGlobalSearch(); if (typeof showSection==='function') { showSection('solicitantes'); setTimeout(()=>openSolicitanteDetail(s.id),300); } }
      });
    }
  });

  // Search documents
  (data.documents||[]).forEach(d => {
    if (d.name.toLowerCase().includes(q) || d.ext.toLowerCase().includes(q)) {
      results.push({
        type: 'documento', icon: '', label: `${d.name}.${d.ext}`,
        sub: `Subido ${formatDate(d.uploadedAt)}`, badge: d.ext,
        action: () => { closeGlobalSearch(); if (typeof showSection==='function') showSection('documentos'); }
      });
    }
  });

  // Search workers
  data.users.filter(u => u.role==='worker').forEach(u => {
    if (u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)) {
      const wTasks = data.tasks.filter(t => t.assignedTo === u.id);
      results.push({
        type: 'trabajadora', icon: '‍', label: u.name,
        sub: `${u.email} · ${wTasks.length} tareas`, badge: 'Trabajadora',
        action: () => { closeGlobalSearch(); if (typeof showSection==='function') showSection('trabajadoras'); }
      });
    }
  });

  if (!results.length) {
    resultsEl.innerHTML = `
      <div style="padding:40px;text-align:center;color:var(--gray-400);">
        <div style="font-size:36px;margin-bottom:8px;">🫥</div>
        <p style="font-size:13px;">No se encontraron resultados para "<strong>${q}</strong>"</p>
      </div>`;
    return;
  }

  const typeLabels = { tarea:'Tareas', solicitante:'Solicitantes', documento:'Documentos', trabajadora:'Trabajadoras' };
  let html = `<div style="padding:6px 14px;"><span style="font-size:11px;color:var(--gray-400);">${results.length} resultado${results.length!==1?'s':''} para "${q}"</span></div>`;

  let currentType = null;
  results.forEach((r, i) => {
    if (r.type !== currentType) {
      currentType = r.type;
      html += `<div style="padding:6px 18px 2px;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;color:var(--gray-400);">${typeLabels[r.type]||r.type}</div>`;
    }
    html += `
      <div class="search-result-item" data-index="${i}"
        onclick="globalSearchSelect(${i})"
        style="display:flex;align-items:center;gap:12px;padding:10px 18px;cursor:pointer;transition:background 0.15s;"
        onmouseover="this.style.background='var(--gray-50)'" onmouseout="this.style.background=''">
        <span style="font-size:20px;flex-shrink:0;">${r.icon}</span>
        <div style="flex:1;min-width:0;">
          <div style="font-size:13px;font-weight:600;color:var(--gray-900);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${r.label}</div>
          <div style="font-size:11px;color:var(--gray-400);">${r.sub}</div>
        </div>
        <span class="badge badge-gray" style="flex-shrink:0;font-size:10px;">${r.badge}</span>
      </div>
    `;
  });

  resultsEl.innerHTML = html;
  window._searchResults = results;
}

function globalSearchSelect(index) {
  const results = window._searchResults || [];
  if (results[index]) results[index].action();
}

function handleSearchKey(e) {
  if (e.key === 'Escape') closeGlobalSearch();
}

// ---- Keyboard shortcut: Ctrl+K / Cmd+K ----
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
    e.preventDefault();
    if (document.getElementById('globalSearchModal')) closeGlobalSearch();
    else openGlobalSearch();
  }
});

// ---- Browser Notifications ----
async function requestNotifPermission() {
  if (!('Notification' in window)) return;
  const perm = await Notification.requestPermission();
  if (perm === 'granted') {
    showToast('Notificaciones del navegador activadas ', 'success');
    if (typeof logAudit === 'function') logAudit('Notificaciones del navegador habilitadas', 'general');
  }
}

function sendBrowserNotif(title, body, icon) {
  if (Notification.permission !== 'granted') return;
  new Notification(title, {
    body,
    icon: icon || '/icons/icon-192.png',
    badge: '/icons/icon-72.png',
    tag: 'marjin-' + Date.now()
  });
}

// ---- Backup / Restore JSON ----
function backupData() {
  const data    = getData();
  const backup  = { version: 3, exportedAt: new Date().toISOString(), data };
  const json    = JSON.stringify(backup, null, 2);
  const blob    = new Blob([json], { type: 'application/json' });
  const url     = URL.createObjectURL(blob);
  const link    = document.createElement('a');
  link.href     = url;
  link.download = `marjin_backup_${new Date().toISOString().slice(0,10)}.json`;
  link.click();
  URL.revokeObjectURL(url);
  if (typeof logAudit === 'function') logAudit('Backup de datos exportado', 'general');
  showToast('Backup exportado correctamente ', 'success');
}

function restoreData(file) {
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const backup = JSON.parse(e.target.result);
      if (!backup.data) throw new Error('Formato inválido');
      if (!confirm(`¿Restaurar backup del ${new Date(backup.exportedAt).toLocaleDateString()}? Los datos actuales se reemplazarán.`)) return;
      sessionStorage.setItem('marjin_data', JSON.stringify(backup.data));
      if (typeof logAudit === 'function') logAudit('Datos restaurados desde backup', 'general');
      showToast('Datos restaurados. Recargando...', 'success');
      setTimeout(() => location.reload(), 1200);
    } catch(err) {
      showToast('Error: el archivo no es un backup válido.', 'error');
    }
  };
  reader.readAsText(file);
}

// ---- Storage Usage ----
function getStorageUsed() {
  try {
    let total = 0;
    for (let key in sessionStorage) {
      if (sessionStorage.hasOwnProperty(key)) total += sessionStorage[key].length * 2;
    }
    const kb = (total / 1024).toFixed(1);
    const el = document.getElementById('storageUsed');
    if (el) el.textContent = `${kb} KB usados`;
    return kb;
  } catch { return '—'; }
}

// ---- Init everything on DOMContentLoaded ----
document.addEventListener('DOMContentLoaded', () => {
  initDarkMode();
  getStorageUsed();
});
