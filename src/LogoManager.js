// === GESTOR DE LOGO PARA EMAILS ===
// Maneja el logo como inline attachment desde Google Drive

/**
 * Obtiene el logo como blob desde Google Drive para usar en emails.
 * El logo debe estar en una carpeta específica de Drive.
 * @returns {Blob|null} El blob de la imagen o null si no existe
 */
function getLogoBlob() {
  try {
    // Si hay un LOGO_FILE_ID configurado, úsalo
    if (CONFIG.LOGO_FILE_ID) {
      const file = DriveApp.getFileById(CONFIG.LOGO_FILE_ID);
      return file.getBlob().setName('logo');
    }
    
    // Si no hay ID configurado, buscar en la carpeta raíz del script
    const files = DriveApp.getFilesByName('arkady-logo.png');
    if (files.hasNext()) {
      const file = files.next();
      return file.getBlob().setName('logo');
    }
    
    return null;
  } catch (error) {
    Logger.log('Error al obtener logo: ' + error);
    return null;
  }
}

/**
 * Genera el HTML del header con logo inline.
 * @param {string} logoContentId - El Content ID para referenciar la imagen inline
 * @returns {string} HTML del header
 */
function getLogoHeaderHTML(logoContentId) {
  // OPCIONES DE LOGO (elige una):
  // 'svg'   - SVG incrustado (SIN iconos de Gmail, sin Drive)
  // 'image' - Imagen desde Drive (con iconos de Gmail) ⭐ ACTIVO
  // 'text'  - Solo texto estilizado (sin iconos)
  const LOGO_TYPE = 'image';
  
  if (LOGO_TYPE === 'svg') {
    // Versión con SVG incrustado (SIN iconos de Gmail, SIN Drive necesario)
    return getSVGLogoHeaderHTML();
    
  } else if (LOGO_TYPE === 'text' || !logoContentId) {
    // Versión con texto estilizado (sin iconos de Gmail)
    return `
      <div style="text-align: center;">
        <h1 style="color: #ffffff; margin: 0; font-size: 32px; font-weight: 700; letter-spacing: 1px; text-shadow: 0 2px 4px rgba(0,0,0,0.2);">
          🎉 Arkady Celebraciones
        </h1>
        <p style="color: rgba(255,255,255,0.9); margin: 5px 0 0 0; font-size: 14px; letter-spacing: 2px;">
          TU ESPACIO PARA CELEBRAR
        </p>
      </div>
    `;
    
  } else {
    // Versión con imagen desde Drive (puede mostrar iconos en Gmail)
    // Usar tabla para mejor compatibilidad con clientes de email
    return `
      <table role="presentation" style="margin: 0 auto; border-collapse: collapse;">
        <tr>
          <td style="padding-right: 15px; vertical-align: middle;">
            <img src="cid:${logoContentId}" alt="Arkady Celebraciones" style="max-width: 80px; height: auto; display: block;" width="80" />
          </td>
          <td style="vertical-align: middle;">
            <h1 style="color: #ffffff; margin: 0; font-size: 28px; font-weight: 700; letter-spacing: 1px; text-shadow: 0 2px 4px rgba(0,0,0,0.2); white-space: nowrap;">
              Arkady Celebraciones
            </h1>
          </td>
        </tr>
      </table>
    `;
  }
}

/**
 * Envía un email con logo inline attachment.
 * @param {Object} options - Opciones del email
 * @param {string} options.to - Destinatario
 * @param {string} options.subject - Asunto
 * @param {string} options.htmlBody - Cuerpo HTML
 */
function sendEmailWithLogo(options) {
  const logoBlob = getLogoBlob();
  const logoContentId = 'arkady-logo';
  
  // Generar el header con o sin logo
  const headerHTML = getLogoHeaderHTML(logoBlob ? logoContentId : null);
  
  // Reemplazar el placeholder del logo en el HTML
  const finalHtmlBody = options.htmlBody.replace('{{LOGO_HEADER}}', headerHTML);
  
  const emailOptions = {
    to: options.to,
    subject: options.subject,
    htmlBody: finalHtmlBody
  };
  
  // Si hay logo, añadirlo como inline attachment
  if (logoBlob) {
    emailOptions.inlineImages = {
      [logoContentId]: logoBlob
    };
  }
  
  MailApp.sendEmail(emailOptions);
}
