// === LÓGICA DE PRECIOS ===

/**
 * Calcula el precio base según tramo horario y fecha.
 */
function calculateBasePrice(tramoHorario, fecha, holidays) {
  const diaSemana = fecha.getUTCDay();
  const fechaKey = formatDateKeyGS(fecha);
  
  // Comprobar víspera de festivo
  const manana = new Date(fecha);
  manana.setDate(fecha.getDate() + 1);
  const fechaMananaStr = formatDateKeyGS(manana);
  
  const esFestivoHoy = holidays.includes(fechaKey);
  const esFestivoManiana = holidays.includes(fechaMananaStr);
  
  const isWeekend = diaSemana === DAYS.SATURDAY || diaSemana === DAYS.SUNDAY;
  const isFriday = diaSemana === DAYS.FRIDAY;
  
  switch (tramoHorario) {
    case TIME_SLOTS.FULL_DAY:
      if (isWeekend || esFestivoHoy) return PRICING.FULL_DAY_WEEKEND;
      if (isFriday || esFestivoManiana) return PRICING.FULL_DAY_FRIDAY;
      return PRICING.FULL_DAY_WEEKDAY;
      
    case TIME_SLOTS.MORNING:
      return PRICING.MORNING_SLOT;
      
    case TIME_SLOTS.AFTERNOON_1:
    case TIME_SLOTS.AFTERNOON_2:
      return (isFriday || isWeekend || esFestivoHoy || esFestivoManiana)
        ? PRICING.AFTERNOON_WEEKEND
        : PRICING.AFTERNOON_WEEKDAY;
        
    default:
      return 0;
  }
}

/**
 * Calcula el precio total de la reserva.
 */
function calculateTotalPrice(params, fecha, holidays) {
  let precio = calculateBasePrice(params.tramoHorario, fecha, holidays);
  
  // Extras de máquinas
  if (params.palomitero === 'true') precio += PRICING.MACHINE_EXTRA;
  if (params.algodonAzucar === 'true') precio += PRICING.MACHINE_EXTRA;
  
  // Aplicar promoción
  let codigoPromocional = "";
  if (params.promocion) {
    try {
      const promoObj = JSON.parse(params.promocion);
      if (promoObj.percentage != null) {
        precio = Math.round(precio * (100 - promoObj.percentage) / 100);
        codigoPromocional = promoObj.promotionCode;
      }
    } catch (errPromo) {
      Logger.log("Error parseando promoción: " + errPromo);
    }
  }
  
  return { precio, codigoPromocional };
}
