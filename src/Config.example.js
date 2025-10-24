// === CONFIGURACIÓN SENSIBLE - EJEMPLO ===
// 1. Copia este archivo y renómbralo a: Config.js
// 2. Reemplaza los valores de ejemplo con tus datos reales
// 3. Config.js está en .gitignore y NO se subirá a GitHub

const CONFIG = {
  SPREADSHEET_ID: 'TU_SPREADSHEET_ID_AQUI',
  SHEET_RES: 'ArkadyReservas',
  SHEET_PROM: 'PROMOCIONES',
  REVIEW_LINK: 'https://g.page/r/TU_REVIEW_LINK',
  
  // ID del archivo de logo en Google Drive (opcional)
  // 1. Sube arkady-logo.png a tu Google Drive
  // 2. Haz clic derecho > "Compartir" > "Obtener enlace" > "Cualquier persona con el enlace"
  // 3. Copia el ID del archivo (la parte entre /d/ y /view en la URL)
  // 4. Pégalo aquí: LOGO_FILE_ID: '1ABC123XYZ456'
  // Si lo dejas vacío, buscará automáticamente un archivo llamado 'arkady-logo.png' en tu Drive
  LOGO_FILE_ID: '',
  
  CONTACT: {
    EMAIL: 'tu-email@ejemplo.com',
    PHONE: '600 00 00 00',
    BIZUM: '600 00 00 00',
    PAYMENT_LINK: 'https://tu-link-de-pago.com',
    IBAN: 'ES00 0000 0000 0000 0000 0000'
  }
};
