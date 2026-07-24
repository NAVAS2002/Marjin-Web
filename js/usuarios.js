// ===================================
// MARJIN - Gestión de Usuarios
// ===================================

// ---- Render Users Section ----
function renderUsuarios() {
  const data    = getData();
  const workers = data.users.filter(u => u.role === 'worker');
  const container = document.getElementById('usuariosCards');
  if (!container) return;

  const totalActive = workers.filter(u => u.active !== false).length;
  const statsEl = document.getElementById('usuariosStats');
  if (statsEl) {
    statsEl.innerHTML = `
      <div class="stat-card">
        <div class="stat-icon-box" style="background:#E1F5FE;color:var(--primary);"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg></div>
        <div><div class="stat-card-value">${workers.length}</div><div class="stat-card-label">Trabajadoras</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon-box" style="background:#DCFCE7;color:var(--success);"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"></path></svg></div>
        <div><div class="stat-card-value">${totalActive}</div><div class="stat-card-label">Activas</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon-box" style="background:#FEF3C7;color:var(--warning);"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"></path><rect x="8" y="2" width="8" height="4" rx="1" ry="1"></rect></svg></div>
        <div><div class="stat-card-value">${data.tasks.length}</div><div class="stat-card-label">Tareas totales</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon-box" style="background:#DCFCE7;color:var(--success);"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="1" x2="12" y2="23"></line><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path></svg></div>
        <div>
          <div class="stat-card-value">$${data.tasks.filter(t=>t.paid).reduce((s,t)=>s+t.payment,0).toFixed(2)}</div>
          <div class="stat-card-label">Pagado total</div>
        </div>
      </div>
    `;
  }

  container.innerHTML = [
    // Admin card (read-only)
    ...data.users.filter(u => u.role === 'admin'),
    // Workers
    ...workers
  ].map(u => renderUserCard(u, data)).join('');
}

function renderUserCard(u, data) {
  const wTasks  = data.tasks.filter(t => t.assignedTo === u.id);
  const done    = wTasks.filter(t => t.status === 'completada').length;
  const pct     = wTasks.length ? Math.round(done / wTasks.length * 100) : 0;
  const earned  = wTasks.reduce((s,t) => s + (t.paid ? t.payment : 0), 0);
  const owed    = wTasks.reduce((s,t) => s + (!t.paid ? t.payment : 0), 0);
  const isActive = u.active !== false;
  const isAdmin  = u.role === 'admin';
  const [bg1,bg2] = avatarColor(u.name);

  return `
    <div class="card" style="opacity:${isActive?1:0.6};transition:opacity 0.3s;">
      <div class="card-header" style="background:linear-gradient(135deg,${bg1}22,${bg2}11);">
        <div style="display:flex;align-items:center;gap:12px;flex:1;">
          <div class="avatar avatar-lg" style="background:linear-gradient(135deg,${bg1},${bg2});color:white;font-weight:900;position:relative;">
            ${avatarInitials(u.name)}
            <span style="position:absolute;bottom:0;right:0;width:12px;height:12px;background:${isActive?'var(--success)':'var(--gray-300)'};border-radius:50%;border:2px solid white;"></span>
          </div>
          <div>
            <div style="font-size:16px;font-weight:800;color:var(--gray-900);">${u.name}</div>
            <div style="font-size:12px;color:var(--gray-500);">${u.email}</div>
            <div style="margin-top:4px;display:flex;gap:6px;">
              <span class="badge ${isAdmin?'badge-primary':'badge-info'}">${isAdmin?' Administradora':'‍ Trabajadora'}</span>
              <span class="badge ${isActive?'badge-success':'badge-danger'}">${isActive?'Activa':'Inactiva'}</span>
            </div>
          </div>
        </div>
        ${!isAdmin ? `
          <div style="display:flex;gap:6px;flex-shrink:0;">
            <button class="btn btn-secondary btn-sm" onclick="openEditUser('${u.id}')" data-tooltip="Editar">️</button>
            <button class="btn btn-ghost btn-sm" onclick="toggleUserActive('${u.id}')" style="color:${isActive?'var(--danger)':'var(--success)'};" data-tooltip="${isActive?'Desactivar':'Activar'}">
              ${isActive?'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:middle;"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>':'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:middle;"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>'}
            </button>
          </div>
        ` : ''}
      </div>
      <div class="card-body">
        ${!isAdmin ? `
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px;">
            <div style="padding:10px;background:var(--gray-50);border-radius:var(--radius-md);text-align:center;">
              <div style="font-size:20px;font-weight:800;">${wTasks.length}</div>
              <div style="font-size:11px;color:var(--gray-500);">Tareas asignadas</div>
            </div>
            <div style="padding:10px;background:var(--success-light);border-radius:var(--radius-md);text-align:center;">
              <div style="font-size:20px;font-weight:800;color:#15803D;">${done}</div>
              <div style="font-size:11px;color:#15803D;">Completadas</div>
            </div>
            <div style="padding:10px;background:var(--gray-50);border-radius:var(--radius-md);text-align:center;">
              <div style="font-size:16px;font-weight:800;color:#15803D;">$${earned.toFixed(2)}</div>
              <div style="font-size:11px;color:var(--gray-500);">Cobrado</div>
            </div>
            <div style="padding:10px;background:var(--warning-light);border-radius:var(--radius-md);text-align:center;">
              <div style="font-size:16px;font-weight:800;color:#92400E;">$${owed.toFixed(2)}</div>
              <div style="font-size:11px;color:#92400E;">Por cobrar</div>
            </div>
          </div>
          <div>
            <div class="flex justify-between" style="margin-bottom:4px;">
              <span style="font-size:12px;color:var(--gray-600);">Rendimiento</span>
              <span style="font-size:12px;font-weight:700;">${pct}%</span>
            </div>
            <div class="progress" style="height:6px;">
              <div class="progress-bar" style="width:${pct}%;background:${pct>=80?'var(--success)':pct>=50?'var(--primary)':'var(--warning)'}"></div>
            </div>
          </div>
        ` : `
          <div style="padding:12px;background:var(--primary-xlight);border-radius:var(--radius-md);font-size:13px;color:var(--primary-dark);">
             Cuenta de administradora del sistema Marjin.
          </div>
        `}
      </div>
      ${!isAdmin ? `
        <div class="card-footer">
          <button class="btn btn-secondary btn-sm" onclick="openModal('modalNewTask');setTimeout(()=>document.getElementById('newTaskWorker').value='${u.id}',50);">
             Asignar tarea
          </button>
          <button class="btn btn-ghost btn-sm" onclick="showSection('mensajeria');setTimeout(()=>openChat('${u.id}','u1'),300);">
             Mensaje
          </button>
        </div>
      ` : ''}
    </div>
  `;
}

