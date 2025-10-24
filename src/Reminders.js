// === SISTEMA DE RECORDATORIOS ===

/**
 * Función que recorre todas las reservas y, para cada fila:
 *  - Si no ha pagado la fianza y han pasado ≥24 h desde fechaReserva → envía recordatorio de fianza.
 *  - Si no ha pagado el alquiler y faltan ≤5 días para diaSeleccionado → envía recordatorio de alquiler.
 */
function dailyReminderCheck() {
  const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
  const sheet = ss.getSheetByName(CONFIG.SHEET_RES);
  if (!sheet) return;

  const data = sheet.getDataRange().getValues();
  if (data.length < 2) return;

  const idx = createColumnIndexMap(data[0]);
  const now = new Date();

  // Iterar cada fila de datos
  data.slice(1).forEach((row) => {
    const name = row[idx['Nombre']];
    const email = row[idx['Email']];
    const precio = row[idx['precio']];
    const fechaReserva = new Date(row[idx['fechaReserva']]);
    const diaSeleccionado = new Date(row[idx['diaSeleccionado']]);
    const paidDeposit = String(row[idx['fianza']]).trim() === 'Si';
    const paidRental = String(row[idx['pagado']]).trim() === 'Si';

    // Calcular fechas formateadas
    const dueDate = new Date(diaSeleccionado);
    dueDate.setDate(diaSeleccionado.getDate() - LIMITS.PAYMENT_DEADLINE_DAYS);
    
    const formattedReserva = Utilities.formatDate(fechaReserva, Session.getScriptTimeZone(), 'dd-MM-yyyy');
    const formattedEvento = Utilities.formatDate(diaSeleccionado, Session.getScriptTimeZone(), 'dd-MM-yyyy');
    const formattedDueDate = Utilities.formatDate(dueDate, Session.getScriptTimeZone(), 'dd-MM-yyyy');

    // 1) Recordatorio fianza después de 24h
    if (!paidDeposit) {
      const hoursSince = (now - fechaReserva) / 36e5;
      if (hoursSince >= LIMITS.DEPOSIT_DEADLINE_HOURS) {
        sendDepositReminder(email, name, formattedReserva);
      }
    }

    // 2) Recordatorio alquiler a ≤5 días del evento
    if (!paidRental) {
      const daysUntil = (diaSeleccionado - now) / 864e5;
      if (daysUntil <= LIMITS.REMINDER_DAYS && daysUntil > 0) {
        sendRentalReminder(email, name, formattedEvento, precio, formattedDueDate);
      }
    }
  });

  // Generar resumen para el administrador
  const summaryRows = [];
  data.slice(1).forEach((row) => {
    const paidDeposit = String(row[idx['fianza']]).trim() === 'Si';
    const paidRental = String(row[idx['pagado']]).trim() === 'Si';

    if (!paidDeposit || !paidRental) {
      summaryRows.push({
        deposit: paidDeposit,
        rental: paidRental,
        name: row[idx['Nombre']],
        email: row[idx['Email']],
        phone: row[idx['Teléfono']],
        day: row[idx['diaSeleccionado']],
        slot: row[idx['tramoHorario']],
        fechaReserva: row[idx['fechaReserva']]
      });
    }
  });

  if (summaryRows.length > 0) {
    // Construir tabla de resumen con diseño moderno
    let tableRows = '';
    
    summaryRows.forEach(r => {
      const depositChip = r.deposit
        ? `<span style="background:#28a745;color:white;padding:4px 10px;border-radius:4px;font-weight:600;font-size:12px;">✓ PAGADA</span>`
        : `<span style="background:#dc3545;color:white;padding:4px 10px;border-radius:4px;font-weight:600;font-size:12px;">✗ PENDIENTE</span>`;
      const rentalChip = r.rental
        ? `<span style="background:#28a745;color:white;padding:4px 10px;border-radius:4px;font-weight:600;font-size:12px;">✓ PAGADO</span>`
        : `<span style="background:#dc3545;color:white;padding:4px 10px;border-radius:4px;font-weight:600;font-size:12px;">✗ PENDIENTE</span>`;

      tableRows += `
        <tr style="border-bottom: 1px solid #dee2e6;">
          <td style="padding: 12px; text-align: center;">${depositChip}</td>
          <td style="padding: 12px; text-align: center;">${rentalChip}</td>
          <td style="padding: 12px; font-weight: 600; color: #2c3e50;">${r.name}</td>
          <td style="padding: 12px; color: #495057;">${r.email}</td>
          <td style="padding: 12px; color: #495057;">${r.phone}</td>
          <td style="padding: 12px; text-align: center; color: #667eea; font-weight: 600;">${Utilities.formatDate(new Date(r.day), Session.getScriptTimeZone(), 'dd-MM-yyyy')}</td>
          <td style="padding: 12px; text-align: center; color: #495057;">${r.slot}</td>
          <td style="padding: 12px; text-align: center; color: #6c757d; font-size: 13px;">${Utilities.formatDate(new Date(r.fechaReserva), Session.getScriptTimeZone(), 'dd-MM-yyyy')}</td>
        </tr>`;
    });

    const content = `
      <h2 style="color: #2c3e50; margin-top: 0; margin-bottom: 20px;">📊 Resumen Diario de Pagos Pendientes</h2>
      
      ${getInfoBox(
        '⚠️ Atención',
        `Hay <strong>${summaryRows.length}</strong> reserva(s) con pagos pendientes que requieren seguimiento.`,
        'warning'
      )}
      
      <div style="margin: 25px 0; overflow-x: auto;">
        <table style="width: 100%; border-collapse: collapse; background: white; border-radius: 8px; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
          <thead>
            <tr style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white;">
              <th style="padding: 14px; text-align: center; font-weight: 600; font-size: 13px; letter-spacing: 0.5px;">FIANZA</th>
              <th style="padding: 14px; text-align: center; font-weight: 600; font-size: 13px; letter-spacing: 0.5px;">ALQUILER</th>
              <th style="padding: 14px; text-align: left; font-weight: 600; font-size: 13px; letter-spacing: 0.5px;">NOMBRE</th>
              <th style="padding: 14px; text-align: left; font-weight: 600; font-size: 13px; letter-spacing: 0.5px;">EMAIL</th>
              <th style="padding: 14px; text-align: left; font-weight: 600; font-size: 13px; letter-spacing: 0.5px;">TELÉFONO</th>
              <th style="padding: 14px; text-align: center; font-weight: 600; font-size: 13px; letter-spacing: 0.5px;">EVENTO</th>
              <th style="padding: 14px; text-align: center; font-weight: 600; font-size: 13px; letter-spacing: 0.5px;">HORARIO</th>
              <th style="padding: 14px; text-align: center; font-weight: 600; font-size: 13px; letter-spacing: 0.5px;">RESERVADO</th>
            </tr>
          </thead>
          <tbody>
            ${tableRows}
          </tbody>
        </table>
      </div>
      
      <p style="color: #6c757d; font-size: 14px; text-align: center; margin-top: 30px;">
        Este resumen se genera automáticamente cada día a las 9:00 AM
      </p>
    `;

    sendEmailWithLogo({
      to: CONFIG.CONTACT.EMAIL,
      subject: '📊 Resumen Diario: Pagos Pendientes - Arkady Celebraciones',
      htmlBody: getEmailBaseTemplate(content)
    });
  }
}

