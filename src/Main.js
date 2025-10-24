// === API PRINCIPAL ===
// Este archivo contiene las funciones principales que expone el Web App

/**
 * Maneja peticiones GET para obtener reservas y promociones.
 */
function doGet(e) {
  try {
    const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
    const sheetRes = getSheetOrError(ss, CONFIG.SHEET_RES);
    const sheetProm = getSheetOrError(ss, CONFIG.SHEET_PROM);

    // Obtener datos de reservas
    const resData = sheetRes.getDataRange().getValues();
    const reservations = sheetDataToObjects(resData);

    // Obtener datos de promociones
    const promData = sheetProm.getDataRange().getValues();
    const promotions = sheetDataToObjects(promData);

    const result = {
      raw: reservations,
      promotions: promotions
    };

    return createJsonResponse(result);

  } catch (error) {
    return createJsonResponse({ error: error.toString() });
  }
}

/**
 * Maneja peticiones POST para crear nuevas reservas.
 */
function doPost(e) {
  try {
    // Validar request
    if (!e.postData || !e.postData.contents) {
      return sendResponse({ error: 'No se recibió cuerpo en la solicitud' }, 400);
    }

    // Parsear parámetros
    const params = parseFormParams(e.postData.contents);
    
    // Obtener hoja
    const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
    const sheet = getSheetOrError(ss, CONFIG.SHEET_RES);

    // Parsear horas extra
    const extraHours = parseExtraHours(params);

    // Validar conflictos
    validateReservationConflict(sheet, params.diaSeleccionado, params.tramoHorario);

    // Calcular precio
    const fecha = new Date(params.diaSeleccionado);
    const year = params.diaSeleccionado.split('-')[0];
    const holidays = generateHolidays(year).concat(generateHolidays(String(Number(year) + 1)));
    
    const { precio: precioBase, codigoPromocional } = calculateTotalPrice(params, fecha, holidays);
    const precioTotal = precioBase + extraHours.importeHorasExtra;

    // Guardar fila en la hoja
    sheet.appendRow([
      params.nombre,
      params.email,
      params.dni,
      params.telefono,
      params.diaSeleccionado,
      params.tramoHorario,
      params.aceptaNormas === 'true' ? "Sí" : "No",
      params.palomitero === 'true' ? "Sí" : "No",
      params.algodonAzucar === 'true' ? "Sí" : "No",
      params.fechaReserva,
      precioTotal,
      codigoPromocional,
      extraHours.extraHoraAntes ? "Sí" : "No",
      extraHours.extraHoraDespues ? "Sí" : "No"
    ]);

    // Enviar emails de confirmación
    enviarCorreoConfirmacion(params, precioTotal, extraHours);
    enviarCorreoAviso(params, precioTotal, extraHours);

    return sendResponse({ result: "success" }, 200);

  } catch (error) {
    Logger.log("Error en doPost: " + error);
    return sendResponse({ error: error.toString() }, 500);
  }
}
