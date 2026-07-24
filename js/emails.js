// ===================================
// MARJIN - Email Template Generator
// ===================================

const EMAIL_TEMPLATES = [
  {
    id: 'recordatorio_vencimiento',
    name: 'Recordatorio de vencimiento SRI',
    icon: '⏰',
    color: '#EF4444',
    subject: 'Recordatorio: Vencimiento tributario próximo — {empresa}',
    body: `Estimado/a {nombre},

Espero que se encuentre bien. Le escribo para recordarle que su próxima obligación tributaria con el SRI está por vencer:

 OBLIGACIÓN: {obligacion}
 FECHA LÍMITE: {fecha}
 VALOR ESTIMADO: {monto}

Para evitar multas e intereses, es importante realizar la declaración antes de la fecha indicada.

Por favor, contáctenos a la brevedad si necesita que preparemos la documentación necesaria o si tiene alguna consulta.

Atentamente,
{firmante}
Marjin — Servicios Contables y Tributarios
 admin@marjin.ec |  Portoviejo, Ecuador`
  },
  {
    id: 'cobro_servicio',
    name: 'Cobro por servicio realizado',
    icon: '',
    color: '#22C55E',
    subject: 'Cobro por servicios contables — {empresa}',
    body: `Estimado/a {nombre},

Le informo que el servicio contable solicitado ha sido completado exitosamente:

 SERVICIO: {servicio}
 FECHA DE ENTREGA: {fecha}
 MONTO A CANCELAR: {monto}

Para realizar el pago, puede transferir a:
 Banco: Banco del Pacífico
 Cuenta: XXXX-XXXX-XXXX
 Beneficiario: Marjin

Por favor, envíe el comprobante de pago una vez realizada la transferencia.

Si tiene alguna pregunta sobre la factura, no dude en contactarnos.

Atentamente,
{firmante}
Marjin — Servicios Contables y Tributarios
 admin@marjin.ec`
  },
  {
    id: 'documentos_pendientes',
    name: 'Solicitud de documentos pendientes',
    icon: '',
    color: '#F59E0B',
    subject: 'Documentos requeridos para declaración — {empresa}',
    body: `Estimado/a {nombre},

Para poder proceder con su declaración tributaria correspondiente a {periodo}, necesitamos que nos proporcione los siguientes documentos:

 DOCUMENTOS REQUERIDOS:
□ Facturas de compras del período
□ Facturas de ventas del período
□ Estado de cuenta bancario
□ Retenciones recibidas

️ FECHA LÍMITE PARA ENTREGA DE DOCUMENTOS: {fecha}

Por favor, háganos llegar los documentos digitalizados a admin@marjin.ec o de forma presencial en nuestras oficinas.

En caso de no contar con todos los documentos a tiempo, el plazo de entrega de la declaración podría verse afectado.

Atentamente,
{firmante}
Marjin — Servicios Contables y Tributarios
 admin@marjin.ec |  Portoviejo, Ecuador`
  },
  {
    id: 'bienvenida_cliente',
    name: 'Bienvenida a nuevo cliente',
    icon: '',
    color: '#29B6F6',
    subject: 'Bienvenido/a a Marjin — Servicios Contables',
    body: `Estimado/a {nombre},

Es un placer darle la bienvenida a Marjin, su aliado estratégico en servicios contables y tributarios.

A partir de hoy, nos encargamos de:
 Declaraciones de IVA mensual
 Declaración de Impuesto a la Renta anual
 Anexo Transaccional Simplificado (ATS)
 Retenciones en la fuente
 Asesoría tributaria permanente

PRÓXIMOS PASOS:
1. Le enviaremos un recordatorio 5 días antes de cada vencimiento
2. Necesitaremos sus documentos 10 días antes de la fecha límite
3. Mantendremos comunicación constante sobre el estado de sus declaraciones

Cualquier consulta, estamos a su disposición.

Atentamente,
{firmante}
Marjin — Servicios Contables y Tributarios
 admin@marjin.ec |  Portoviejo, Ecuador`
  },
  {
    id: 'declaracion_lista',
    name: 'Declaración completada',
    icon: '',
    color: '#22C55E',
    subject: ' Su declaración ha sido completada — {empresa}',
    body: `Estimado/a {nombre},

Nos complace informarle que su declaración tributaria ha sido completada y presentada exitosamente ante el SRI:

 DECLARACIÓN: {obligacion}
 FECHA DE PRESENTACIÓN: {fecha}
 NÚMERO DE FORMULARIO: {numero}
 VALOR DECLARADO: {monto}

Puede verificar el estado de su declaración en: https://declaraciones.sri.gob.ec

Adjuntamos el comprobante de presentación para sus archivos. Por favor, consérvelo en un lugar seguro.

Gracias por confiar en nuestros servicios.

Atentamente,
{firmante}
Marjin — Servicios Contables y Tributarios
 admin@marjin.ec`
  },
];

