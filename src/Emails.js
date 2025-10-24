// === ENVÍO DE EMAILS ===
// Las plantillas HTML están en EmailTemplates.js

/**
 * Envía un correo de confirmación al cliente.
 */
function enviarCorreoConfirmacion(reserva, precio, extras) {
  extras = extras || {};
  const formatDate = formatDateDDMMYYYY(reserva.diaSeleccionado);
  
  const content = `
    <h2 style="color: #2c3e50; margin-top: 0; margin-bottom: 20px;">¡Hola ${reserva.nombre}! 👋</h2>
    
    <p style="color: #495057; font-size: 16px; line-height: 1.6; margin-bottom: 20px;">
      Tu reserva se ha realizado <strong style="color: #28a745;">correctamente</strong>. ¡Estamos deseando verte!
    </p>
    
    ${getReservationDetailsTable(reserva, precio, extras)}
    
    ${getInfoBox(
      '⚠️ Importante: Fianza requerida',
      `Para confirmar tu reserva, debes abonar una fianza de <strong>${PRICING.DEPOSIT} €</strong> dentro de las siguientes <strong>${LIMITS.DEPOSIT_DEADLINE_HOURS} horas</strong>. Este importe será reembolsado tras comprobar que se han cumplido todas las normas al día siguiente del evento.`,
      'warning'
    )}
    
    ${getInfoBox(
      '💰 Pago del alquiler',
      `El pago del alquiler de la sala se podrá hacer hasta <strong>${LIMITS.PAYMENT_DEADLINE_DAYS} días antes del evento</strong>.`,
      'info'
    )}
    
    ${getPaymentMethodsHTML()}
    
    ${getRulesHTML()}
    
    <p style="color: #495057; font-size: 15px; line-height: 1.6; margin-top: 30px; text-align: center;">
      Gracias por confiar en nosotros 💜<br/>
      <strong>Equipo Arkady Celebraciones</strong>
    </p>
  `;
  
  sendEmailWithLogo({
    to: reserva.email,
    subject: "✨ Confirmación de Reserva - Arkady Celebraciones",
    htmlBody: getEmailBaseTemplate(content)
  });
}

/**
 * Envía un correo notificando la nueva reserva al administrador.
 */
function enviarCorreoAviso(reserva, precio, extras) {
  extras = extras || {};
  const formatDate = formatDateDDMMYYYY(reserva.diaSeleccionado);
  
  const extrasList = [];
  if (reserva.palomitero === 'true') extrasList.push('Palomitero');
  if (reserva.algodonAzucar === 'true') extrasList.push('Algodón de azúcar');
  if (extras.extraHoraAntes) extrasList.push('+1h antes');
  if (extras.extraHoraDespues) extrasList.push('+1h después');
  
  const content = `
    <h2 style="color: #2c3e50; margin-top: 0; margin-bottom: 20px;">🎉 Nueva Reserva Recibida</h2>
    
    <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
      <h3 style="color: #495057; margin-top: 0; margin-bottom: 15px; font-size: 16px;">👤 Datos del Cliente</h3>
      <table style="width: 100%; color: #495057; line-height: 1.8;">
        <tr>
          <td style="padding: 5px 0;"><strong>Nombre:</strong></td>
          <td style="padding: 5px 0;">${reserva.nombre}</td>
        </tr>
        <tr>
          <td style="padding: 5px 0;"><strong>Email:</strong></td>
          <td style="padding: 5px 0;"><a href="mailto:${reserva.email}" style="color: #667eea;">${reserva.email}</a></td>
        </tr>
        <tr>
          <td style="padding: 5px 0;"><strong>Teléfono:</strong></td>
          <td style="padding: 5px 0;"><a href="tel:${reserva.telefono}" style="color: #667eea;">${reserva.telefono}</a></td>
        </tr>
        <tr>
          <td style="padding: 5px 0;"><strong>DNI:</strong></td>
          <td style="padding: 5px 0;">${reserva.dni}</td>
        </tr>
      </table>
    </div>
    
    ${getReservationDetailsTable(reserva, precio, extras)}
    
    ${extrasList.length > 0 ? `
      <div style="background-color: #e7f3ff; padding: 15px; border-radius: 4px; margin: 15px 0;">
        <p style="margin: 0; color: #004085;"><strong>🎁 Extras solicitados:</strong> ${extrasList.join(', ')}</p>
      </div>
    ` : ''}
    
    <div style="background-color: ${reserva.aceptaNormas === 'true' ? '#d4edda' : '#f8d7da'}; padding: 15px; border-radius: 4px; margin: 15px 0;">
      <p style="margin: 0; color: ${reserva.aceptaNormas === 'true' ? '#155724' : '#721c24'};">
        <strong>📋 Acepta normas:</strong> ${reserva.aceptaNormas === 'true' ? '✅ Sí' : '❌ No'}
      </p>
    </div>
    
    <p style="color: #6c757d; font-size: 14px; margin-top: 20px; text-align: center;">
      Fecha de solicitud: ${new Date().toLocaleString('es-ES')}
    </p>
  `;
  
  sendEmailWithLogo({
    to: CONFIG.CONTACT.EMAIL,
    subject: "🎉 Nueva Reserva - " + formatDate,
    htmlBody: getEmailBaseTemplate(content)
  });
}

