// === VALIDACIONES ===

/**
 * Parsea parámetros de form-urlencoded.
 */
function parseFormParams(postData) {
  const params = {};
  postData.split("&").forEach(function (pair) {
    const i = pair.indexOf("=");
    if (i > -1) {
      const k = decodeURIComponent(pair.substring(0, i));
      const v = decodeURIComponent(pair.substring(i + 1).replace(/\+/g, " "));
      params[k] = v;
    }
  });
  return params;
}

/**
 * Parsea y valida horas extra.
 */
function parseExtraHours(params) {
  const extraHoraAntes = String(params.extraHoraAntes || '').toLowerCase() === 'true';
  const extraHoraDespues = String(params.extraHoraDespues || '').toLowerCase() === 'true';

  let horasExtra = 0;
  if (typeof params.horasExtra !== 'undefined') {
    horasExtra = parseInt(params.horasExtra, 10);
    if (isNaN(horasExtra) || horasExtra < 0) horasExtra = 0;
    if (horasExtra > LIMITS.MAX_EXTRA_HOURS) horasExtra = LIMITS.MAX_EXTRA_HOURS;
  } else {
    horasExtra = (extraHoraAntes ? 1 : 0) + (extraHoraDespues ? 1 : 0);
  }

  return {
    extraHoraAntes,
    extraHoraDespues,
    horasExtra,
    importeHorasExtra: horasExtra * PRICING.EXTRA_HOUR
  };
}

/**
 * Valida conflictos de reserva.
 */
function validateReservationConflict(sheet, diaSeleccionado, tramoHorario) {
  const data = sheet.getDataRange().getValues();
  
  for (let i = 1; i < data.length; i++) {
    const existingDate = data[i][4]; // diaSeleccionado
    const existingSlot = data[i][5]; // tramoHorario
    const formattedExistingDate = formatDateKeyGS(new Date(existingDate));
    
    if (formattedExistingDate === diaSeleccionado) {
      // Día completo siempre conflictúa
      if (tramoHorario === TIME_SLOTS.FULL_DAY) {
        throw new Error('Ya existe una reserva para ese día que entra en conflicto.');
      }
      
      // Conflicto mañana
      if (tramoHorario === TIME_SLOTS.MORNING && existingSlot === TIME_SLOTS.MORNING) {
        throw new Error('Ya existe una reserva para el tramo 10:00 - 15:00 en ese día.');
      }
      
      // Conflicto tarde
      const afternoonSlots = [TIME_SLOTS.AFTERNOON_1, TIME_SLOTS.AFTERNOON_2];
      if (afternoonSlots.includes(tramoHorario) && afternoonSlots.includes(existingSlot)) {
        throw new Error('Ya existe una reserva para ese tramo horario en ese día.');
      }
    }
  }
}
