// === TEMPLATES Y ENVÍO DE EMAILS ===

/**
 * Genera HTML de métodos de pago.
 */
function getPaymentMethodsHTML() {
  return `
    <h3>Métodos de pago</h3>
    <ul>
      <li><strong>Bizum:</strong> al ${CONTACT.BIZUM}</li>
      <li><strong>Tarjeta de crédito o débito:</strong> ${CONTACT.PAYMENT_LINK}</li>
      <li><strong>Transferencia bancaria:</strong>
        <ul>
          <li><strong>IBAN:</strong> ${CONTACT.IBAN}</li>
          <li><strong>Concepto:</strong> Nombre completo y fecha/hora de la reserva</li>
        </ul>
      </li>
    </ul>
  `;
}

/**
 * Envía un correo de confirmación al cliente.
 */
function enviarCorreoConfirmacion(reserva, precio, extras) {
  extras = extras || {};
  const horasExtra = extras.horasExtra || 0;
  const importeHorasExtra = extras.importeHorasExtra || 0;
  const extraAntesTxt = extras.extraHoraAntes ? "Sí" : "No";
  const extraDespuesTxt = extras.extraHoraDespues ? "Sí" : "No";
  const formatDate = formatDateDDMMYYYY(reserva.diaSeleccionado);

  let body = `<html><body>
    <p>Hola <strong>${reserva.nombre}</strong>,</p>
    <p>Tu reserva para el <strong>${formatDate}</strong> en el tramo horario <strong>${reserva.tramoHorario}</strong> se ha realizado correctamente.</p>
    <p>Para confirmar la reserva, es necesario abonar una fianza de <strong>${PRICING.DEPOSIT} euros</strong> dentro de las siguientes <strong>${LIMITS.DEPOSIT_DEADLINE_HOURS} horas</strong>. 
      Este importe será reembolsado tras comprobar que se han cumplido todas las normas al día siguiente del evento.</p>
    <p>El precio de la reserva es de: <strong>${precio} €</strong>.</p>`;

  if (horasExtra > 0) {
    body += `<p><em>Incluye horas extra:</em> <strong>${horasExtra}</strong> (${importeHorasExtra} €). 
            Antes: <strong>${extraAntesTxt}</strong>, Después: <strong>${extraDespuesTxt}</strong>.</p>`;
  }

  body += `<p><strong>El pago del alquiler de la sala se podrá hacer hasta ${LIMITS.PAYMENT_DEADLINE_DAYS} días antes del evento.</strong></p>
    ${getPaymentMethodsHTML()}
    <h3>Resumen Importante de Normas</h3>
    <ul>
      <li><strong>Aforo máximo:</strong> 60 personas.</li>
      <li><strong>Adulto responsable:</strong> Debe haber un adulto mayor de 25 años presente en todo momento.</li>
      <li><strong>Uso del parque infantil:</strong> Niños menores de 12 años con supervisión obligatoria. Uso de calcetines obligatorio.</li>
      <li><strong>Prohibiciones generales:</strong> No fumar, no música amplificada, no alcohol para menores.</li>
      <li><strong>Finalización del evento:</strong> Sala limpia y ordenada, climatización apagada, basura retirada, puertas cerradas correctamente.</li>
    </ul>
    <p>Consulta las normas completas en <a href="https://arkadycelebraciones.es/normas-uso">nuestra web</a> o contáctanos para cualquier aclaración.</p>
    <p>Gracias por confiar en nosotros.<br/>Saludos cordiales,<br/><strong>Equipo Arkady Celebraciones</strong></p>
  </body></html>`;

  MailApp.sendEmail({
    to: reserva.email,
    subject: "Confirmación de Reserva en Arkady",
    htmlBody: body
  });
}

/**
 * Envía un correo notificando la nueva reserva al administrador.
 */
