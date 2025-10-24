// === PLANTILLAS HTML PARA EMAILS ===
// Plantillas modernas y corporativas con diseño responsive

/**
 * Genera el template base HTML con estilos corporativos.
 */
function getEmailBaseTemplate(content) {
  // El logo se insertará dinámicamente mediante el placeholder {{LOGO_HEADER}}
  return `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Arkady Celebraciones</title>
</head>
<body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f4f4f4;">
  <table role="presentation" style="width: 100%; border-collapse: collapse;">
    <tr>
      <td style="padding: 20px 0;">
        <table role="presentation" style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
          
          <!-- Header -->
          <tr>
            <td style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px 20px; text-align: center;">
              {{LOGO_HEADER}}
            </td>
          </tr>
          
          <!-- Content -->
          <tr>
            <td style="padding: 40px 30px;">
              ${content}
            </td>
          </tr>
          
          <!-- Footer -->
          <tr>
            <td style="background-color: #f8f9fa; padding: 20px 30px; text-align: center; border-top: 1px solid #e9ecef;">
              <p style="margin: 0 0 10px 0; color: #6c757d; font-size: 14px;">
                <strong>Arkady Celebraciones</strong>
              </p>
              <p style="margin: 0 0 5px 0; color: #6c757d; font-size: 13px;">
                📞 ${CONFIG.CONTACT.PHONE} | 📧 ${CONFIG.CONTACT.EMAIL}
              </p>
              <p style="margin: 10px 0 0 0; color: #adb5bd; font-size: 12px;">
                © ${new Date().getFullYear()} Arkady Celebraciones. Todos los derechos reservados.
              </p>
            </td>
          </tr>
          
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `;
}

/**
 * Genera HTML de métodos de pago con diseño mejorado.
 */
function getPaymentMethodsHTML() {
  return `
    <div style="background-color: #f8f9fa; border-left: 4px solid #667eea; padding: 20px; margin: 20px 0; border-radius: 4px;">
      <h3 style="color: #2c3e50; margin-top: 0; margin-bottom: 15px; font-size: 18px;">
        💳 Métodos de pago
      </h3>
      <div style="color: #495057; line-height: 1.8;">
        <p style="margin: 10px 0;">
          <strong style="color: #667eea;">📱 Bizum:</strong> ${CONFIG.CONTACT.BIZUM}
        </p>
        <p style="margin: 10px 0;">
          <strong style="color: #667eea;">💳 Tarjeta:</strong> 
          <a href="${CONFIG.CONTACT.PAYMENT_LINK}" style="color: #667eea; text-decoration: none;">Pagar con tarjeta</a>
        </p>
        <p style="margin: 10px 0;">
          <strong style="color: #667eea;">🏦 Transferencia bancaria:</strong>
        </p>
        <div style="margin-left: 20px; background-color: #ffffff; padding: 10px; border-radius: 4px;">
          <p style="margin: 5px 0; font-family: 'Courier New', monospace; font-size: 13px;">
            <strong>IBAN:</strong> ${CONFIG.CONTACT.IBAN}
          </p>
          <p style="margin: 5px 0; font-size: 13px;">
            <strong>Concepto:</strong> Nombre completo y fecha/hora de la reserva
          </p>
        </div>
      </div>
    </div>
  `;
}

/**
 * Genera HTML de resumen de normas.
 */
function getRulesHTML() {
  return `
    <div style="background-color: #fff3cd; border-left: 4px solid #ffc107; padding: 20px; margin: 20px 0; border-radius: 4px;">
      <h3 style="color: #856404; margin-top: 0; margin-bottom: 15px; font-size: 18px;">
        📋 Resumen Importante de Normas
      </h3>
      <ul style="color: #856404; line-height: 1.8; margin: 0; padding-left: 20px;">
        <li><strong>Aforo máximo:</strong> 60 personas</li>
        <li><strong>Adulto responsable:</strong> Mayor de 25 años presente en todo momento</li>
        <li><strong>Parque infantil:</strong> Menores de 12 años con supervisión. Uso de calcetines obligatorio</li>
        <li><strong>Prohibiciones:</strong> No fumar, no música amplificada, no alcohol para menores</li>
        <li><strong>Al finalizar:</strong> Sala limpia y ordenada, climatización apagada, basura retirada</li>
      </ul>
      <p style="margin: 15px 0 0 0; color: #856404;">
        📄 <a href="https://arkadycelebraciones.es/normas-uso" style="color: #856404; font-weight: bold;">Ver normas completas</a>
      </p>
    </div>
  `;
}

