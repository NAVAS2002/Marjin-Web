// ===================================
// MARJIN - Mensajería Interna
// ===================================

let activeChat = null; // current recipient id
let chatPolling = null;

// ---- Default demo conversations ----
function getDefaultMessages() {
  const now  = Date.now();
  const day  = 86400000;
  return [
    // Admin <-> Ana (u2)
    { id: 'm1', from:'u1', to:'u2', text:'Ana, recuerda que la declaración IVA de Castro vence el miércoles. ¿Cómo vas?', ts: new Date(now - 2*day - 3600000).toISOString(), read:true },
    { id: 'm2', from:'u2', to:'u1', text:'Hola Patricia, ya tengo el 60% completado. Mañana termino con los comprobantes.', ts: new Date(now - 2*day).toISOString(), read:true },
    { id: 'm3', from:'u1', to:'u2', text:'Perfecto, gracias. Te subí los comprobantes faltantes en documentos.', ts: new Date(now - day - 3600000).toISOString(), read:true },
    { id: 'm4', from:'u2', to:'u1', text:'Los recibí. ¡Gracias! Lo termino en la mañana.', ts: new Date(now - day).toISOString(), read:true },
    { id: 'm5', from:'u1', to:'u2', text:'¡Excelente! Cualquier duda me avisas ', ts: new Date(now - 3600000).toISOString(), read:false },
    // Admin <-> Carmen (u3)
    { id: 'm6', from:'u1', to:'u3', text:'Carmen, ¿pudiste revisar los datos de la hoja de vida de la Sra. Rodríguez?', ts: new Date(now - day - 7200000).toISOString(), read:true },
    { id: 'm7', from:'u3', to:'u1', text:'Sí, tengo toda la info. Empiezo hoy mismo.', ts: new Date(now - day - 3600000).toISOString(), read:true },
    { id: 'm8', from:'u3', to:'u1', text:'Pregunta rápida: ¿el modelo es ejecutivo o cronológico?', ts: new Date(now - 1800000).toISOString(), read:false },
    // Admin <-> Sofía (u4)
    { id: 'm9', from:'u4', to:'u1', text:'Buenas tardes Patricia, ya terminé la conciliación bancaria. Ya la marqué como completada.', ts: new Date(now - day).toISOString(), read:true },
    { id: 'm10', from:'u1', to:'u4', text:'¡Perfecto Sofía! Excelente trabajo, muy puntual como siempre ', ts: new Date(now - day + 3600000).toISOString(), read:true }
  ];
}

// ---- Init messaging section ----
function renderMensajeria(senderRole) {
  const data = getData();
  if (!data.messages) { data.messages = getDefaultMessages(); saveData(data); }

  const isAdmin  = senderRole === 'admin';
  const myId     = isAdmin ? 'u1' : (window._workerId || 'u2');
  const contacts = isAdmin
    ? data.users.filter(u => u.role === 'worker')
    : data.users.filter(u => u.role === 'admin');

  const container = document.getElementById('mensajeriaSection');
  if (!container) return;

  container.innerHTML = `
    <div class="chat-shell" id="chatShell">
      <!-- Contact list -->
      <div class="chat-sidebar">
        <div class="chat-sidebar-header">
          <h3> Mensajes</h3>
          <div class="search-bar" style="max-width:100%;">
            <input type="text" placeholder="Buscar conversación..." oninput="filterContacts(this.value,'${myId}')" />
          </div>
        </div>
        <div class="chat-contacts" id="chatContacts">
          ${contacts.map(c => buildContactItem(c, myId, data.messages)).join('')}
        </div>
      </div>

      <!-- Chat area -->
      <div class="chat-area" id="chatArea">
        <div class="chat-empty" id="chatEmpty">
          <div class="chat-empty-icon"></div>
          <p style="font-size:14px;font-weight:600;color:var(--gray-600);">Selecciona una conversación</p>
          <p style="font-size:12px;">Haz clic en un contacto para comenzar</p>
        </div>
      </div>
    </div>
  `;

  // Auto-open first contact if on mobile
  if (window.innerWidth > 768 && contacts.length > 0) {
    openChat(contacts[0].id, myId);
  }
}

