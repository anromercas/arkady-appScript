// === FUNCIONES AUXILIARES GENERALES ===

/**
 * Convierte datos de hoja en array de objetos.
 */
function sheetDataToObjects(data) {
  if (data.length < 2) return [];
  
  const headers = data[0];
  return data.slice(1).map(function(row) {
    const obj = {};
    headers.forEach(function(h, i) {
      obj[h] = row[i];
    });
    return obj;
  });
}

/**
 * Obtiene una hoja y valida su existencia.
 */
function getSheetOrError(ss, sheetName) {
  const sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    throw new Error(`No se encontró la hoja "${sheetName}"`);
  }
  return sheet;
}

/**
 * Crea una respuesta JSON.
 * Nota: Apps Script maneja CORS automáticamente cuando el Web App 
 * está desplegado con acceso "Anyone" o "Anyone with the link"
 */
function createJsonResponse(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Crea un mapa de índices de columnas (0-based).
 */
function createColumnIndexMap(headers) {
  const idx = {};
  headers.forEach((h, i) => {
    idx[h] = i;
  });
  return idx;
}

/**
 * Formatea fecha de YYYY-MM-DD a DD-MM-YYYY.
 */
function formatDateDDMMYYYY(dateStr) {
  const parts = dateStr.split('-');
  return `${parts[2]}-${parts[1]}-${parts[0]}`;
}

/**
 * Formatea fecha para usar como key en comparaciones.
 */
function formatDateKeyGS(date) {
  return Utilities.formatDate(date, Session.getScriptTimeZone(), "yyyy-MM-dd");
}

/**
 * Envía respuesta HTTP con código de estado.
 * Nota: Apps Script maneja CORS automáticamente cuando el Web App 
 * está desplegado con acceso "Anyone" o "Anyone with the link"
 */
function sendResponse(data, statusCode) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