/**
 * Genera HTML de información destacada.
 */
function getInfoBox(title, content, type = 'info') {
  const colors = {
    info: { bg: '#d1ecf1', border: '#17a2b8', text: '#0c5460' },
    warning: { bg: '#fff3cd', border: '#ffc107', text: '#856404' },
    success: { bg: '#d4edda', border: '#28a745', text: '#155724' },
    danger: { bg: '#f8d7da', border: '#dc3545', text: '#721c24' }
  };
  
  const color = colors[type] || colors.info;
  
  return `
    <div style="background-color: ${color.bg}; border-left: 4px solid ${color.border}; padding: 15px 20px; margin: 20px 0; border-radius: 4px;">
      <p style="margin: 0; color: ${color.text}; font-weight: bold; font-size: 16px;">
        ${title}
      </p>
      <p style="margin: 10px 0 0 0; color: ${color.text}; line-height: 1.6;">
        ${content}
      </p>
    </div>
  `;
}

/**
 * Genera HTML de tabla de detalles de reserva.
 */
function getReservationDetailsTable(reserva, precio, extras) {
  extras = extras || {};
  const formatDate = formatDateDDMMYYYY(reserva.diaSeleccionado);
  
  let rows = `
    <tr>
      <td style="padding: 12px; border-bottom: 1px solid #e9ecef; color: #6c757d;">📅 Fecha</td>
      <td style="padding: 12px; border-bottom: 1px solid #e9ecef; color: #2c3e50; font-weight: bold;">${formatDate}</td>
    </tr>
    <tr>
      <td style="padding: 12px; border-bottom: 1px solid #e9ecef; color: #6c757d;">🕐 Horario</td>
      <td style="padding: 12px; border-bottom: 1px solid #e9ecef; color: #2c3e50; font-weight: bold;">${reserva.tramoHorario}</td>
    </tr>
  `;
  
  if (extras.horasExtra > 0) {
    rows += `
      <tr>
        <td style="padding: 12px; border-bottom: 1px solid #e9ecef; color: #6c757d;">⏰ Horas extra</td>
        <td style="padding: 12px; border-bottom: 1px solid #e9ecef; color: #2c3e50;">
          ${extras.horasExtra} hora(s) - ${extras.importeHorasExtra} €
          <br/><span style="font-size: 13px; color: #6c757d;">
            Antes: ${extras.extraHoraAntes ? 'Sí' : 'No'} | Después: ${extras.extraHoraDespues ? 'Sí' : 'No'}
          </span>
        </td>
      </tr>
    `;
  }
  
  if (reserva.palomitero === 'true' || reserva.algodonAzucar === 'true') {
    const extras = [];
    if (reserva.palomitero === 'true') extras.push('Palomitero');
    if (reserva.algodonAzucar === 'true') extras.push('Algodón de azúcar');
    
    rows += `
      <tr>
        <td style="padding: 12px; border-bottom: 1px solid #e9ecef; color: #6c757d;">🍿 Extras</td>
        <td style="padding: 12px; border-bottom: 1px solid #e9ecef; color: #2c3e50;">${extras.join(', ')}</td>
      </tr>
    `;
  }
  
  rows += `
    <tr>
      <td style="padding: 12px; color: #6c757d; font-weight: bold;">💰 Precio Total</td>
      <td style="padding: 12px; color: #667eea; font-weight: bold; font-size: 20px;">${precio} €</td>
    </tr>
  `;
  
  return `
    <table style="width: 100%; border-collapse: collapse; margin: 20px 0; background-color: #ffffff; border: 1px solid #e9ecef; border-radius: 4px; overflow: hidden;">
      ${rows}
    </table>
  `;
}