function buildContactItem(contact, myId, messages) {
  const conversation = messages.filter(m =>
    (m.from === myId && m.to === contact.id) ||
    (m.from === contact.id && m.to === myId)
  ).sort((a,b) => new Date(b.ts)-new Date(a.ts));

  const last     = conversation[0];
  const unread   = messages.filter(m => m.from === contact.id && m.to === myId && !m.read).length;
  const lastText = last ? (last.text.length > 35 ? last.text.slice(0,35)+'…' : last.text) : 'Sin mensajes';
  const lastTime = last ? timeAgo(last.ts) : '';
  const [bg1,bg2]= avatarColor(contact.name);

  return `
    <div class="chat-contact" id="contact-${contact.id}" onclick="openChat('${contact.id}','${myId}')">
      <div class="avatar avatar-md" style="background:linear-gradient(135deg,${bg1},${bg2});color:white;font-weight:700;position:relative;">
        ${avatarInitials(contact.name)}
        <span style="position:absolute;bottom:0;right:0;width:10px;height:10px;background:var(--success);border-radius:50%;border:2px solid white;"></span>
      </div>
      <div class="chat-contact-info">
        <div class="chat-contact-name">${contact.name}</div>
        <div class="chat-contact-last ${unread?'font-semibold':''}" style="${unread?'color:var(--gray-700);':''}">${lastText}</div>
      </div>
      <div class="chat-contact-meta">
        <span class="chat-contact-time">${lastTime}</span>
        ${unread > 0 ? `<span class="chat-unread">${unread}</span>` : ''}
      </div>
    </div>
  `;
}

// ---- Open Chat ----
function openChat(recipientId, myId) {
  activeChat = recipientId;
  const data      = getData();
  const recipient = data.users.find(u => u.id === recipientId);
  if (!recipient) return;

  // Mark messages as read
  data.messages = (data.messages||[]).map(m => {
    if (m.from === recipientId && m.to === myId) m.read = true;
    return m;
  });
  saveData(data);

  // Update contact items
  document.querySelectorAll('.chat-contact').forEach(el => el.classList.remove('active'));
  const contactEl = document.getElementById(`contact-${recipientId}`);
  if (contactEl) contactEl.classList.add('active');

  // Render chat area
  const [bg1,bg2] = avatarColor(recipient.name);
  const chatArea  = document.getElementById('chatArea');
  if (!chatArea) return;

  chatArea.innerHTML = `
    <div class="chat-area-header">
      <div class="avatar avatar-md" style="background:linear-gradient(135deg,${bg1},${bg2});color:white;font-weight:700;">${avatarInitials(recipient.name)}</div>
      <div style="flex:1;">
        <div class="chat-area-name">${recipient.name}</div>
        <div class="chat-area-status">En línea</div>
      </div>
      <button class="btn btn-ghost btn-sm" onclick="showSection('tareas')" style="color:var(--gray-500);" data-tooltip="Nueva tarea"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:middle;"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg></button>
    </div>
    <div class="chat-messages" id="chatMessages"></div>
    <div class="chat-input-bar">
      <textarea class="chat-input" id="chatInput" placeholder="Escribe un mensaje..."
        rows="1"
        onkeydown="handleChatKey(event,'${recipientId}','${myId}')"
        oninput="autoResizeTextarea(this)"
      ></textarea>
      <button class="chat-send-btn" id="chatSendBtn" onclick="sendMessage('${recipientId}','${myId}')" aria-label="Enviar">
        
      </button>
    </div>
  `;

  renderMessages(recipientId, myId);

  // Focus input
  setTimeout(() => document.getElementById('chatInput')?.focus(), 100);

  // Update unread badge
  updateMsgBadge(myId);
}