// ---- Toggle Active ----
function toggleUserActive(userId) {
  const data = getData();
  const user = data.users.find(u => u.id === userId);
  if (!user) return;
  user.active = user.active === false ? true : false;
  saveData(data);
  logAudit(`Usuario ${user.active ? 'activado' : 'desactivado'}: ${user.name}`, 'usuarios');
  renderUsuarios();
  showToast(`${user.name} ${user.active?'activada':'desactivada'} correctamente.`, user.active?'success':'info');
}

// ---- Open Edit User Modal ----
function openEditUser(userId) {
  const data = getData();
  const user = data.users.find(u => u.id === userId);
  if (!user) return;

  document.getElementById('editUserId').value    = userId;
  document.getElementById('editUserName').value  = user.name;
  document.getElementById('editUserEmail').value = user.email;
  document.getElementById('editUserPhone').value = user.phone || '';
  openModal('modalEditUser');
}

// ---- Save Edit User ----
function saveEditUser() {
  const userId = document.getElementById('editUserId').value;
  const name   = document.getElementById('editUserName').value.trim();
  const email  = document.getElementById('editUserEmail').value.trim();
  const phone  = document.getElementById('editUserPhone').value.trim();

  if (!name)  return showToast('El nombre es requerido.', 'error');
  if (!email) return showToast('El correo es requerido.', 'error');

  const data = getData();
  const user = data.users.find(u => u.id === userId);
  if (!user) return;

  user.name  = name;
  user.email = email;
  user.phone = phone;
  saveData(data);
  logAudit(`Usuario modificado: ${name}`, 'usuarios');

  closeModal('modalEditUser');
  renderUsuarios();
  populateSelects();
  showToast(`Perfil de ${name} actualizado. `, 'success');
}

// ---- Create New Worker ----
function createWorker() {
  const name     = document.getElementById('newWorkerName').value.trim();
  const email    = document.getElementById('newWorkerEmail').value.trim();
  const phone    = document.getElementById('newWorkerPhone').value.trim();
  const password = document.getElementById('newWorkerPass').value;

  if (!name)     return showToast('El nombre es requerido.', 'error');
  if (!email)    return showToast('El correo es requerido.', 'error');
  if (!password) return showToast('La contraseña es requerida.', 'error');
  if (password.length < 6) return showToast('La contraseña debe tener al menos 6 caracteres.', 'error');

  const data = getData();
  if (data.users.some(u => u.email === email)) {
    return showToast('Ya existe un usuario con ese correo.', 'error');
  }

  const newWorker = {
    id:       generateId(),
    name, email, phone,
    password, // NOTE: In production, NEVER store plain-text passwords
    role:     'worker',
    active:   true,
    createdAt: new Date().toISOString()
  };

  data.users.push(newWorker);
  data.notifications.unshift({
    id: generateId(),
    text: `Nueva trabajadora registrada: ${name}`,
    time: 'ahora',
    read: false
  });
  saveData(data);
  logAudit(`Trabajadora creada: ${name} (${email})`, 'usuarios');

  // Reset form
  ['newWorkerName','newWorkerEmail','newWorkerPhone','newWorkerPass'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });

  closeModal('modalNewWorker');
  renderUsuarios();
  populateSelects();
  renderNotifications();
  showToast(`Trabajadora "${name}" registrada exitosamente. `, 'success');
}
