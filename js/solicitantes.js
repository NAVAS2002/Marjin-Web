// ===================================
// MARJIN - Solicitantes Module
// ===================================

// ---- Render Solicitantes Section ----
function renderSolicitantes() {
  const data = getData();
  if (!data.solicitantes) { data.solicitantes = getDefaultSolicitantes(); saveData(data); }

  // Stats
  const total    = data.solicitantes.length;
  const empresas = data.solicitantes.filter(s => s.tipo === 'empresa').length;
  const personas = data.solicitantes.filter(s => s.tipo === 'persona_natural').length;
  const conTarea = data.solicitantes.filter(s => data.tasks.some(t => t.solicitanteId === s.id)).length;

  const statsEl = document.getElementById('solicitanteStats');
  if (statsEl) {
    statsEl.innerHTML = `
      <div class="stat-card">
        <div class="stat-icon-box" style="background:#E1F5FE;color:var(--primary);"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg></div>
        <div><div class="stat-card-value">${total}</div><div class="stat-card-label">Total Solicitantes</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon-box" style="background:#E3F2FD;color:var(--primary);"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"></rect><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path></svg></div>
        <div><div class="stat-card-value">${empresas}</div><div class="stat-card-label">Empresas</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon-box" style="background:#F3E5F5;color:#8B5CF6;"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg></div>
        <div><div class="stat-card-value">${personas}</div><div class="stat-card-label">Personas Naturales</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon-box" style="background:#E8F5E9;color:var(--success);"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"></path></svg></div>
        <div><div class="stat-card-value">${conTarea}</div><div class="stat-card-label">Con Tareas Activas</div></div>
      </div>
    `;
  }

  renderSolicitantesTable(data.solicitantes);
}

function renderSolicitantesTable(list) {
  const data  = getData();
  const tbody = document.getElementById('solicitantesBody');
  if (!tbody) return;

  const tipoIcons = { empresa: '', persona_natural: '', profesional: '' };
  const tipoLabels = { empresa: 'Empresa', persona_natural: 'Persona Natural', profesional: 'Profesional' };

  tbody.innerHTML = list.map(s => {
    const taskCount = data.tasks.filter(t => t.solicitanteId === s.id).length;
    const [bg1,bg2] = avatarColor(s.nombre);
    return `
      <tr style="border-bottom:1px solid var(--gray-100);" onmouseover="this.style.background='var(--gray-50)'" onmouseout="this.style.background=''">
        <td style="padding:12px 16px;">
          <div style="display:flex;align-items:center;gap:10px;">
            <div class="avatar avatar-sm" style="background:linear-gradient(135deg,${bg1},${bg2});color:white;font-weight:700;">${avatarInitials(s.nombre)}</div>
            <div>
              <div style="font-size:13px;font-weight:600;color:var(--gray-900);">${s.nombre}</div>
              <div style="font-size:11px;color:var(--gray-400);">Reg. ${formatDate(s.createdAt)}</div>
            </div>
          </div>
        </td>
        <td style="padding:12px 16px;" class="hide-mobile">
          <span style="font-family:monospace;font-size:13px;background:var(--gray-100);padding:2px 8px;border-radius:4px;">${s.ruc || '—'}</span>
        </td>
        <td style="padding:12px 16px;" class="hide-mobile">
          <span class="badge badge-primary">${tipoIcons[s.tipo] || ''} ${tipoLabels[s.tipo] || s.tipo}</span>
        </td>
        <td style="padding:12px 16px;" class="hide-mobile">
          <div style="font-size:12px;color:var(--gray-600);">${s.telefono || '—'}</div>
          <div style="font-size:11px;color:var(--gray-400);">${s.email || ''}</div>
        </td>
        <td style="padding:12px 16px;" class="hide-mobile">
          <span class="badge ${taskCount > 0 ? 'badge-info' : 'badge-gray'}">${taskCount} tarea${taskCount !== 1 ? 's' : ''}</span>
        </td>
        <td style="padding:12px 16px;text-align:center;">
          <div style="display:flex;align-items:center;justify-content:center;gap:6px;">
            <button class="btn btn-secondary btn-sm" onclick="openSolicitanteDetail('${s.id}')" title="Ver detalle"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:middle;"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg></button>
            <button class="btn btn-ghost btn-sm" onclick="deleteSolicitante('${s.id}')" style="color:var(--danger);" title="Eliminar"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:middle;"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg></button>
          </div>
        </td>
      </tr>
    `;
  }).join('');

  if (!list.length) {
    tbody.innerHTML = `<tr><td colspan="6" style="padding:40px;text-align:center;color:var(--gray-400);font-size:14px;">No se encontraron solicitantes.</td></tr>`;
  }
}

