// === CÁLCULO DE FESTIVOS ===

/**
 * Calcula la fecha de Pascua (Easter) para un año dado.
 * Usa el algoritmo de Meeus/Jones/Butcher.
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
 * Calcula Feria de Abril: Easter + 14 días, luego primer miércoles (day 3).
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
  
  // 1) Festivos fijos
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

  // 2) Festivos movibles
  var easter = calculateEaster(year);
  var movibles = [
    addDaysAndFormat(easter, -3),        // Jueves Santo
    addDaysAndFormat(easter, -2),        // Viernes Santo
    calculateCorpusDate(year),           // Corpus Christi
    calculateFeriaDate(year)             // Feria de Abril
  ];

  // 3) Combinamos y "observamos" domingos
  var all = fixed.concat(movibles);
  var observed = all.reduce(function(acc, dateStr) {
    var d = new Date(dateStr);
    // Si es domingo (getDay()===0), trasladamos al lunes
    if (d.getDay() === 0) {
      acc.push(addDaysAndFormat(d, 1));
    } else {
      acc.push(dateStr);
    }
    return acc;
  }, []);

  // 4) Devolvemos ordenado
  return observed.sort();
}