// ---- Render messages ----
function renderMessages(recipientId, myId) {
  const data   = getData();
  const msgs   = (data.messages||[]).filter(m =>
    (m.from === myId && m.to === recipientId) ||
    (m.from === recipientId && m.to === myId)
  ).sort((a,b) => new Date(a.ts)-new Date(b.ts));

  const container = document.getElementById('chatMessages');
  if (!container) return;

  if (!msgs.length) {
    container.innerHTML = `
      <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;flex:1;gap:8px;padding:40px;">
        <div style="font-size:40px;opacity:0.3;"></div>
        <p style="font-size:13px;color:var(--gray-400);">¡Inicia la conversación!</p>
      </div>
    `;
    return;
  }

  // Group by date
  let lastDate = null;
  let html     = '';

  msgs.forEach(m => {
    const isSent = m.from === myId;
    const sender = getData().users.find(u => u.id === m.from);
    const msgDate = new Date(m.ts).toLocaleDateString('es-EC', { day:'numeric', month:'long' });
    const msgTime = new Date(m.ts).toLocaleTimeString('es-EC', { hour:'2-digit', minute:'2-digit' });

    if (msgDate !== lastDate) {
      html += `<div class="msg-date-separator"><span>${msgDate === new Date().toLocaleDateString('es-EC',{day:'numeric',month:'long'}) ? 'Hoy' : msgDate}</span></div>`;
      lastDate = msgDate;
    }

    const [bg1,bg2] = avatarColor(sender?.name);
    html += `
      <div class="msg-group ${isSent?'sent':'received'}">
        ${!isSent ? `<div class="avatar avatar-sm" style="background:linear-gradient(135deg,${bg1},${bg2});color:white;font-weight:700;flex-shrink:0;">${avatarInitials(sender?.name)}</div>` : ''}
        <div class="msg-bubble ${isSent?'sent':'received'}">
          ${!isSent ? `<div class="msg-author">${sender?.name?.split(' ')[0]||'—'}</div>` : ''}
          ${m.text}
          <span class="msg-time">${msgTime}${isSent?' ':''}</span>
        </div>
      </div>
    `;
  });

  container.innerHTML = html;
  container.scrollTop = container.scrollHeight;
}

// ---- Send message ----
function sendMessage(recipientId, myId) {
  const input = document.getElementById('chatInput');
  const text  = input?.value.trim();
  if (!text) return;

  const data = getData();
  if (!data.messages) data.messages = [];

  const newMsg = {
    id:   generateId(),
    from: myId,
    to:   recipientId,
    text,
    ts:   new Date().toISOString(),
    read: false
  };

  data.messages.push(newMsg);

  // Add notification for recipient
  const recipient = data.users.find(u => u.id === recipientId);
  const sender    = data.users.find(u => u.id === myId);
  data.notifications.unshift({
    id:   generateId(),
    text: `Nuevo mensaje de ${sender?.name?.split(' ')[0]}: "${text.slice(0,40)}${text.length>40?'…':''}"`,
    time: 'ahora',
    read: false
  });

  saveData(data);

  // Clear input and re-render
  input.value = '';
  input.style.height = '';
  renderMessages(recipientId, myId);
  refreshContactList(myId);
  updateMsgBadge(myId);

  // Simulate reply after 2-4s (demo)
  if (myId === 'u1') simulateReply(recipientId, myId);
}

