// ===================================
// MARJIN - Task Comments System
// ===================================

// ---- Add Comment ----
function addComment(taskId) {
  const input = document.getElementById('commentInput');
  if (!input) return;
  const text = input.value.trim();
  if (!text) return showToast('Escribe un comentario primero.', 'error');

  const data    = getData();
  const task    = data.tasks.find(t => t.id === taskId);
  if (!task) return;

  const user = JSON.parse(
    sessionStorage.getItem('marjin_user') ||
    localStorage.getItem('marjin_user') || '{}'
  );

  if (!task.comments) task.comments = [];
  const comment = {
    id:        generateId(),
    text,
    author:    user.name  || 'Usuario',
    authorId:  user.id    || null,
    role:      user.role  || 'worker',
    ts:        new Date().toISOString()
  };
  task.comments.push(comment);

  // Add notification
  data.notifications.unshift({
    id:   generateId(),
    text: ` Nuevo comentario en "${task.title}": "${text.slice(0,40)}${text.length>40?'...':''}"`,
    time: 'ahora',
    read: false
  });

  saveData(data);
  if (typeof logAudit === 'function') logAudit(`Comentario en tarea: "${task.title}"`, 'tareas');
  input.value = '';

  // Re-render comments
  renderComments(taskId);
  if (typeof renderNotifications === 'function') renderNotifications();
  showToast('Comentario añadido ', 'success');
}

// ---- Render Comments ----
function renderComments(taskId) {
  const data     = getData();
  const task     = data.tasks.find(t => t.id === taskId);
  const container = document.getElementById('commentsList');
  if (!container || !task) return;

  const comments = task.comments || [];

  if (!comments.length) {
    container.innerHTML = `
      <div style="padding:24px;text-align:center;color:var(--gray-400);font-size:13px;">
         Sin comentarios aún. Sé el primero.
      </div>
    `;
    return;
  }

  container.innerHTML = comments.map(c => {
    const [bg1, bg2] = avatarColor(c.author);
    const date = new Date(c.ts);
    const timeStr = date.toLocaleDateString('es-EC', { day:'numeric', month:'short', hour:'2-digit', minute:'2-digit' });
    const isAdmin = c.role === 'admin';

    return `
      <div style="display:flex;gap:10px;padding:12px 0;border-bottom:1px solid var(--gray-100);">
        <div class="avatar avatar-sm" style="background:linear-gradient(135deg,${bg1},${bg2});color:white;font-weight:700;flex-shrink:0;">
          ${avatarInitials(c.author)}
        </div>
        <div style="flex:1;min-width:0;">
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px;">
            <span style="font-size:13px;font-weight:700;color:var(--gray-900);">${c.author}</span>
            <span class="badge ${isAdmin ? 'badge-primary' : 'badge-success'}" style="font-size:9px;">
              ${isAdmin ? ' Admin' : '‍ Trabajadora'}
            </span>
            <span style="font-size:11px;color:var(--gray-400);margin-left:auto;">${timeStr}</span>
          </div>
          <p style="font-size:13px;color:var(--gray-700);margin:0;line-height:1.5;">${c.text}</p>
        </div>
      </div>
    `;
  }).join('');

  // Scroll to bottom
  container.scrollTop = container.scrollHeight;
}

// ---- Comments Panel HTML ----
function buildCommentsPanel(taskId) {
  return `
    <div style="margin-top:20px;border-top:1px solid var(--gray-100);padding-top:16px;">
      <h4 style="font-size:14px;font-weight:700;color:var(--gray-800);margin-bottom:12px;">
         Comentarios
      </h4>
      <div id="commentsList" style="max-height:220px;overflow-y:auto;margin-bottom:12px;"></div>
      <div style="display:flex;gap:8px;">
        <input type="text" id="commentInput" class="form-control"
          placeholder="Escribe un comentario..."
          style="flex:1;"
          onkeydown="if(event.key==='Enter')addComment('${taskId}')" />
        <button class="btn btn-primary btn-sm" onclick="addComment('${taskId}')">Enviar</button>
      </div>
    </div>
  `;
}
