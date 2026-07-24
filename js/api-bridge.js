// ============================================
// MARJIN - API Bridge (Frontend → Backend)
// Reemplaza getData()/saveData() con fetch real
// Versión: 1.0 — compatible con backend REST
// ============================================

const MARJIN_API = window.MARJIN_API || 'http://localhost:3001';

// ---- Token management ----
const Api = {
  getToken() {
    return localStorage.getItem('marjin_token') ||
           sessionStorage.getItem('marjin_token');
  },
  setToken(token, persist = true) {
    if (persist) localStorage.setItem('marjin_token', token);
    else         sessionStorage.setItem('marjin_token', token);
  },
  clearToken() {
    localStorage.removeItem('marjin_token');
    sessionStorage.removeItem('marjin_token');
  },

  // ---- Base fetch helper ----
  async fetch(endpoint, options = {}) {
    const token = this.getToken();
    const headers = {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    };
    try {
      const res = await fetch(`${MARJIN_API}${endpoint}`, {
        ...options,
        headers,
      });
      if (res.status === 401) {
        // Token expirado o inválido → logout
        this.clearToken();
        window.location.href = 'index.html';
        return null;
      }
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `Error ${res.status}`);
      }
      return data;
    } catch (err) {
      if (err.message !== 'Failed to fetch') {
        console.error(`[API] ${endpoint}:`, err.message);
      }
      throw err;
    }
  },

  get(url)              { return this.fetch(url); },
  post(url, body)       { return this.fetch(url, { method: 'POST',   body: JSON.stringify(body) }); },
  put(url, body)        { return this.fetch(url, { method: 'PUT',    body: JSON.stringify(body) }); },
  delete(url)           { return this.fetch(url, { method: 'DELETE' }); },

  // ==========================
  // AUTH
  // ==========================
  async login(email, password) {
    const data = await this.post('/api/auth/login', { email, password });
    if (data?.token) {
      this.setToken(data.token);
      // Store user in sessionStorage (backward compat)
      sessionStorage.setItem('marjin_user', JSON.stringify(data.user));
      localStorage.setItem('marjin_user', JSON.stringify(data.user));
    }
    return data;
  },
  logout() {
    this.fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    this.clearToken();
    sessionStorage.removeItem('marjin_user');
    localStorage.removeItem('marjin_user');
  },
  me() { return this.get('/api/auth/me'); },

  // ==========================
  // SNAPSHOT (reemplaza getData)
  // ==========================
  async getSnapshot() {
    return this.get('/api/snapshot');
  },

  // ==========================
  // TASKS
  // ==========================
  getTasks(params = {}) {
    const q = new URLSearchParams(params).toString();
    return this.get('/api/tasks' + (q ? '?' + q : ''));
  },
  getTask(id)       { return this.get(`/api/tasks/${id}`); },
  createTask(task)  { return this.post('/api/tasks', task); },
  updateTask(id, d) { return this.put(`/api/tasks/${id}`, d); },
  deleteTask(id)    { return this.delete(`/api/tasks/${id}`); },
  payTask(id)       { return this.put(`/api/tasks/${id}/pay`, {}); },
  addComment(taskId, text) { return this.post(`/api/tasks/${taskId}/comments`, { text }); },
  getTaskStats()    { return this.get('/api/tasks/stats/summary'); },

  // ==========================
  // USERS
  // ==========================
  getUsers()           { return this.get('/api/users'); },
  getWorkers()         { return this.get('/api/users/workers'); },
  getUser(id)          { return this.get(`/api/users/${id}`); },
  createUser(u)        { return this.post('/api/users', u); },
  updateUser(id, u)    { return this.put(`/api/users/${id}`, u); },
  deleteUser(id)       { return this.delete(`/api/users/${id}`); },
  changePassword(curr, next) { return this.post('/api/auth/change-password', { currentPassword: curr, newPassword: next }); },

  // ==========================
  // SOLICITANTES
  // ==========================
  getSolicitantes()        { return this.get('/api/solicitantes'); },
  getSolicitante(id)       { return this.get(`/api/solicitantes/${id}`); },
  createSolicitante(s)     { return this.post('/api/solicitantes', s); },
  updateSolicitante(id, s) { return this.put(`/api/solicitantes/${id}`, s); },
  deleteSolicitante(id)    { return this.delete(`/api/solicitantes/${id}`); },

  // ==========================
  // CATEGORIES
  // ==========================
  getCategories()       { return this.get('/api/categories'); },
  createCategory(c)     { return this.post('/api/categories', c); },
  deleteCategory(id)    { return this.delete(`/api/categories/${id}`); },

  // ==========================
  // MESSAGES
  // ==========================
  getMessages()         { return this.get('/api/messages'); },
  sendMessage(toId, text) { return this.post('/api/messages', { toId, text }); },
  markMessageRead(id)   { return this.put(`/api/messages/${id}/read`, {}); },
  getUnreadCount()      { return this.get('/api/messages/unread-count'); },

  // ==========================
  // NOTIFICATIONS
  // ==========================
  getNotifications()    { return this.get('/api/notifications'); },
  markAllNotifRead()    { return this.put('/api/notifications/read-all', {}); },
  clearNotifications()  { return this.delete('/api/notifications'); },

  // ==========================
  // AUDIT
  // ==========================
  getAudit(params = {}) {
    const q = new URLSearchParams(params).toString();
    return this.get('/api/audit' + (q ? '?' + q : ''));
  },
  logAudit(action, module = 'general') {
    return this.post('/api/audit', { action, module }).catch(() => {});
  },

  // ==========================
  // GOALS
  // ==========================
  getGoals()         { return this.get('/api/goals'); },
  updateGoals(g)     { return this.put('/api/goals', g); },

  // ==========================
  // BACKEND CONNECTIVITY CHECK
  // ==========================
  async isBackendAvailable() {
    try {
      const res = await fetch(`${MARJIN_API}/health`, { signal: AbortSignal.timeout(2000) });
      return res.ok;
    } catch {
      return false;
    }
  },
};