function filterSolicitantes(query) {
  const data = getData();
  if (!data.solicitantes) return;
  const q    = query.toLowerCase();
  const filtered = data.solicitantes.filter(s =>
    s.nombre.toLowerCase().includes(q) ||
    (s.ruc || '').includes(q) ||
    (s.email || '').toLowerCase().includes(q) ||
    (s.telefono || '').includes(q)
  );
  renderSolicitantesTable(filtered);
}

// ---- Create Solicitante ----
function createSolicitante() {
  const nombre    = document.getElementById('solNombre').value.trim();
  const ruc       = document.getElementById('solRuc').value.trim();
  const tipo      = document.getElementById('solTipo').value;
  const telefono  = document.getElementById('solTelefono').value.trim();
  const email     = document.getElementById('solEmail').value.trim();
  const direccion = document.getElementById('solDireccion').value.trim();
  const nota      = document.getElementById('solNota').value.trim();

  if (!nombre) return showToast('El nombre es requerido.', 'error');
  if (!ruc)    return showToast('El RUC o cédula es requerido.', 'error');

  const data = getData();
  if (!data.solicitantes) data.solicitantes = [];

  // Check duplicate RUC
  if (data.solicitantes.some(s => s.ruc === ruc)) {
    return showToast('Ya existe un solicitante con ese RUC/Cédula.', 'error');
  }

  const newSolicitante = {
    id: generateId(),
    nombre, ruc, tipo, telefono, email, direccion, nota,
    createdAt: new Date().toISOString(),
    active: true
  };

  data.solicitantes.push(newSolicitante);
  saveData(data);

  // Reset form
  ['solNombre','solRuc','solTelefono','solEmail','solDireccion','solNota'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });

  closeModal('modalNewSolicitante');
  renderSolicitantes();
  populateSolicitanteSelects();
  showToast(`Solicitante "${nombre}" registrado exitosamente. `, 'success');
}

// ---- Solicitante Detail Modal ----
function openSolicitanteDetail(id) {
  const data = getData();
  const s    = (data.solicitantes || []).find(x => x.id === id);
  if (!s) return;

  const tipoIcons  = { empresa: '', persona_natural: '', profesional: '' };
  const tipoLabels = { empresa: 'Empresa', persona_natural: 'Persona Natural', profesional: 'Profesional' };
  const tasks = data.tasks.filter(t => t.solicitanteId === id);
  const [bg1,bg2] = avatarColor(s.nombre);

  document.getElementById('solDetailTitle').textContent = s.nombre;
  document.getElementById('solDetailBody').innerHTML = `
    <div style="display:flex;flex-direction:column;gap:16px;">
      <!-- Header -->
      <div style="display:flex;align-items:center;gap:16px;padding:16px;background:linear-gradient(135deg,${bg1}22,${bg2}11);border-radius:var(--radius-lg);">
        <div class="avatar avatar-xl" style="background:linear-gradient(135deg,${bg1},${bg2});color:white;font-weight:900;">${avatarInitials(s.nombre)}</div>
        <div>
          <div style="font-size:18px;font-weight:800;">${s.nombre}</div>
          <span class="badge badge-primary">${tipoIcons[s.tipo]||''} ${tipoLabels[s.tipo]||s.tipo}</span>
        </div>
      </div>

      <!-- Info Grid -->
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
        <div style="padding:10px;background:var(--gray-50);border-radius:var(--radius-md);">
          <div style="font-size:11px;color:var(--gray-400);text-transform:uppercase;font-weight:700;margin-bottom:3px;">RUC / Cédula</div>
          <div style="font-size:14px;font-weight:600;font-family:monospace;">${s.ruc}</div>
        </div>
        <div style="padding:10px;background:var(--gray-50);border-radius:var(--radius-md);">
          <div style="font-size:11px;color:var(--gray-400);text-transform:uppercase;font-weight:700;margin-bottom:3px;">Teléfono</div>
          <div style="font-size:14px;font-weight:600;">${s.telefono || '—'}</div>
        </div>
        <div style="padding:10px;background:var(--gray-50);border-radius:var(--radius-md);">
          <div style="font-size:11px;color:var(--gray-400);text-transform:uppercase;font-weight:700;margin-bottom:3px;">Correo</div>
          <div style="font-size:13px;font-weight:500;overflow:hidden;text-overflow:ellipsis;">${s.email || '—'}</div>
        </div>
        <div style="padding:10px;background:var(--gray-50);border-radius:var(--radius-md);">
          <div style="font-size:11px;color:var(--gray-400);text-transform:uppercase;font-weight:700;margin-bottom:3px;">Dirección</div>
          <div style="font-size:13px;font-weight:500;">${s.direccion || '—'}</div>
        </div>
      </div>

      ${s.nota ? `<div style="padding:10px;background:var(--warning-light);border-radius:var(--radius-md);font-size:13px;color:var(--gray-700);"> ${s.nota}</div>` : ''}

      <!-- Tasks -->
      <div>
        <div style="font-size:13px;font-weight:700;margin-bottom:8px;"> Tareas asociadas (${tasks.length})</div>
        ${tasks.length === 0
          ? '<div style="font-size:13px;color:var(--gray-400);padding:10px;text-align:center;">No tiene tareas asociadas.</div>'
          : tasks.map(t => `
              <div style="display:flex;align-items:center;gap:10px;padding:8px 12px;background:var(--gray-50);border-radius:var(--radius-md);margin-bottom:6px;">
                <div style="width:8px;height:8px;border-radius:50%;background:${t.status==='completada'?'var(--success)':t.status==='vencida'?'var(--danger)':'var(--primary)'};flex-shrink:0;"></div>
                <div style="flex:1;font-size:13px;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${t.title}</div>
                ${statusBadge(t.status)}
              </div>
            `).join('')
        }
      </div>
    </div>
  `;

  openModal('modalSolicitanteDetail');
}

