// ===================================
// MARJIN - Documentos Module
// ===================================

// ---- Init drop zone ----
document.addEventListener('DOMContentLoaded', () => {
  initDropZone();
  populateDocSelects();
});

function initDropZone() {
  const zone = document.getElementById('dropZone');
  if (!zone) return;

  ['dragenter','dragover'].forEach(ev => {
    zone.addEventListener(ev, e => {
      e.preventDefault();
      zone.classList.add('drag-over');
    });
  });
  ['dragleave','drop'].forEach(ev => {
    zone.addEventListener(ev, e => {
      e.preventDefault();
      zone.classList.remove('drag-over');
    });
  });
  zone.addEventListener('drop', e => {
    const files = e.dataTransfer.files;
    if (files.length) handleFilesDrop(files);
  });
}

function handleFilesDrop(files) {
  const file = files[0];
  document.getElementById('docFile').files = files;
  previewFile({ files: [file] });
  openModal('modalUploadDoc');
}

function populateDocSelects() {
  const data = getData();

  // Task select in upload modal
  const docTask = document.getElementById('docTask');
  if (docTask) {
    docTask.innerHTML = '<option value="">Sin tarea</option>' +
      data.tasks.map(t => `<option value="${t.id}">${t.title}</option>`).join('');
  }

  // Worker select
  const docWorker = document.getElementById('docWorker');
  if (docWorker) {
    docWorker.innerHTML = '<option value="all">Todas las trabajadoras</option>' +
      data.users.filter(u => u.role === 'worker')
        .map(u => `<option value="${u.id}">${u.name}</option>`).join('');
  }

  // Filter by task
  const filterTask = document.getElementById('docFilterTask');
  if (filterTask) {
    filterTask.innerHTML = '<option value="">Todas las tareas</option>' +
      data.tasks.map(t => `<option value="${t.id}">${t.title.substring(0,40)}</option>`).join('');
  }
}

// ---- File preview ----
function previewFile(input) {
  const file = input.files?.[0];
  if (!file) return;

  const preview = document.getElementById('filePreview');
  if (!preview) return;

  // Auto-fill name
  const nameInput = document.getElementById('docName');
  if (nameInput && !nameInput.value) {
    nameInput.value = file.name.replace(/\.[^/.]+$/, '');
  }

  const size = (file.size / 1024 / 1024).toFixed(2);
  const ext  = file.name.split('.').pop().toUpperCase();
  const icon = { PDF:`<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>`, DOCX:`<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>`, XLSX:`<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><rect x="8" y="12" width="8" height="6"></rect><line x1="8" y1="15" x2="16" y2="15"></line><line x1="12" y1="12" x2="12" y2="18"></line></svg>`, JPG:`<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>`, PNG:`<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>`, ZIP:`<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="21 8 21 21 3 21 3 8"></polyline><rect x="1" y="3" width="22" height="5"></rect><line x1="10" y1="12" x2="14" y2="12"></line></svg>` }[ext] || `<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>`;

  preview.style.display = 'flex';
  preview.style.alignItems = 'center';
  preview.style.gap = '10px';
  preview.innerHTML = `
    <span style="font-size:28px;">${icon}</span>
    <div>
      <div style="font-size:13px;font-weight:600;color:var(--gray-800);">${file.name}</div>
      <div style="font-size:11px;color:var(--gray-500);">${ext} · ${size} MB</div>
    </div>
    <span class="badge badge-primary" style="margin-left:auto;">${ext}</span>
  `;
}

// ---- Upload document (simulated) ----
function uploadDocument() {
  const fileInput = document.getElementById('docFile');
  const name      = document.getElementById('docName').value.trim();
  const taskId    = document.getElementById('docTask').value;
  const workerId  = document.getElementById('docWorker').value;

  if (!fileInput.files?.length && !name) {
    return showToast('Selecciona un archivo para subir.', 'error');
  }

  const file = fileInput.files?.[0];
  const ext  = file ? file.name.split('.').pop().toUpperCase() : 'DOC';
  const size = file ? (file.size / 1024 / 1024).toFixed(2) + ' MB' : '—';
  const displayName = name || (file ? file.name : 'Documento sin nombre');

  const data = getData();
  if (!data.documents) data.documents = getDefaultDocuments();

  data.documents.push({
    id:         generateId(),
    name:       displayName,
    ext,
    size,
    taskId:     taskId || null,
    sharedWith: workerId,
    uploadedBy: 'u1',
    uploadedAt: new Date().toISOString(),
    url:        '#' // In production: real URL from storage
  });

  saveData(data);

  // Reset modal
  if (fileInput) fileInput.value = '';
  const nameInput = document.getElementById('docName');
  if (nameInput) nameInput.value = '';
  const preview = document.getElementById('filePreview');
  if (preview) preview.style.display = 'none';

  closeModal('modalUploadDoc');
  renderDocuments();
  showToast(`"${displayName}" subido exitosamente. `, 'success');

  // Add notification
  if (taskId) {
    const task = data.tasks.find(t => t.id === taskId);
    if (task) {
      data.notifications.unshift({
        id: generateId(),
        text: `Nuevo documento adjunto a "${task.title}"`,
        time: 'ahora',
        read: false
      });
      saveData(data);
      renderNotifications();
    }
  }
}

