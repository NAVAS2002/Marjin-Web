// ===================================
// MARJIN - Generador de Recibos/Facturas
// ===================================

function generarRecibo(taskId) {
  const data = getData();
  const task = data.tasks.find(t => t.id === taskId);
  if (!task) return showToast('Tarea no encontrada.', 'error');

  const worker      = getUserById(task.assignedTo);
  const cat         = getCategoryById(task.category);
  const solicitante = task.solicitanteId
    ? (data.solicitantes||[]).find(s => s.id === task.solicitanteId)
    : null;
  const admin       = data.users.find(u => u.role === 'admin');

  const reciboNum   = `MRJ-${new Date().getFullYear()}-${String(data.tasks.indexOf(task)+1).padStart(4,'0')}`;
  const fecha       = new Date().toLocaleDateString('es-EC', { day:'numeric', month:'long', year:'numeric' });
  const iva12       = task.payment * 0.12;
  const base        = task.payment;
  const total       = base + iva12;

  const html = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<title>Recibo ${reciboNum}</title>
<style>
  * { margin:0; padding:0; box-sizing:border-box; }
  body { font-family: 'Arial', sans-serif; color: #1a1a1a; background: white; padding: 40px; max-width: 760px; margin: 0 auto; }
  .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 36px; padding-bottom: 24px; border-bottom: 3px solid #29B6F6; }
  .brand h1 { font-size: 32px; font-weight: 900; color: #0F172A; letter-spacing: -1px; }
  .brand p { font-size: 12px; color: #64748B; margin-top: 4px; }
  .recibo-info { text-align: right; }
  .recibo-num { font-size: 18px; font-weight: 800; color: #29B6F6; }
  .recibo-date { font-size: 12px; color: #64748B; margin-top: 4px; }
  .status-badge { display: inline-block; padding: 4px 12px; border-radius: 20px; font-size: 11px; font-weight: 700; margin-top: 8px; }
  .status-paid { background: #DCFCE7; color: #15803D; }
  .status-pending { background: #FEF3C7; color: #92400E; }
  .parties { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-bottom: 32px; }
  .party-card { padding: 16px; background: #F8FAFC; border-radius: 10px; border: 1px solid #E2E8F0; }
  .party-card h3 { font-size: 10px; text-transform: uppercase; letter-spacing: 0.5px; color: #94A3B8; margin-bottom: 8px; }
  .party-card .name { font-size: 16px; font-weight: 800; color: #0F172A; }
  .party-card p { font-size: 12px; color: #64748B; margin-top: 3px; }
  .service-table { width: 100%; border-collapse: collapse; margin-bottom: 24px; }
  .service-table th { padding: 10px 14px; text-align: left; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; color: #94A3B8; background: #F1F5F9; }
  .service-table td { padding: 14px; border-bottom: 1px solid #E2E8F0; font-size: 13px; vertical-align: top; }
  .service-table tr:last-child td { border-bottom: none; }
  .totals { margin-left: auto; width: 280px; }
  .total-row { display: flex; justify-content: space-between; padding: 6px 0; font-size: 13px; color: #64748B; }
  .total-row.main { font-size: 18px; font-weight: 900; color: #0F172A; padding-top: 12px; border-top: 2px solid #0F172A; margin-top: 6px; }
  .footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #E2E8F0; display: flex; justify-content: space-between; align-items: flex-end; }
  .signature-line { width: 200px; border-bottom: 1px solid #94A3B8; margin-top: 40px; margin-bottom: 4px; }
  .note { font-size: 11px; color: #94A3B8; max-width: 300px; }
  @media print { body { padding: 20px; } }
</style>
</head>
<body>
  <div class="header">
    <div class="brand">
      <h1>Marjin</h1>
      <p>Servicios Contables y Tributarios</p>
      <p>Portoviejo, Manabí — Ecuador</p>
    </div>
    <div class="recibo-info">
      <div class="recibo-num">Recibo N° ${reciboNum}</div>
      <div class="recibo-date">Fecha: ${fecha}</div>
      <div class="status-badge ${task.paid ? 'status-paid' : 'status-pending'}">
        ${task.paid ? ' PAGADO' : '⏳ PENDIENTE DE PAGO'}
      </div>
    </div>
  </div>

  <div class="parties">
    <div class="party-card">
      <h3>Prestador del Servicio</h3>
      <div class="name">${admin?.name || 'Patricia López'}</div>
      <p>${admin?.email || 'admin@marjin.ec'}</p>
      <p>Portoviejo, Ecuador</p>
    </div>
    <div class="party-card">
      <h3>Cliente / Solicitante</h3>
      <div class="name">${solicitante?.nombre || 'Cliente General'}</div>
      ${solicitante?.ruc ? `<p>RUC/CI: ${solicitante.ruc}</p>` : ''}
      ${solicitante?.email ? `<p>${solicitante.email}</p>` : ''}
      ${solicitante?.telefono ? `<p>Tel: ${solicitante.telefono}</p>` : ''}
    </div>
  </div>

  <table class="service-table">
    <thead>
      <tr>
        <th>#</th>
        <th>Descripción del Servicio</th>
        <th>Categoría</th>
        <th>Responsable</th>
        <th style="text-align:right;">Monto</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td style="color:#94A3B8;">01</td>
        <td>
          <strong>${task.title}</strong>
          ${task.description ? `<br><span style="font-size:11px;color:#64748B;">${task.description}</span>` : ''}
          <br><span style="font-size:11px;color:#94A3B8;">Período: ${formatDate(task.dueDate)}</span>
        </td>
        <td><span style="padding:3px 8px;background:#E1F5FE;border-radius:4px;font-size:11px;color:#0288D1;">${cat?.name || '—'}</span></td>
        <td style="font-size:12px;color:#475569;">${worker?.name || '—'}</td>
        <td style="text-align:right;font-weight:700;">$${task.payment.toFixed(2)}</td>
      </tr>
    </tbody>
  </table>

  <div class="totals">
    <div class="total-row">
      <span>Subtotal:</span>
      <span>$${base.toFixed(2)}</span>
    </div>
    <div class="total-row">
      <span>IVA 12%:</span>
      <span>$${iva12.toFixed(2)}</span>
    </div>
    <div class="total-row main">
      <span>TOTAL:</span>
      <span>$${total.toFixed(2)}</span>
    </div>
  </div>

  <div class="footer">
    <div>
      <p class="note">Gracias por confiar en nuestros servicios contables y tributarios.<br>
        Para consultas: admin@marjin.ec</p>
    </div>
    <div style="text-align:center;">
      <div class="signature-line"></div>
      <p style="font-size:12px;color:#475569;font-weight:600;">${admin?.name || 'Patricia López'}</p>
      <p style="font-size:11px;color:#94A3B8;">Administradora — Marjin</p>
    </div>
  </div>

  <script>window.print(); setTimeout(() => window.close(), 500);</script>
</body>
</html>`;

  const win = window.open('', '_blank', 'width=800,height=650');
  if (win) {
    win.document.write(html);
    win.document.close();
  }

  if (typeof logAudit === 'function') logAudit(`Recibo generado: "${task.title}" — ${reciboNum}`, 'documentos');
  showToast(`Recibo ${reciboNum} generado `, 'success');
}