// ---- Main Email Generator ----
function openEmailGenerator(taskId) {
  const data     = getData();
  const task     = taskId ? data.tasks.find(t => t.id === taskId) : null;
  const admin    = data.users.find(u => u.role === 'admin');
  const sol      = task?.solicitanteId ? (data.solicitantes||[]).find(s => s.id === task.solicitanteId) : null;

  if (document.getElementById('emailGenModal')) return;

  const modal = document.createElement('div');
  modal.id = 'emailGenModal';
  modal.className = 'modal-overlay';
  modal.style.cssText = 'display:flex;';
  modal.innerHTML = `
    <div class="modal" style="max-width:720px;width:100%;">
      <div class="modal-header">
        <h3 style="font-size:16px;"> Generador de Emails para Clientes</h3>
        <button class="modal-close" onclick="document.getElementById('emailGenModal').remove();document.body.style.overflow='';"></button>
      </div>
      <div class="modal-body">

        <!-- Template selector -->
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px;margin-bottom:16px;">
          ${EMAIL_TEMPLATES.map((t,i) => `
            <div class="template-card" onclick="selectEmailTemplate('${t.id}','${taskId||''}')"
              style="padding:12px;border-radius:10px;border:2px solid var(--gray-200);cursor:pointer;text-align:center;transition:all 0.2s;"
              onmouseover="this.style.borderColor='${t.color}';this.style.background='${t.color}11'"
              onmouseout="this.style.borderColor='var(--gray-200)';this.style.background=''">
              <div style="font-size:24px;margin-bottom:6px;">${t.icon}</div>
              <div style="font-size:11px;font-weight:700;color:var(--gray-700);line-height:1.3;">${t.name}</div>
            </div>
          `).join('')}
        </div>

        <!-- Email form -->
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:12px;">
          <div class="form-group">
            <label class="form-label">Para (Email)</label>
            <input type="email" id="emailTo" class="form-control" value="${sol?.email || ''}" placeholder="cliente@email.com" />
          </div>
          <div class="form-group">
            <label class="form-label">Nombre del cliente</label>
            <input type="text" id="emailClientName" class="form-control" value="${sol?.nombre || ''}" placeholder="Nombre completo" />
          </div>
        </div>
        <div class="form-group" style="margin-bottom:12px;">
          <label class="form-label">Asunto</label>
          <input type="text" id="emailSubject" class="form-control" placeholder="Asunto del email" />
        </div>
        <div class="form-group">
          <label class="form-label">Cuerpo del mensaje</label>
          <textarea id="emailBody" class="form-control" rows="12" style="font-family:monospace;font-size:12px;resize:vertical;"></textarea>
        </div>

        <!-- Quick variables -->
        <div style="padding:10px;background:var(--gray-50);border-radius:var(--radius-md);margin-top:8px;">
          <p style="font-size:11px;font-weight:700;color:var(--gray-500);margin-bottom:6px;">Variables disponibles:</p>
          <div style="display:flex;flex-wrap:wrap;gap:6px;">
            ${['{nombre}','{empresa}','{fecha}','{monto}','{obligacion}','{servicio}','{periodo}','{firmante}','{numero}'].map(v =>
              `<span style="font-size:10px;background:var(--primary-xlight);color:var(--primary-dark);padding:2px 8px;border-radius:4px;cursor:pointer;font-family:monospace;"
                onclick="insertVar('${v}')">${v}</span>`
            ).join('')}
          </div>
        </div>
      </div>
      <div class="modal-footer" style="justify-content:space-between;">
        <div style="display:flex;gap:8px;">
          <button class="btn btn-secondary btn-sm" onclick="previewEmail()">️ Vista previa</button>
          <button class="btn btn-secondary btn-sm" onclick="copyEmail()"> Copiar</button>
        </div>
        <div style="display:flex;gap:8px;">
          <button class="btn btn-ghost btn-sm" onclick="document.getElementById('emailGenModal').remove();document.body.style.overflow='';">Cancelar</button>
          <button class="btn btn-primary btn-sm" onclick="openMailClient()"> Abrir en correo</button>
        </div>
      </div>
    </div>
  `;
  modal.addEventListener('click', e => {
    if (e.target === modal) {
      modal.remove();
      document.body.style.overflow = '';
    }
  });
  document.body.appendChild(modal);
  document.body.style.overflow = 'hidden';

  // Pre-select first template if task provided
  if (task) selectEmailTemplate('recordatorio_vencimiento', taskId);
}

