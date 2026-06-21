const db = require('../db/database');

function listarMisionesConProgreso(telegramId) {
  const misiones = db.prepare('SELECT * FROM misiones WHERE activa = 1 ORDER BY orden ASC').all();

  return misiones.map(mision => {
    const progreso = db.prepare(`
      SELECT * FROM progreso_misiones WHERE telegram_id = ? AND mision_id = ?
    `).get(telegramId, mision.id);

    return {
      ...mision,
      progreso: progreso?.progreso || 0,
      completada: !!progreso?.completada,
      reclamada: !!progreso?.reclamada
    };
  });
}

function actualizarProgresoMision(telegramId, misionId, nuevoProgreso) {
  const mision = db.prepare('SELECT * FROM misiones WHERE id = ?').get(misionId);
  if (!mision) return;

  const existente = db.prepare(`
    SELECT * FROM progreso_misiones WHERE telegram_id = ? AND mision_id = ?
  `).get(telegramId, misionId);

  const completada = nuevoProgreso >= mision.objetivo ? 1 : 0;

  if (!existente) {
    db.prepare(`
      INSERT INTO progreso_misiones (telegram_id, mision_id, progreso, completada, completada_en)
      VALUES (?, ?, ?, ?, ?)
    `).run(telegramId, misionId, nuevoProgreso, completada, completada ? new Date().toISOString() : null);
  } else if (!existente.completada) {
    db.prepare(`
      UPDATE progreso_misiones
      SET progreso = ?, completada = ?, completada_en = ?
      WHERE telegram_id = ? AND mision_id = ?
    `).run(
      nuevoProgreso,
      completada,
      completada ? new Date().toISOString() : null,
      telegramId,
      misionId
    );
  }
}

/**
 * Revisa y actualiza el progreso de misiones basadas en clics totales / diarios.
 * Se llama cada vez que el usuario gana bellotas.
 */
function revisarMisionesPorClics(telegramId, bellotasTotales, bellotasHoy) {
  const misionesClicsTotales = db.prepare(`
    SELECT * FROM misiones WHERE activa = 1 AND tipo = 'clics_totales'
  `).all();

  for (const mision of misionesClicsTotales) {
    actualizarProgresoMision(telegramId, mision.id, bellotasTotales);
  }

  const misionesDiarias = db.prepare(`
    SELECT * FROM misiones WHERE activa = 1 AND tipo = 'clics_diarios'
  `).all();

  for (const mision of misionesDiarias) {
    actualizarProgresoMision(telegramId, mision.id, bellotasHoy);
  }
}

function reclamarRecompensaMision(telegramId, misionId) {
  const mision = db.prepare('SELECT * FROM misiones WHERE id = ?').get(misionId);
  if (!mision) return { ok: false, error: 'Misión no encontrada' };

  const progreso = db.prepare(`
    SELECT * FROM progreso_misiones WHERE telegram_id = ? AND mision_id = ?
  `).get(telegramId, misionId);

  if (!progreso || !progreso.completada) {
    return { ok: false, error: 'Misión no completada todavía' };
  }
  if (progreso.reclamada) {
    return { ok: false, error: 'Recompensa ya reclamada' };
  }

  db.prepare(`
    UPDATE progreso_misiones SET reclamada = 1 WHERE telegram_id = ? AND mision_id = ?
  `).run(telegramId, misionId);

  db.prepare(`
    UPDATE usuarios SET bellotas = bellotas + ?, bellotas_totales = bellotas_totales + ?
    WHERE telegram_id = ?
  `).run(mision.recompensa, mision.recompensa, telegramId);

  return { ok: true, recompensa: mision.recompensa };
}

module.exports = {
  listarMisionesConProgreso,
  revisarMisionesPorClics,
  reclamarRecompensaMision,
  actualizarProgresoMision
};
