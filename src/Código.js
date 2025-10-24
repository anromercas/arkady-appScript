// === CONFIG GLOBAL ===
const SPREADSHEET_ID = '1DVakMwUHSF5TKCK4V1S3nWpYb-e39Ceb3G9n-IxHeag'; // <— usa el MISMO en todo
const SHEET_RES = 'ArkadyReservas';
const SHEET_PROM = 'PROMOCIONES';
const REVIEW_LINK    = 'https://g.page/r/CTWBAWP3kmmSEBM/review'; 


function doGet(e) {
  try {
    var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    var sheetRes = ss.getSheetByName(SHEET_RES);
    var sheetProm = ss.getSheetByName(SHEET_PROM);

    if (!sheetRes) {
      return ContentService.createTextOutput(JSON.stringify({ error: 'No se encontró la hoja "ArkadyReservas"' }))
        .setMimeType(ContentService.MimeType.JSON);
    }
    if (!sheetProm) {
      return ContentService.createTextOutput(JSON.stringify({ error: 'No se encontró la hoja "PROMOCIONES"' }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    // 1) Datos de reservas
    var resData = sheetRes.getDataRange().getValues();
    if (resData.length < 2) {
      var emptyResult = { raw: [], promotions: [] };
      return ContentService.createTextOutput(JSON.stringify(emptyResult))
        .setMimeType(ContentService.MimeType.JSON);
    }
    var resHeaders = resData[0];
    var reservations = resData.slice(1).map(function(row) {
      var obj = {};
      resHeaders.forEach(function(h, i) {
        obj[h] = row[i];
      });
      return obj;
    });

    // 2) Datos de promociones
    var promData = sheetProm.getDataRange().getValues();
    if (promData.length < 2) {
      var emptyResult2 = { raw: reservations, promotions: [] };
      return ContentService.createTextOutput(JSON.stringify(emptyResult2))
        .setMimeType(ContentService.MimeType.JSON);
    }
    var promHeaders = promData[0];
    var promotions = promData.slice(1).map(function(row) {
      var obj = {};
      promHeaders.forEach(function(h, i) {
        obj[h] = row[i];
      });
      return obj;
    });

    // 3) Agrupación por día
    var days = {};
    reservations.forEach(function(r) {
      var day = r.diaSeleccionado;
      if (day) {
        days[day] = (days[day] || 0) + 1;
      }
    });

    var result = {
      raw: reservations,
      promotions: promotions,
    };

    return ContentService.createTextOutput(JSON.stringify(result))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({ error: error.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}



function doPost(e) {
  try {
    if (!e.postData || !e.postData.contents) {
      return sendResponse({ error: 'No se recibió cuerpo en la solicitud' }, 400);
    }

    // Parseo robusto application/x-www-form-urlencoded
    var params = {};
    e.postData.contents.split("&").forEach(function (pair) {
      var i = pair.indexOf("=");
      if (i > -1) {
        var k = decodeURIComponent(pair.substring(0, i));
        var v = decodeURIComponent(pair.substring(i + 1).replace(/\+/g, " "));
        params[k] = v;
      }
    });

    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);

    const sheet = ss.getSheetByName("ArkadyReservas");
    if (!sheet) {
      return sendResponse({ error: 'No se encontró la hoja "ArkadyReservas"' }, 400);
    }

    // --- HORAS EXTRA (parse seguro) ---
    var extraHoraAntes   = String(params.extraHoraAntes || '').toLowerCase() === 'true';
    var extraHoraDespues = String(params.extraHoraDespues || '').toLowerCase() === 'true';

    var horasExtra = 0;
    if (typeof params.horasExtra !== 'undefined') {
      horasExtra = parseInt(params.horasExtra, 10);
      if (isNaN(horasExtra) || horasExtra < 0) horasExtra = 0;
      if (horasExtra > 2) horasExtra = 2; // tope por diseño
    } else {
      horasExtra = (extraHoraAntes ? 1 : 0) + (extraHoraDespues ? 1 : 0);
    }
    var IMPORTE_HORA_EXTRA = 10;
    var importeHorasExtra = horasExtra * IMPORTE_HORA_EXTRA;

    // Validación de conflicto
    var data = sheet.getDataRange().getValues();
    for (var i = 1; i < data.length; i++) {
      var existingDate = data[i][4]; // diaSeleccionado
      var existingSlot = data[i][5]; // tramoHorario
      var formattedExistingDate = formatDateKeyGS(new Date(existingDate));
      if (formattedExistingDate == params.diaSeleccionado) {
        if (params.tramoHorario === '10:00 - 22:00') {
          return sendResponse({ error: 'Ya existe una reserva para ese día que entra en conflicto.' }, 400);
        }
        if (params.tramoHorario === '10:00 - 15:00' && existingSlot === '10:00 - 15:00') {
          return sendResponse({ error: 'Ya existe una reserva para el tramo 10:00 - 15:00 en ese día.' }, 400);
        }
        if (
          (params.tramoHorario === '16:00 - 21:00' || params.tramoHorario === '17:00 - 22:00') &&
          (existingSlot === '16:00 - 21:00' || existingSlot === '17:00 - 22:00')
        ) {
          return sendResponse({ error: 'Ya existe una reserva para ese tramo horario en ese día.' }, 400);
        }
      }
    }

    var fechaKey = params.diaSeleccionado;
    var fecha = new Date(fechaKey);
    var diaSemana = fecha.getUTCDay();

    var year = fechaKey.split('-')[0];
  //  var holidays = generateHolidays(year);
    var holidays = generateHolidays(y).concat(generateHolidays(y + 1));

    // Comprobar víspera de festivo
    var manana = new Date(fecha);
    manana.setDate(fecha.getDate() + 1);
    var fechaMananaStr = Utilities.formatDate(manana, Session.getScriptTimeZone(), 'yyyy-MM-dd');

    var esFestivoHoy     = holidays.includes(fechaKey);
    var esFestivoManiana = holidays.includes(fechaMananaStr);

    var precio = 0;
    switch (params.tramoHorario) {
      case '10:00 - 22:00':
        if (diaSemana === 6 || diaSemana === 0 || esFestivoHoy)      { precio = 200; }
        else if (diaSemana === 5 || esFestivoManiana)                 { precio = 180; }
        else                                                          { precio = 140; }
        break;
      case '10:00 - 15:00':
        precio = 85;
        break;
      case '16:00 - 21:00':
      case '17:00 - 22:00':
        precio = (diaSemana === 5 || diaSemana === 6 || diaSemana === 0 || esFestivoHoy || esFestivoManiana)
          ? 130
          : 85;
        break;
    }

    // Extras de máquinas
    if (params.palomitero == 'true')    { precio += 10; }
    if (params.algodonAzucar == 'true') { precio += 10; }

    // Promoción (se aplica al subtotal actual)
    var codigoPromocional = "";
    if (params.promocion) {
      try {
        var promoObj = JSON.parse(params.promocion);
        if (promoObj.percentage != null) {
          precio = Math.round(precio * (100 - promoObj.percentage) / 100);
          codigoPromocional = promoObj.promotionCode;
        }
      } catch (errPromo) {
        Logger.log("Error parseando promoción: " + errPromo);
      }
    }

    // --- Añadir horas extra al final (no entra en promo) ---
    precio = precio + importeHorasExtra;

    // --- Guardar fila ---
    sheet.appendRow([
      params.nombre,
      params.email,
      params.dni,
      params.telefono,
      params.diaSeleccionado,
      params.tramoHorario,
      params.aceptaNormas == 'true' ? "Sí" : "No",
      params.palomitero == 'true' ? "Sí" : "No",
      params.algodonAzucar == 'true' ? "Sí" : "No",
      params.fechaReserva,
      precio,
      codigoPromocional,
      extraHoraAntes   ? "Sí" : "No",
      extraHoraDespues ? "Sí" : "No"
    ]);

    // Emails (precio ya incluye horas extra)
    enviarCorreoConfirmacion(params, precio, {
      extraHoraAntes: extraHoraAntes,
      extraHoraDespues: extraHoraDespues,
      horasExtra: horasExtra,
      importeHorasExtra: importeHorasExtra
    });

    enviarCorreoAviso(params, precio, {
      extraHoraAntes: extraHoraAntes,
      extraHoraDespues: extraHoraDespues,
      horasExtra: horasExtra,
      importeHorasExtra: importeHorasExtra
    });

    return sendResponse({ result: "success" }, 200);

  } catch (error) {
    Logger.log("Error en doPost: " + error);
    return sendResponse({ error: error.toString() }, 500);
  }
}


/**
 * Devuelve la fecha de Pascua para un año (Meeus–Jones–Butcher).
 */
function calculateEaster(year) {
  var a = year % 19;
  var b = Math.floor(year/100);
  var c = year % 100;
  var d = Math.floor(b/4);
  var e = b % 4;
  var f = Math.floor((b + 8)/25);
  var g = Math.floor((b - f + 1)/3);
  var h = (19*a + b - d - g + 15) % 30;
  var i = Math.floor(c/4);
  var k = c % 4;
  var L = (32 + 2*e + 2*i - h - k) % 7;
  var m = Math.floor((a + 11*h + 22*L)/451);
  var month = Math.floor((h + L - 7*m + 114)/31); // 3=Mar, 4=Apr
  var day   = ((h + L - 7*m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

/**
 * Suma días a una fecha y formatea como "YYYY-MM-DD".
 */
function addDaysAndFormat(dateObj, days) {
  var d = new Date(dateObj);
  d.setDate(d.getDate() + days);
  var y = d.getFullYear();
  var m = ('0' + (d.getMonth() + 1)).slice(-2);
  var dd = ('0' + d.getDate()).slice(-2);
  return y + '-' + m + '-' + dd;
}

/**
 * Calcula Corpus Christi: Easter + 60 días.
 */
function calculateCorpusDate(year) {
  return addDaysAndFormat(calculateEaster(year), 60);
}

/**
 * Calcula Feria de Abril: Easter + 14 días, luego primer miercoles (day 3).
 */
function calculateFeriaDate(year) {
  var d = calculateEaster(year);
  d.setDate(d.getDate() + 14);
  while (d.getDay() !== 3) { // 3 = Wednesday
    d.setDate(d.getDate() + 1);
  }
  return addDaysAndFormat(d, 0);
}

/**
 * Genera un array con todos los festivos de España y Andalucía para ese año,
 * incluyendo Semana Santa, Corpus y Feria.
 */
function generateHolidays(year) {
  var y = String(year);
  // 1) festivos fijos
  var fixed = [
    y + '-01-01', // Año Nuevo
    y + '-01-06', // Reyes Magos
    y + '-02-28', // Día de Andalucía
    y + '-05-01', // Día del Trabajo
    y + '-08-15', // Asunción
    y + '-10-12', // Hispanidad
    y + '-11-01', // Todos los Santos
    y + '-12-06', // Constitución
    y + '-12-08', // Inmaculada
    y + '-12-25'  // Navidad
  ];

  // 2) festivos movibles
  var easter = calculateEaster(year);
  var movibles = [
    addDaysAndFormat(easter, -3),        // Jueves Santo
    addDaysAndFormat(easter, -2),        // Viernes Santo
    calculateCorpusDate(year),           // Corpus Christi
    calculateFeriaDate(year)             // Feria de Abril
  ];

  // 3) combinamos y “observamos” domingos
  var all = fixed.concat(movibles);
  var observed = all.reduce(function(acc, dateStr) {
    var d = new Date(dateStr);
    // si es domingo (getDay()===0), trasladamos al lunes y NO incluimos el domingo original
    if (d.getDay() === 0) {
      acc.push(addDaysAndFormat(d, 1));
    } else {
      acc.push(dateStr);
    }
    return acc;
  }, []);

  // 4) devolvemos ordenado
  return observed.sort();
}


/**
 * Envía un correo de confirmación al cliente.
 */
function enviarCorreoConfirmacion(reserva, precio, extras) {
  extras = extras || {};
  var horasExtra        = extras.horasExtra || 0;
  var importeHorasExtra = extras.importeHorasExtra || 0;
  var extraAntesTxt     = extras.extraHoraAntes ? "Sí" : "No";
  var extraDespuesTxt   = extras.extraHoraDespues ? "Sí" : "No";

  var subject = "Confirmación de Reserva en Arkady";
  var arrDate = (reserva.diaSeleccionado).split('-');
  var formatDate = arrDate[2] + '-' + arrDate[1] + '-' + arrDate[0];

  var body = "<html><body>" +
    "<p>Hola <strong>" + reserva.nombre + "</strong>,</p>" +
    "<p>Tu reserva para el <strong>" + formatDate + "</strong> en el tramo horario <strong>" +
      reserva.tramoHorario + "</strong> se ha realizado correctamente.</p>" +
    "<p>Para confirmar la reserva, es necesario abonar una fianza de <strong>75 euros</strong> dentro de las siguientes <strong>24 horas</strong>. " +
      "Este importe será reembolsado tras comprobar que se han cumplido todas las normas al día siguiente del evento.</p>" +
    "<p>El precio de la reserva es de: <strong>" + precio + " €</strong>.</p>";

  if (horasExtra > 0) {
    body += "<p><em>Incluye horas extra:</em> <strong>" + horasExtra + "</strong> (" + importeHorasExtra + " €). " +
            "Antes: <strong>" + extraAntesTxt + "</strong>, Después: <strong>" + extraDespuesTxt + "</strong>.</p>";
  }

  body += "<p><strong>El pago del alquiler de la sala se podrá hacer hasta 2 días antes del evento.</strong></p>" +
    "<h3>Métodos de pago</h3>" +
    "<ul>" +
      "<li><strong>Bizum:</strong> al 655 31 29 18</li>" +
      "<li><strong>Tarjeta de credito o debito:</strong> https://pycmt.me/RVdiz </li>" +
      "<li><strong>Transferencia bancaria:</strong>" +
        "<ul>" +
          "<li><strong>IBAN:</strong> ES19 0081 0288 7400 0187 9092</li>" +
          "<li><strong>Concepto:</strong> Nombre completo y fecha/hora de la reserva</li>" +
        "</ul>" +
      "</li>" +
    "</ul>" +
    "<h3>Resumen Importante de Normas</h3>" +
    "<ul>" +
      "<li><strong>Aforo máximo:</strong> 60 personas.</li>" +
      "<li><strong>Adulto responsable:</strong> Debe haber un adulto mayor de 25 años presente en todo momento.</li>" +
      "<li><strong>Uso del parque infantil:</strong> Niños menores de 12 años con supervisión obligatoria. Uso de calcetines obligatorio.</li>" +
      "<li><strong>Prohibiciones generales:</strong> No fumar, no música amplificada, no alcohol para menores.</li>" +
      "<li><strong>Finalización del evento:</strong> Sala limpia y ordenada, climatización apagada, basura retirada, puertas cerradas correctamente.</li>" +
    "</ul>" +
    "<p>Consulta las normas completas en <a href=\"https://arkadycelebraciones.es/normas-uso\">nuestra web</a> o contáctanos para cualquier aclaración.</p>" +
    "<p>Gracias por confiar en nosotros.<br/>Saludos cordiales,<br/><strong>Equipo Arkady Celebraciones</strong></p>" +
  "</body></html>";

  MailApp.sendEmail({
    to: reserva.email,
    subject: subject,
    htmlBody: body
  });
}



/**
 * Envía un correo a ti mismo notificando la nueva reserva.
 */
function enviarCorreoAviso(reserva, precio, extras) {
  extras = extras || {};
  var horasExtra        = extras.horasExtra || 0;
  var importeHorasExtra = extras.importeHorasExtra || 0;
  var extraAntesTxt     = extras.extraHoraAntes ? "Sí" : "No";
  var extraDespuesTxt   = extras.extraHoraDespues ? "Sí" : "No";

  var miCorreo = "arkadycelebraciones@gmail.com";
  var subject = "Nueva Reserva Recibida";

  var body = "<html><body>" +
             "<h2>Nueva Reserva Recibida</h2>" +
             "<p>Se ha recibido una reserva con los siguientes datos:</p>" +
             "<ul>" +
             "<li><strong>Nombre:</strong> " + reserva.nombre + "</li>" +
             "<li><strong>Email:</strong> " + reserva.email + "</li>" +
             "<li><strong>DNI:</strong> " + reserva.dni + "</li>" +
             "<li><strong>Teléfono:</strong> " + reserva.telefono + "</li>" +
             "<li><strong>Día:</strong> " + reserva.diaSeleccionado + "</li>" +
             "<li><strong>Tramo Horario:</strong> " + reserva.tramoHorario + "</li>" +
             "<li><strong>Acepta Normas:</strong> " + (reserva.aceptaNormas == 'true' ? "Sí" : "No") + "</li>" +
             "<li><strong>Palomitero:</strong> " + (reserva.palomitero == 'true' ? "Sí" : "No") + "</li>" +
             "<li><strong>Algodón de azúcar:</strong> " + (reserva.algodonAzucar == 'true' ? "Sí" : "No") + "</li>";

  if (horasExtra > 0) {
    body += "<li><strong>+1h antes:</strong> " + extraAntesTxt + "</li>" +
            "<li><strong>+1h después:</strong> " + extraDespuesTxt + "</li>" +
            "<li><strong>Horas extra:</strong> " + horasExtra + " (" + importeHorasExtra + " €)</li>";
  }

  body += "<li><strong>Precio Total:</strong> " + precio + " €</li>" +
          "</ul>" +
          "</body></html>";

  MailApp.sendEmail({
    to: miCorreo,
    subject: subject,
    htmlBody: body
  });
}


function formatDateKeyGS(date) {
  return Utilities.formatDate(date, Session.getScriptTimeZone(), "yyyy-MM-dd");
}

/**
 * Función que recorre todas las reservas y, para cada fila:
 *  - Si no ha pagado la fianza y han pasado ≥24 h desde fechaReserva → envía recordatorio de fianza.
 *  - Si no ha pagado el alquiler y faltan ≤5 días para diaSeleccionado → envía recordatorio de alquiler.
 */
function dailyReminderCheck() {
  const SPREADSHEET_ID = '1DVakMwUHSF5TKCK4V1S3nWpYb-e39Ceb3G9n-IxHeag';
  const SHEET_NAME     = 'ArkadyReservas';

  const ss    = SpreadsheetApp.openById(SPREADSHEET_ID);
  const sheet = ss.getSheetByName(SHEET_RES);
  if (!sheet) return;

  // Leer toda la tabla
  const data = sheet.getDataRange().getValues();
  if (data.length < 2) return; // sin datos

  // Mapear nombres de columna a índices
  const headers = data[0];
  const idx = {};
  headers.forEach((h, i) => {
    idx[h] = i + 1; // columnas 1-based
  });

  // Nombres exactos de tus columnas (ajusta si difieren)
  const C_NAME         = 'Nombre';
  const C_EMAIL        = 'Email';
  const C_FECHA_RES    = 'fechaReserva';
  const C_DIA_SEL      = 'diaSeleccionado';
  const C_PRECIO      = 'precio';
  const C_FIANZA       = 'fianza';   // columna M
  const C_PAGADO       = 'pagado';   // columna O

  const now = new Date();

  // Iterar cada fila de datos (a partir de la fila 2)
  data.slice(1).forEach((row, idxRow) => {
    const rowNum      = idxRow + 2;
    const name        = row[idx[C_NAME]    - 1];
    const email       = row[idx[C_EMAIL]   - 1];
    const precio      = row[idx[C_PRECIO]  - 1]
    // Parsear fecha original
    const fechaReserva = new Date(row[idx[C_FECHA_RES]-1]);
    const diaSeleccionado = new Date(row[idx[C_DIA_SEL]-1]);
    const dueDate = new Date(diaSeleccionado);

    dueDate.setDate(diaSeleccionado.getDate() - 2);
    const formattedDueDate = Utilities.formatDate(
      dueDate,
      Session.getScriptTimeZone(),
      'dd-MM-yyyy'
    );

    // Formatear como DD-MM-AAAA
    const formattedReserva = Utilities.formatDate(
      fechaReserva,
      Session.getScriptTimeZone(),
      'dd-MM-yyyy'
    );
    const formattedEvento = Utilities.formatDate(
      diaSeleccionado,
      Session.getScriptTimeZone(),
      'dd-MM-yyyy'
    );
    const paidDeposit = String(row[idx[C_FIANZA]  - 1]).trim() === 'Si';
    const paidRental  = String(row[idx[C_PAGADO]  - 1]).trim() === 'Si';
    // Importe pendiente (suponiendo que ya tienes la variable `precio`)
    const amount = precio; // o row[idx['precio']-1] si lo lees de la hoja

    // 1) Recordatorio fianza después de 24 h
    if (!paidDeposit) {
      const hoursSince = (now - fechaReserva) / 36e5;
      if (hoursSince >= 24) {
        MailApp.sendEmail({
          to: email,
          subject: 'Recordatorio: Pago de fianza pendiente',
          htmlBody:
            `<p>Hola <strong>${name}</strong>,</p>` +
            `<p>Han transcurrido más de 24 horas desde que solicitaste tu reserva ` +
            `(${formattedReserva}) y todavía no hemos recibido el pago de la <strong>fianza de 75 €</strong> necesario para confirmarla.</p>` +
            `<p>Por favor, realiza <strong>de inmediato</strong> el pago o nos veremos en la obligación ` +
            `de liberar la fecha para otros clientes.</p>` +
            `<p>Si ya has realizado el pago, envíanos el justificante respondiendo a este correo o ` +
            `contacta por teléfono o WhatsApp al <strong>655 31 29 18</strong> para que podamos comprobarlo.</p>` +
            `<p>Gracias por tu atención.<br>` +
            `Saludos cordiales,<br>` +
            `<strong>Equipo Arkady Celebraciones</strong></p>`
        });
      }
    }

    // 2) Recordatorio alquiler a ≤5 días del evento
    if (!paidRental) {
      const daysUntil = (diaSeleccionado - now) / 864e5;
      if (daysUntil <= 5 && daysUntil > 0) {
        MailApp.sendEmail({
          to: email,
          subject: 'Recordatorio: Pago del alquiler pendiente',
          htmlBody:
            `<p>Hola <strong>${name}</strong>,</p>` +
            `<p>Tu reserva para el <strong>${formattedEvento}</strong> tiene un importe pendiente de ` +
            `<strong>${amount} €</strong>. Por favor, realiza el pago antes del ` +
            `<strong>${formattedDueDate}</strong> para conservar tu reserva.</p>` +
            `<p>Si ya has realizado el pago, envíanos el justificante respondiendo a este correo ` +
            `o contáctanos por teléfono o WhatsApp al <strong>655 31 29 18</strong> para que podamos comprobarlo.</p>` +
            `<p>Gracias por tu confianza.<br/>Saludos cordiales,<br/>` +
            `<strong>Equipo Arkady Celebraciones</strong></p>`
        });
      }
    }
  });

  // LISTAS PARA RESUMEN PARA ARKADY
  const summaryRows = [];
  data.slice(1).forEach((row, idxRow) => {
    const paidDeposit = String(row[idx[C_FIANZA]-1]).trim() === 'Si';
    const paidRental  = String(row[idx[C_PAGADO]-1]).trim() === 'Si';

    // Solo añadimos al resumen si falta fianza o falta alquiler
    if (!paidDeposit || !paidRental) {
      summaryRows.push({
        deposit:  paidDeposit,
        rental:   paidRental,
        name:     row[idx[C_NAME]-1],
        email:    row[idx[C_EMAIL]-1],
        phone:    row[idx['Teléfono']-1],
        day:      row[idx[C_DIA_SEL]-1],
        slot:     row[idx['tramoHorario']-1],
        fechaReserva: row[idx[C_FECHA_RES]-1],
      });
    }
  });

  if (summaryRows.length > 0) {
    // Construir HTML de la tabla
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

    // Enviar el email resumen
    MailApp.sendEmail({
      //to: 'arkadycelebraciones@gmail.com',
      to: 'anromercas@gmail.com',
      subject: 'Resumen diario: pagos pendientes de fianza y alquiler',
      htmlBody: html
    });
  }
}

/**
 * Envía recordatorio de reseña 2 días después del evento.
 * Debe programarse con un Trigger de tipo "Time-driven" diario.
 */
function sendReviewReminders() {

  const ss    = SpreadsheetApp.openById(SPREADSHEET_ID);
  const sheet = ss.getSheetByName(SHEET_RES);
  if (!sheet) return;

  const data = sheet.getDataRange().getValues();
  if (data.length < 2) return;

  // Mapear cabeceras
  const headers = data[0];
  const idx = {};
  headers.forEach((h, i) => idx[h] = i + 1);

  const C_NAME      = 'Nombre';
  const C_EMAIL     = 'Email';
  const C_DIA_SEL   = 'diaSeleccionado';
  const C_REVIEW_ALLOWED  = 'enviarCorreoReseña'; 

  const today = new Date();
  // Normalizar a fecha sin hora
  today.setHours(0,0,0,0);

  data.slice(1).forEach((row, i) => {
    const rowNum   = i + 2;
    const name     = row[idx[C_NAME]     - 1];
    const email    = row[idx[C_EMAIL]    - 1];
    const diaText  = row[idx[C_DIA_SEL]  - 1];
    const sendAllowed   = String(row[idx[C_REVIEW_ALLOWED]-1]).trim().toUpperCase() !== 'NO';

    if (!sendAllowed) return;

    // Parsear diaSeleccionado
    const eventDate = new Date(diaText);
    eventDate.setHours(0,0,0,0);

    // Calcular fecha de envío = evento + 2 días
    const sendDate = new Date(eventDate);
    sendDate.setDate(sendDate.getDate() + 2);

    if (today.getTime() === sendDate.getTime()) {
      // Enviar correo
      MailApp.sendEmail({
        to: email,
        subject: '¡Cuéntanos tu experiencia en Arkady!',
        htmlBody:
          `<p>Hola <strong>${name}</strong>,</p>` +
          `<p>Esperamos que disfrutases de tu evento el <strong>${Utilities.formatDate(eventDate, Session.getScriptTimeZone(), 'dd-MM-yyyy')}</strong>.</p>` +
          `<p>Nos ayudaría muchísimo si pudieras dejar una reseña en Google. ` +
          `Haz clic en el siguiente enlace para compartir tu opinión:</p>` +
          `<p><a href="${REVIEW_LINK}" target="_blank">${REVIEW_LINK}</a></p>` +
          `<p>¡Mil gracias por tu tiempo!<br/>` +
          `Saludos cordiales,<br/>` +
          `<strong>Equipo Arkady Celebraciones</strong></p>`
      });
    }
  });
}


/**
 * Función para enviar la respuesta con cabeceras CORS.
 */
function sendResponse(data, statusCode) {
  var output = ContentService.createTextOutput(JSON.stringify(data));
  output.setMimeType(ContentService.MimeType.JSON);
  return output;
}

/**
 * Función para manejar las peticiones OPTIONS, necesarias para el preflight CORS.
 */
function doOptions(e) {
  return sendResponse({}, 200);
}