// ---- Delete Solicitante ----
function deleteSolicitante(id) {
  if (!confirm('¿Eliminar este solicitante? Las tareas asociadas no se eliminarán.')) return;
  const data = getData();
  data.solicitantes = (data.solicitantes || []).filter(s => s.id !== id);
  saveData(data);
  renderSolicitantes();
  showToast('Solicitante eliminado.', 'info');
}

// ---- Populate solicitante selects ----
function populateSolicitanteSelects() {
  const data = getData();
  const list = data.solicitantes || [];

  ['newTaskSolicitante'].forEach(selId => {
    const el = document.getElementById(selId);
    if (!el) return;
    const current = el.value;
    el.innerHTML = '<option value="">Sin solicitante</option>' +
      list.map(s => `<option value="${s.id}" ${current===s.id?'selected':''}>${s.nombre} (${s.ruc})</option>`).join('');
  });
}

// ---- Default demo solicitantes ----
function getDefaultSolicitantes() {
  return [
    {
      id: 's1', nombre: 'Distribuidora Sur S.A.', ruc: '1390001234001',
      tipo: 'empresa', telefono: '0998 123 456', email: 'contabilidad@distrsur.ec',
      direccion: 'Av. Quito 123, Portoviejo', nota: 'Cliente frecuente. Facturación mensual.',
      createdAt: new Date(Date.now() - 30*86400000).toISOString(), active: true
    },
    {
      id: 's2', nombre: 'María Elena Rodríguez', ruc: '1302345678',
      tipo: 'persona_natural', telefono: '0991 234 567', email: 'maria.rodriguez@gmail.com',
      direccion: 'Cdla. Los Algarrobos, Portoviejo', nota: 'Requirió hoja de vida ejecutiva.',
      createdAt: new Date(Date.now() - 15*86400000).toISOString(), active: true
    },
    {
      id: 's3', nombre: 'Clínica Salud Integral', ruc: '1390005678001',
      tipo: 'empresa', telefono: '05-2 234567', email: 'admin@clinicasalud.ec',
      direccion: 'Calle García Moreno, Portoviejo', nota: 'Contabilidad mensual y declaraciones.',
      createdAt: new Date(Date.now() - 45*86400000).toISOString(), active: true
    },
    {
      id: 's4', nombre: 'Carlos Mendoza Castro', ruc: '1304567890',
      tipo: 'profesional', telefono: '0987 345 678', email: 'c.mendoza@outlook.com',
      direccion: 'Portoviejo', nota: 'Declaraciones anuales de impuesto a la renta.',
      createdAt: new Date(Date.now() - 60*86400000).toISOString(), active: true
    },
    {
      id: 's5', nombre: 'Ferretería González e Hijos', ruc: '1390009876001',
      tipo: 'empresa', telefono: '05-2 456789', email: 'ferreteria.gonzalez@yahoo.com',
      direccion: 'Mercado Central, Portoviejo', nota: 'Retenciones en la fuente mensuales.',
      createdAt: new Date(Date.now() - 20*86400000).toISOString(), active: true
    }
  ];
}
