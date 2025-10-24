// === FUNCIONES DE PRUEBA ===
// Ejecuta estas funciones desde el editor de Apps Script para probar los emails

/**
 * Prueba el email de recordatorio de fianza.
 * Ejecuta: Testing > testDepositReminderEmail
 */
function testDepositReminderEmail() {
  // Cambia estos datos por los tuyos para la prueba
  const testEmail = CONFIG.CONTACT.EMAIL; // Se enviará a tu email configurado
  const testName = 'Nuria Romero'; // Nombre de prueba
  const testReserva = '04-11-2025 (10:00 - 22:00)'; // Formato de reserva
  
  Logger.log('Enviando email de prueba de recordatorio de fianza...');
  Logger.log('Destinatario: ' + testEmail);
  
  try {
    sendDepositReminder(testEmail, testName, testReserva);
    Logger.log('✅ Email enviado correctamente');
    Logger.log('Revisa tu bandeja de entrada: ' + testEmail);
  } catch (error) {
    Logger.log('❌ Error al enviar email: ' + error);
  }
}

/**
 * Prueba el email de recordatorio de alquiler.
 * Ejecuta: Testing > testRentalReminderEmail
 */
function testRentalReminderEmail() {
  // Cambia estos datos por los tuyos para la prueba
  const testEmail = CONFIG.CONTACT.EMAIL; // Se enviará a tu email configurado
  const testName = 'Nuria Romero'; // Nombre de prueba
  const testEvento = '04-11-2025 (10:00 - 22:00)'; // Formato del evento
  const testAmount = 140; // Importe pendiente (ejemplo: 140€ total - 75€ fianza)
  const testDueDate = '02-11-2025'; // Fecha límite de pago
  
  Logger.log('Enviando email de prueba de recordatorio de alquiler...');
  Logger.log('Destinatario: ' + testEmail);
  
  try {
    sendRentalReminder(testEmail, testName, testEvento, testAmount, testDueDate);
    Logger.log('✅ Email enviado correctamente');
    Logger.log('Revisa tu bandeja de entrada: ' + testEmail);
  } catch (error) {
    Logger.log('❌ Error al enviar email: ' + error);
  }
}

/**
 * Prueba el email de confirmación de reserva.
 * Ejecuta: Testing > testConfirmationEmail
 */
function testConfirmationEmail() {
  // Datos de prueba de una reserva
  const testReserva = {
    nombre: 'Nuria Romero',
    email: CONFIG.CONTACT.EMAIL,
    dni: '12345678A',
    telefono: '655 31 29 18',
    diaSeleccionado: '2025-11-04',
    tramoHorario: '10:00 - 22:00',
    aceptaNormas: 'true',
    palomitero: 'true',
    algodonAzucar: 'false',
    fechaReserva: new Date().toISOString()
  };
  
  const testPrecio = 140;
  
  const testExtras = {
    horasExtra: 0,
    importeHorasExtra: 0,
    extraHoraAntes: false,
    extraHoraDespues: false
  };
  
  Logger.log('Enviando email de prueba de confirmación...');
  Logger.log('Destinatario: ' + testReserva.email);
  
  try {
    enviarCorreoConfirmacion(testReserva, testPrecio, testExtras);
    Logger.log('✅ Email enviado correctamente');
    Logger.log('Revisa tu bandeja de entrada: ' + testReserva.email);
  } catch (error) {
    Logger.log('❌ Error al enviar email: ' + error);
  }
}

/**
 * Prueba el email de notificación al administrador.
 * Ejecuta: Testing > testAdminNotificationEmail
 */
function testAdminNotificationEmail() {
  // Datos de prueba de una reserva
  const testReserva = {
    nombre: 'Cliente de Prueba',
    email: 'cliente@ejemplo.com',
    dni: '12345678A',
    telefono: '600 00 00 00',
    diaSeleccionado: '2025-11-04',
    tramoHorario: '10:00 - 22:00',
    aceptaNormas: 'true',
    palomitero: 'true',
    algodonAzucar: 'true',
    fechaReserva: new Date().toISOString()
  };
  
  const testPrecio = 160; // Con extras
  
  const testExtras = {
    horasExtra: 1,
    importeHorasExtra: 10,
    extraHoraAntes: true,
    extraHoraDespues: false
  };
  
  Logger.log('Enviando email de prueba de notificación al admin...');
  Logger.log('Destinatario: ' + CONFIG.CONTACT.EMAIL);
  
  try {
    enviarCorreoAviso(testReserva, testPrecio, testExtras);
    Logger.log('✅ Email enviado correctamente');
    Logger.log('Revisa tu bandeja de entrada: ' + CONFIG.CONTACT.EMAIL);
  } catch (error) {
    Logger.log('❌ Error al enviar email: ' + error);
  }
}

/**
 * Prueba el email de resumen diario.
 * Ejecuta: Testing > testDailySummaryEmail
 * NOTA: Este email solo se envía si hay pagos pendientes en la hoja de cálculo
 */
function testDailySummaryEmail() {
  Logger.log('Ejecutando resumen diario de pagos pendientes...');
  Logger.log('NOTA: Solo se enviará si hay reservas con pagos pendientes');
  
  try {
    dailyReminderCheck();
    Logger.log('✅ Función ejecutada correctamente');
    Logger.log('Si había pagos pendientes, revisa tu bandeja: ' + CONFIG.CONTACT.EMAIL);
    Logger.log('Si no había pagos pendientes, no se envió ningún email');
  } catch (error) {
    Logger.log('❌ Error al ejecutar resumen diario: ' + error);
  }
}

/**
 * Prueba TODOS los emails de una vez.
 * Ejecuta: Testing > testAllEmails
 * CUIDADO: Enviará 4 emails a tu bandeja
 */
function testAllEmails() {
  Logger.log('========================================');
  Logger.log('PROBANDO TODOS LOS EMAILS');
  Logger.log('========================================');
  
  Logger.log('\n1. Email de confirmación...');
  testConfirmationEmail();
  
  Utilities.sleep(2000); // Esperar 2 segundos entre emails
  
  Logger.log('\n2. Email de notificación al admin...');
  testAdminNotificationEmail();
  
  Utilities.sleep(2000);
  
  Logger.log('\n3. Email de recordatorio de fianza...');
  testDepositReminderEmail();
  
  Utilities.sleep(2000);
  
  Logger.log('\n4. Email de recordatorio de alquiler...');
  testRentalReminderEmail();
  
  Logger.log('\n========================================');
  Logger.log('✅ PRUEBAS COMPLETADAS');
  Logger.log('Revisa tu bandeja: ' + CONFIG.CONTACT.EMAIL);
  Logger.log('========================================');
}