// ---- Simulate auto-reply (demo) ----
function simulateReply(recipientId, myId) {
  const replies = [
    '¡Entendido! Lo tomo en cuenta.',
    'Perfecto, gracias por la información ',
    'De acuerdo, lo reviso ahora mismo.',
    'Ok, ya estoy trabajando en ello.',
    '¡Listo! En cuanto tenga novedades te aviso.',
    'Entendido. ¿Algo más que deba saber?',
    '¡Muchas gracias! Seguimos en contacto.',
  ];

  const delay = 2000 + Math.random() * 3000;

  setTimeout(() => {
    if (activeChat !== recipientId) return; // user changed chat

    // Show typing
    const msgs = document.getElementById('chatMessages');
    if (!msgs) return;
    const typingDiv = document.createElement('div');
    typingDiv.className = 'msg-group received';
    typingDiv.id = 'typingIndicator';
    typingDiv.innerHTML = `<div class="typing-indicator"><div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div></div>`;
    msgs.appendChild(typingDiv);
    msgs.scrollTop = msgs.scrollHeight;

    setTimeout(() => {
      typingDiv.remove();
      const data = getData();
      if (!data.messages) data.messages = [];
      const reply = replies[Math.floor(Math.random() * replies.length)];
      data.messages.push({
        id: generateId(),
        from: recipientId,
        to:   myId,
        text: reply,
        ts:   new Date().toISOString(),
        read: true
      });
      saveData(data);
      renderMessages(recipientId, myId);
      refreshContactList(myId);
    }, 1200);

  }, delay);
}

// ---- Handle keyboard in chat ----
function handleChatKey(e, recipientId, myId) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendMessage(recipientId, myId);
  }
}

// ---- Auto-resize textarea ----
function autoResizeTextarea(el) {
  el.style.height = '';
  el.style.height = Math.min(el.scrollHeight, 100) + 'px';
}

// ---- Filter contacts ----
function filterContacts(query, myId) {
  const data = getData();
  const q    = query.toLowerCase();
  document.querySelectorAll('.chat-contact').forEach(el => {
    const name = el.querySelector('.chat-contact-name')?.textContent.toLowerCase() || '';
    el.style.display = name.includes(q) ? '' : 'none';
  });
}

// ---- Refresh contact list ----
function refreshContactList(myId) {
  const data     = getData();
  const contacts = document.querySelectorAll('.chat-contact');
  contacts.forEach(el => {
    const id = el.id.replace('contact-', '');
    const contact = data.users.find(u => u.id === id);
    if (!contact) return;

    const conv    = (data.messages||[]).filter(m =>
      (m.from === myId && m.to === id) || (m.from === id && m.to === myId)
    ).sort((a,b) => new Date(b.ts)-new Date(a.ts));

    const last   = conv[0];
    const unread = (data.messages||[]).filter(m => m.from === id && m.to === myId && !m.read).length;
    const lastEl = el.querySelector('.chat-contact-last');
    const timeEl = el.querySelector('.chat-contact-time');
    const badgeContainer = el.querySelector('.chat-contact-meta');

    if (lastEl && last) lastEl.textContent = last.text.slice(0,35) + (last.text.length>35?'…':'');
    if (timeEl && last) timeEl.textContent = timeAgo(last.ts);
    if (badgeContainer) {
      const existingBadge = badgeContainer.querySelector('.chat-unread');
      if (existingBadge) existingBadge.remove();
      if (unread > 0) {
        badgeContainer.insertAdjacentHTML('beforeend', `<span class="chat-unread">${unread}</span>`);
      }
    }
  });
}

// ---- Update message badge in nav ----
function updateMsgBadge(myId) {
  const data   = getData();
  const unread = (data.messages||[]).filter(m => m.to === myId && !m.read).length;
  const badge  = document.getElementById('msgNavBadge');
  if (badge) { badge.textContent = unread; badge.style.display = unread > 0 ? 'inline' : 'none'; }
  // Also update notifications
  if (typeof renderNotifications === 'function') renderNotifications();
}

// ---- Time ago helper ----
function timeAgo(ts) {
  const diff = Date.now() - new Date(ts).getTime();
  const mins = Math.floor(diff/60000);
  if (mins < 1)  return 'ahora';
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins/60);
  if (hrs < 24)  return `${hrs}h`;
  const days = Math.floor(hrs/24);
  return `${days}d`;
}