function enviarCorreoAviso(reserva, precio, extras) {
  extras = extras || {};
  const horasExtra = extras.horasExtra || 0;
  const importeHorasExtra = extras.importeHorasExtra || 0;
  const extraAntesTxt = extras.extraHoraAntes ? "Sí" : "No";
  const extraDespuesTxt = extras.extraHoraDespues ? "Sí" : "No";

  let body = `<html><body>
    <h2>Nueva Reserva Recibida</h2>
    <p>Se ha recibido una reserva con los siguientes datos:</p>
    <ul>
      <li><strong>Nombre:</strong> ${reserva.nombre}</li>
      <li><strong>Email:</strong> ${reserva.email}</li>
      <li><strong>DNI:</strong> ${reserva.dni}</li>
      <li><strong>Teléfono:</strong> ${reserva.telefono}</li>
      <li><strong>Día:</strong> ${reserva.diaSeleccionado}</li>
      <li><strong>Tramo Horario:</strong> ${reserva.tramoHorario}</li>
      <li><strong>Acepta Normas:</strong> ${reserva.aceptaNormas === 'true' ? "Sí" : "No"}</li>
      <li><strong>Palomitero:</strong> ${reserva.palomitero === 'true' ? "Sí" : "No"}</li>
      <li><strong>Algodón de azúcar:</strong> ${reserva.algodonAzucar === 'true' ? "Sí" : "No"}</li>`;

  if (horasExtra > 0) {
    body += `
      <li><strong>+1h antes:</strong> ${extraAntesTxt}</li>
      <li><strong>+1h después:</strong> ${extraDespuesTxt}</li>
      <li><strong>Horas extra:</strong> ${horasExtra} (${importeHorasExtra} €)</li>`;
  }

  body += `
      <li><strong>Precio Total:</strong> ${precio} €</li>
    </ul>
  </body></html>`;

  MailApp.sendEmail({
    to: CONTACT.EMAIL,
    subject: "Nueva Reserva Recibida",
    htmlBody: body
  });
}

/**
 * Envía email de recordatorio de fianza.
 */
function sendDepositReminder(email, name, formattedReserva) {
  MailApp.sendEmail({
    to: email,
    subject: 'Recordatorio: Pago de fianza pendiente',
    htmlBody:
      `<p>Hola <strong>${name}</strong>,</p>` +
      `<p>Han transcurrido más de ${LIMITS.DEPOSIT_DEADLINE_HOURS} horas desde que solicitaste tu reserva ` +
      `(${formattedReserva}) y todavía no hemos recibido el pago de la <strong>fianza de ${PRICING.DEPOSIT} €</strong> necesario para confirmarla.</p>` +
      `<p>Por favor, realiza <strong>de inmediato</strong> el pago o nos veremos en la obligación ` +
      `de liberar la fecha para otros clientes.</p>` +
      `<p>Si ya has realizado el pago, envíanos el justificante respondiendo a este correo o ` +
      `contacta por teléfono o WhatsApp al <strong>${CONTACT.PHONE}</strong> para que podamos comprobarlo.</p>` +
      `<p>Gracias por tu atención.<br>` +
      `Saludos cordiales,<br>` +
      `<strong>Equipo Arkady Celebraciones</strong></p>`
  });
}

/**
 * Envía email de recordatorio de alquiler.
 */
function sendRentalReminder(email, name, formattedEvento, amount, formattedDueDate) {
  MailApp.sendEmail({
    to: email,
    subject: 'Recordatorio: Pago del alquiler pendiente',
    htmlBody:
      `<p>Hola <strong>${name}</strong>,</p>` +
      `<p>Tu reserva para el <strong>${formattedEvento}</strong> tiene un importe pendiente de ` +
      `<strong>${amount} €</strong>. Por favor, realiza el pago antes del ` +
      `<strong>${formattedDueDate}</strong> para conservar tu reserva.</p>` +
      `<p>Si ya has realizado el pago, envíanos el justificante respondiendo a este correo ` +
      `o contáctanos por teléfono o WhatsApp al <strong>${CONTACT.PHONE}</strong> para que podamos comprobarlo.</p>` +
      `<p>Gracias por tu confianza.<br/>Saludos cordiales,<br/>` +
      `<strong>Equipo Arkady Celebraciones</strong></p>`
  });
}
