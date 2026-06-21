const db = require('../db/database');

function obtenerOCrearUsuario(telegramUser) {
  const { id, username, first_name } = telegramUser;
  const telegramId = String(id);

  let usuario = db.prepare('SELECT * FROM usuarios WHERE telegram_id = ?').get(telegramId);

  if (!usuario) {
    db.prepare(`
      INSERT INTO usuarios (telegram_id, username, nombre)
      VALUES (?, ?, ?)
    `).run(telegramId, username || null, first_name || null);

    usuario = db.prepare('SELECT * FROM usuarios WHERE telegram_id = ?').get(telegramId);
  }

  return usuario;
}

/**
 * Calcula el multiplicador activo del usuario sumando/combinando
 * cualquier kit temporal de tipo 'multiplicador' que no haya expirado.
 */
function obtenerMultiplicadorActivo(telegramId) {
  const compras = db.prepare(`
    SELECT c.*, k.tipo_efecto, k.valor_efecto
    FROM compras c
    JOIN kits k ON k.id = c.kit_id
    WHERE c.telegram_id = ?
      AND k.tipo_efecto = 'multiplicador'
      AND (c.expira_en IS NULL OR c.expira_en > datetime('now'))
  `).all(telegramId);

  if (compras.length === 0) return 1.0;

  // Si tiene varios kits de multiplicador activos, se usa el mayor (no se acumulan,
  // para evitar que comprar muchos a la vez rompa la economía del juego)
  return Math.max(...compras.map(c => c.valor_efecto));
}

function aplicarClics(telegramId, cantidadEventos) {
  const usuario = db.prepare('SELECT * FROM usuarios WHERE telegram_id = ?').get(telegramId);
  if (!usuario) throw new Error('Usuario no encontrado');

  const multiplicador = obtenerMultiplicadorActivo(telegramId);
  const bellotasGanadas = Math.round(cantidadEventos * usuario.bellotas_por_clic * multiplicador);

  db.prepare(`
    UPDATE usuarios
    SET bellotas = bellotas + ?,
        bellotas_totales = bellotas_totales + ?,
        ultimo_clic_en = datetime('now')
    WHERE telegram_id = ?
  `).run(bellotasGanadas, bellotasGanadas, telegramId);

  return bellotasGanadas;
}

module.exports = {
  obtenerOCrearUsuario,
  obtenerMultiplicadorActivo,
  aplicarClics
};