function selectEmailTemplate(templateId, taskId) {
  const tpl  = EMAIL_TEMPLATES.find(t => t.id === templateId);
  if (!tpl) return;

  const data    = getData();
  const task    = taskId ? data.tasks.find(t => t.id === taskId) : null;
  const admin   = data.users.find(u => u.role === 'admin');
  const sol     = task?.solicitanteId ? (data.solicitantes||[]).find(s => s.id === task.solicitanteId) : null;

  const vars = {
    '{nombre}':     sol?.nombre || document.getElementById('emailClientName')?.value || 'Cliente',
    '{empresa}':    sol?.nombre || 'la empresa',
    '{fecha}':      task ? formatDate(task.dueDate) : new Date().toLocaleDateString('es-EC'),
    '{monto}':      task ? `$${task.payment.toFixed(2)}` : '$0.00',
    '{obligacion}': task?.title || 'Declaración tributaria',
    '{servicio}':   task?.title || 'Servicio contable',
    '{periodo}':    new Date().toLocaleDateString('es-EC', { month:'long', year:'numeric' }),
    '{firmante}':   admin?.name || 'Administradora',
    '{numero}':     `F-${Date.now().toString().slice(-6)}`,
  };

  let subject = tpl.subject;
  let body    = tpl.body;
  Object.entries(vars).forEach(([k, v]) => {
    subject = subject.replaceAll(k, v);
    body    = body.replaceAll(k, v);
  });

  const subEl = document.getElementById('emailSubject');
  const bodEl = document.getElementById('emailBody');
  const namEl = document.getElementById('emailClientName');
  const toEl  = document.getElementById('emailTo');

  if (subEl) subEl.value = subject;
  if (bodEl) bodEl.value = body;
  if (namEl && sol) namEl.value = sol.nombre;
  if (toEl  && sol) toEl.value  = sol.email || '';

  if (typeof logAudit === 'function') logAudit(`Plantilla de email seleccionada: ${tpl.name}`, 'general');
}

function insertVar(variable) {
  const ta = document.getElementById('emailBody');
  if (!ta) return;
  const start = ta.selectionStart;
  const end   = ta.selectionEnd;
  ta.value = ta.value.substring(0, start) + variable + ta.value.substring(end);
  ta.selectionStart = ta.selectionEnd = start + variable.length;
  ta.focus();
}

function copyEmail() {
  const subject = document.getElementById('emailSubject')?.value || '';
  const body    = document.getElementById('emailBody')?.value    || '';
  const full    = `Asunto: ${subject}\n\n${body}`;
  navigator.clipboard.writeText(full).then(() => {
    showToast('Email copiado al portapapeles ', 'success');
  }).catch(() => {
    showToast('No se pudo copiar. Copia manualmente.', 'error');
  });
}

function openMailClient() {
  const to      = encodeURIComponent(document.getElementById('emailTo')?.value    || '');
  const subject = encodeURIComponent(document.getElementById('emailSubject')?.value || '');
  const body    = encodeURIComponent(document.getElementById('emailBody')?.value    || '');
  window.open(`mailto:${to}?subject=${subject}&body=${body}`, '_blank');
  if (typeof logAudit === 'function') logAudit('Email de cliente abierto en cliente de correo', 'general');
}

function previewEmail() {
  const subject = document.getElementById('emailSubject')?.value || '(sin asunto)';
  const body    = document.getElementById('emailBody')?.value    || '';
  const to      = document.getElementById('emailTo')?.value      || 'cliente@email.com';
  const html    = `<!DOCTYPE html>
<html><head><meta charset="UTF-8"><style>
body{font-family:Arial,sans-serif;max-width:600px;margin:40px auto;color:#1a1a1a;background:#f8f9fa;padding:20px;}
.email-card{background:white;border-radius:12px;padding:32px;box-shadow:0 4px 20px rgba(0,0,0,0.08);}
.email-header{border-bottom:3px solid #29B6F6;padding-bottom:16px;margin-bottom:24px;}
.email-meta{font-size:12px;color:#64748B;margin-bottom:4px;}
.email-subject{font-size:20px;font-weight:800;color:#0F172A;}
pre{white-space:pre-wrap;font-family:inherit;font-size:14px;line-height:1.7;color:#334155;}
.badge{background:#E1F5FE;color:#0288D1;padding:4px 10px;border-radius:20px;font-size:11px;font-weight:700;}
</style></head>
<body>
<div class="email-card">
  <div class="email-header">
    <div class="email-meta"> Para: <strong>${to}</strong></div>
    <div class="email-subject">${subject}</div>
    <span class="badge">Vista previa — Marjin</span>
  </div>
  <pre>${body}</pre>
</div>
</body></html>`;

  const win = window.open('', '_blank', 'width=680,height=580');
  if (win) { win.document.write(html); win.document.close(); }
}