/**
 * Envía email de recordatorio de fianza.
 */
function sendDepositReminder(email, name, formattedReserva) {
  
  const content = `
    <h2 style="color: #2c3e50; margin-top: 0; margin-bottom: 20px;">Hola ${name} 👋</h2>
    
    ${getInfoBox(
      '⏰ Recordatorio: Fianza pendiente',
      `Han transcurrido más de <strong>${LIMITS.DEPOSIT_DEADLINE_HOURS} horas</strong> desde que solicitaste tu reserva para <strong>${formattedReserva}</strong> y todavía no hemos recibido el pago de la fianza de <strong>${PRICING.DEPOSIT} €</strong>.`,
      'warning'
    )}
    
    <p style="color: #495057; font-size: 15px; line-height: 1.6; margin: 20px 0;">
      Por favor, realiza <strong style="color: #dc3545;">de inmediato</strong> el pago o nos veremos en la obligación de liberar la fecha para otros clientes.
    </p>
    
    ${getPaymentMethodsHTML()}
    
    ${getInfoBox(
      '✅ ¿Ya has pagado?',
      `Si ya has realizado el pago, envíanos el justificante respondiendo a este correo o contáctanos por teléfono o WhatsApp al <strong>${CONFIG.CONTACT.PHONE}</strong>.`,
      'info'
    )}
    
    <p style="color: #495057; font-size: 15px; line-height: 1.6; margin-top: 30px; text-align: center;">
      Gracias por tu atención 🙏<br/>
      <strong>Equipo Arkady Celebraciones</strong>
    </p>
  `;
  
  sendEmailWithLogo({
    to: email,
    subject: '⏰ Recordatorio: Pago de fianza pendiente',
    htmlBody: getEmailBaseTemplate(content)
  });
}

/**
 * Envía email de recordatorio de alquiler.
 */
function sendRentalReminder(email, name, formattedEvento, amount, formattedDueDate) {
  
  const content = `
    <h2 style="color: #2c3e50; margin-top: 0; margin-bottom: 20px;">Hola ${name} 👋</h2>
    
    <p style="color: #495057; font-size: 16px; line-height: 1.6; margin-bottom: 20px;">
      Tu reserva para el <strong style="color: #667eea;">${formattedEvento}</strong> está confirmada.
    </p>
    
    ${getInfoBox(
      '💰 Pago pendiente',
      `Tienes un importe pendiente de <strong>${amount} €</strong>. Por favor, realiza el pago antes del <strong>${formattedDueDate}</strong> para conservar tu reserva.`,
      'warning'
    )}
    
    ${getPaymentMethodsHTML()}
    
    ${getInfoBox(
      '✅ ¿Ya has pagado?',
      `Si ya has realizado el pago, envíanos el justificante respondiendo a este correo o contáctanos por teléfono o WhatsApp al <strong>${CONFIG.CONTACT.PHONE}</strong>.`,
      'info'
    )}
    
    <p style="color: #495057; font-size: 15px; line-height: 1.6; margin-top: 30px; text-align: center;">
      Gracias por tu confianza 💜<br/>
      <strong>Equipo Arkady Celebraciones</strong>
    </p>
  `;
  
  sendEmailWithLogo({
    to: email,
    subject: '💰 Recordatorio: Pago del alquiler pendiente',
    htmlBody: getEmailBaseTemplate(content)
  });
}
