const db = require('../db/database');

const MAX_CLICS_POR_SEGUNDO = parseInt(process.env.MAX_CLICS_POR_SEGUNDO || '10', 10);
const MAX_CLICS_POR_MINUTO = parseInt(process.env.MAX_CLICS_POR_MINUTO || '400', 10);

/**
 * Cuenta cuántos "clics" (eventos) ha registrado el usuario en la última ventana de tiempo.
 * No contamos bellotas (que pueden tener multiplicador), contamos EVENTOS de clic,
 * que es lo que un humano físicamente puede hacer.
 */
function contarEventosEnVentana(telegramId, segundos) {
  const row = db.prepare(`
    SELECT COUNT(*) as total
    FROM clics_log
    WHERE telegram_id = ?
      AND creado_en >= datetime('now', ?)
  `).get(telegramId, `-${segundos} seconds`);

  return row.total;
}

/**
 * Valida si un lote de clics es físicamente plausible.
 * Devuelve { permitido: boolean, motivo?: string }
 */
function validarLoteDeClics(telegramId, cantidadClics) {
  if (!Number.isInteger(cantidadClics) || cantidadClics <= 0) {
    return { permitido: false, motivo: 'Cantidad de clics inválida' };
  }

  // Nadie puede mandar más de ~30 clics en una sola petición (el frontend debe
  // enviar lotes pequeños y frecuentes, no acumular miles y mandarlos de golpe)
  if (cantidadClics > 30) {
    return { permitido: false, motivo: 'Lote de clics demasiado grande' };
  }

  const eventosUltimoSegundo = contarEventosEnVentana(telegramId, 1);
  const eventosUltimoMinuto = contarEventosEnVentana(telegramId, 60);

  if (eventosUltimoSegundo + cantidadClics > MAX_CLICS_POR_SEGUNDO * 3) {
    // *3 porque "eventos" se registran como entradas de lote, no clic a clic;
    // ajusta esta heurística según cómo decidas loguear (ver registrarClics)
    return { permitido: false, motivo: 'Frecuencia de clics sospechosa (límite por segundo)' };
  }

  if (eventosUltimoMinuto + cantidadClics > MAX_CLICS_POR_MINUTO) {
    return { permitido: false, motivo: 'Frecuencia de clics sospechosa (límite por minuto)' };
  }

  return { permitido: true };
}

function registrarClics(telegramId, cantidadClics) {
  db.prepare(`
    INSERT INTO clics_log (telegram_id, cantidad) VALUES (?, ?)
  `).run(telegramId, cantidadClics);
}

/**
 * Limpieza periódica del log de clics (para no crecer infinito).
 * Llamar esto desde un cron o al iniciar el server.
 */
function limpiarLogsAntiguos() {
  db.prepare(`
    DELETE FROM clics_log WHERE creado_en < datetime('now', '-2 days')
  `).run();
}

module.exports = {
  validarLoteDeClics,
  registrarClics,
  limpiarLogsAntiguos
};
