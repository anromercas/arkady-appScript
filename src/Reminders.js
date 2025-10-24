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
    let html = `
      <h2>Resumen diario de pagos pendientes</h2>
      <table border="1" cellpadding="6" cellspacing="0" style="border-collapse:collapse;">
        <tr style="background:#f0f0f0;">
          <th>Fianza</th>
          <th>Reserva</th>
          <th>Nombre</th>
          <th>Email</th>
          <th>Teléfono</th>
          <th>Día seleccionado</th>
          <th>Tramo horario</th>
          <th>Fecha Reserva</th> 
        </tr>`;

    summaryRows.forEach(r => {
      const depositChip = r.deposit
        ? `<span style="background:green;color:white;padding:2px 8px;border-radius:4px;">SI</span>`
        : `<span style="background:red;color:white;padding:2px 8px;border-radius:4px;">NO</span>`;
      const rentalChip = r.rental
        ? `<span style="background:green;color:white;padding:2px 8px;border-radius:4px;">SI</span>`
        : `<span style="background:red;color:white;padding:2px 8px;border-radius:4px;">NO</span>`;

      html += `
        <tr>
          <td align="center">${depositChip}</td>
          <td align="center">${rentalChip}</td>
          <td>${r.name}</td>
          <td>${r.email}</td>
          <td>${r.phone}</td>
          <td>${Utilities.formatDate(new Date(r.day), Session.getScriptTimeZone(), 'dd-MM-yyyy')}</td>
          <td>${r.slot}</td>
          <td>${Utilities.formatDate(new Date(r.fechaReserva), Session.getScriptTimeZone(), 'dd-MM-yyyy')}</td>
        </tr>`;
    });

    html += `</table>`;

    MailApp.sendEmail({
      to: CONTACT.EMAIL,
      subject: 'Resumen diario: pagos pendientes de fianza y alquiler',
      htmlBody: html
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