// ==========================
// COMPATIBILIDAD HACIA ATRÁS
// Overrides getData/saveData para usar la API
// ==========================
let _cachedSnapshot = null;
let _snapshotDirty  = false;

// Override getData() para usar el snapshot cacheado o pedir nuevo
window._origGetData = window.getData;
window.getData = function() {
  // Si hay snapshot cacheado, usarlo
  if (_cachedSnapshot) return _cachedSnapshot;
  // Si no, retornar estructura vacía (se llenará async)
  return { tasks: [], users: [], categories: [], solicitantes: [],
           messages: [], notifications: [], audit: [], goals: {} };
};

// Función para cargar el snapshot del backend y actualizar el estado global
window.loadSnapshot = async function() {
  try {
    const snap = await Api.getSnapshot();
    if (!snap) return;
    _cachedSnapshot = snap;
    // También mantener compatibilidad con el sessionStorage
    sessionStorage.setItem('marjin_data', JSON.stringify(snap));
    return snap;
  } catch (err) {
    console.warn('[API] Usando modo offline (sessionStorage)');
    // Fallback a sessionStorage si el backend no está disponible
    return null;
  }
};

// Exponer el objeto Api globalmente
window.Api = Api;

// ==========================
// INDICADOR DE ESTADO (UI)
// ==========================
function showBackendStatus(isOnline) {
  let indicator = document.getElementById('backendStatus');
  if (!indicator) {
    indicator = document.createElement('div');
    indicator.id = 'backendStatus';
    indicator.style.cssText = `
      position: fixed; bottom: 16px; left: 16px; z-index: 9999;
      display: flex; align-items: center; gap: 8px;
      padding: 8px 14px; border-radius: 20px; font-size: 12px;
      font-weight: 600; box-shadow: 0 4px 12px rgba(0,0,0,0.15);
      transition: all 0.3s ease; cursor: default;
    `;
    document.body.appendChild(indicator);
  }
  if (isOnline) {
    indicator.innerHTML = `<span style="width:8px;height:8px;border-radius:50%;background:#22C55E;display:inline-block;"></span> Backend conectado`;
    indicator.style.cssText += 'background:#DCFCE7;color:#15803D;';
    setTimeout(() => { indicator.style.opacity = '0'; }, 4000);
    setTimeout(() => { indicator.style.display = 'none'; }, 4500);
  } else {
    indicator.innerHTML = `<span style="width:8px;height:8px;border-radius:50%;background:#F59E0B;display:inline-block;"></span> Modo offline`;
    indicator.style.cssText += 'background:#FEF3C7;color:#92400E;';
  }
}

// Auto-check on load
document.addEventListener('DOMContentLoaded', async () => {
  const online = await Api.isBackendAvailable();
  showBackendStatus(online);
  if (online) {
    console.log('[API] Backend disponible en', MARJIN_API);
  } else {
    console.warn('[API] Backend no disponible. Usando modo offline.');
  }
});