/**
 * Envía recordatorio de reseña después del evento.
 * Debe programarse con un Trigger de tipo "Time-driven" diario.
 */
function sendReviewReminders() {
  const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
  const sheet = ss.getSheetByName(CONFIG.SHEET_RES);
  if (!sheet) return;

  const data = sheet.getDataRange().getValues();
  if (data.length < 2) return;

  const idx = createColumnIndexMap(data[0]);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  data.slice(1).forEach((row) => {
    const name = row[idx['Nombre']];
    const email = row[idx['Email']];
    const diaText = row[idx['diaSeleccionado']];
    const sendAllowed = String(row[idx['enviarCorreoReseña']] || '').trim().toUpperCase() !== 'NO';

    if (!sendAllowed) return;

    const eventDate = new Date(diaText);
    eventDate.setHours(0, 0, 0, 0);

    // Calcular fecha de envío = evento + REVIEW_DAYS
    const sendDate = new Date(eventDate);
    sendDate.setDate(sendDate.getDate() + LIMITS.REVIEW_DAYS);

    if (today.getTime() === sendDate.getTime()) {
      const formattedEventDate = Utilities.formatDate(eventDate, Session.getScriptTimeZone(), 'dd-MM-yyyy');
      
      MailApp.sendEmail({
        to: email,
        subject: '¡Cuéntanos tu experiencia en Arkady!',
        htmlBody:
          `<p>Hola <strong>${name}</strong>,</p>` +
          `<p>Esperamos que disfrutases de tu evento el <strong>${formattedEventDate}</strong>.</p>` +
          `<p>Nos ayudaría muchísimo si pudieras dejar una reseña en Google. ` +
          `Haz clic en el siguiente enlace para compartir tu opinión:</p>` +
          `<p><a href="${CONFIG.REVIEW_LINK}" target="_blank">${CONFIG.REVIEW_LINK}</a></p>` +
          `<p>¡Mil gracias por tu tiempo!<br/>` +
          `Saludos cordiales,<br/>` +
          `<strong>Equipo Arkady Celebraciones</strong></p>`
      });
    }
  });
}