// ---- Render documents grid ----
function renderDocuments() {
  const data = getData();
  if (!data.documents) { data.documents = getDefaultDocuments(); saveData(data); }

  const filterTaskId = document.getElementById('docFilterTask')?.value;
  let docs = data.documents;
  if (filterTaskId) docs = docs.filter(d => d.taskId === filterTaskId);

  const grid = document.getElementById('documentsGrid');
  if (!grid) return;

  if (!docs.length) {
    grid.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1;">
        <div class="empty-icon"></div>
        <h3 style="font-size:16px;color:var(--gray-600);margin-bottom:6px;">Sin documentos</h3>
        <p>Sube tu primer documento usando el botón de arriba o arrastrando aquí.</p>
      </div>
    `;
    return;
  }

  const extColors = {
    PDF:  ['#FF7043','#BF360C'],
    DOCX: ['#1565C0','#0D47A1'],
    XLSX: ['#2E7D32','#1B5E20'],
    JPG:  ['#7B1FA2','#4A148C'],
    PNG:  ['#7B1FA2','#4A148C'],
    ZIP:  ['#F57F17','#E65100']
  };
  const extIcons = { PDF:`<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>`, DOCX:`<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>`, XLSX:`<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><rect x="8" y="12" width="8" height="6"></rect><line x1="8" y1="15" x2="16" y2="15"></line><line x1="12" y1="12" x2="12" y2="18"></line></svg>`, JPG:`<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>`, PNG:`<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>`, ZIP:`<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="21 8 21 21 3 21 3 8"></polyline><rect x="1" y="3" width="22" height="5"></rect><line x1="10" y1="12" x2="14" y2="12"></line></svg>` };

  grid.innerHTML = docs.map(doc => {
    const task    = doc.taskId ? getData().tasks.find(t => t.id === doc.taskId) : null;
    const uploader = getUserById(doc.uploadedBy);
    const colors  = extColors[doc.ext] || ['#607D8B','#455A64'];
    const icon    = extIcons[doc.ext] || '';

    return `
      <div class="doc-card animate-fade" id="doc-${doc.id}">
        <div class="doc-card-header" style="background:linear-gradient(135deg,${colors[0]},${colors[1]});">
          <div class="doc-icon">${icon}</div>
          <div class="doc-ext-badge">${doc.ext}</div>
        </div>
        <div class="doc-card-body">
          <div class="doc-name" title="${doc.name}">${doc.name}</div>
          <div class="doc-meta">
            <span> ${formatDate(doc.uploadedAt)}</span>
            ${doc.size !== '—' ? `<span>· ${doc.size}</span>` : ''}
          </div>
          ${task ? `<div style="margin-top:6px;"><span class="badge badge-primary" style="font-size:10px;max-width:100%;overflow:hidden;text-overflow:ellipsis;"> ${task.title.substring(0,25)}${task.title.length>25?'...':''}</span></div>` : ''}
          ${uploader ? `<div style="display:flex;align-items:center;gap:4px;margin-top:6px;">${avatarHTML(uploader.name,'sm')}<span style="font-size:11px;color:var(--gray-400);">${uploader.name.split(' ')[0]}</span></div>` : ''}
        </div>
        <div class="doc-card-footer">
          <button class="btn btn-secondary btn-sm" onclick="downloadDoc('${doc.id}')">⬇️ Ver</button>
          <button class="btn btn-ghost btn-sm" onclick="deleteDoc('${doc.id}')" style="color:var(--danger);">️</button>
        </div>
      </div>
    `;
  }).join('');
}

function filterDocuments() {
  renderDocuments();
}

function downloadDoc(id) {
  showToast('Descargando documento... (demo)', 'info');
}

function deleteDoc(id) {
  if (!confirm('¿Eliminar este documento?')) return;
  const data = getData();
  data.documents = (data.documents || []).filter(d => d.id !== id);
  saveData(data);
  renderDocuments();
  showToast('Documento eliminado.', 'info');
}

// ---- Default demo documents ----
function getDefaultDocuments() {
  return [
    {
      id: 'doc1', name: 'Declaracion_IVA_Junio_2026', ext: 'PDF',
      size: '0.42 MB', taskId: 't1', sharedWith: 'u2',
      uploadedBy: 'u1', uploadedAt: new Date(Date.now() - 2*86400000).toISOString(), url: '#'
    },
    {
      id: 'doc2', name: 'Comprobantes_Venta_Castro', ext: 'XLSX',
      size: '1.23 MB', taskId: 't1', sharedWith: 'u2',
      uploadedBy: 'u1', uploadedAt: new Date(Date.now() - 86400000).toISOString(), url: '#'
    },
    {
      id: 'doc3', name: 'Datos_Hoja_Vida_Maria', ext: 'DOCX',
      size: '0.18 MB', taskId: 't2', sharedWith: 'u3',
      uploadedBy: 'u1', uploadedAt: new Date(Date.now() - 3*86400000).toISOString(), url: '#'
    },
    {
      id: 'doc4', name: 'Conciliacion_Bancaria_Julio', ext: 'XLSX',
      size: '2.10 MB', taskId: 't3', sharedWith: 'u4',
      uploadedBy: 'u4', uploadedAt: new Date(Date.now() - 5*86400000).toISOString(), url: '#'
    },
    {
      id: 'doc5', name: 'Formulario_104A_SRI', ext: 'PDF',
      size: '0.65 MB', taskId: null, sharedWith: 'all',
      uploadedBy: 'u1', uploadedAt: new Date(Date.now() - 7*86400000).toISOString(), url: '#'
    },
    {
      id: 'doc6', name: 'Instructivo_Retenciones_2026', ext: 'PDF',
      size: '1.05 MB', taskId: null, sharedWith: 'all',
      uploadedBy: 'u1', uploadedAt: new Date(Date.now() - 10*86400000).toISOString(), url: '#'
    }
  ];
}
