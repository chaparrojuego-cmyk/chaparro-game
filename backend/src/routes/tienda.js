const express = require('express');
const router = express.Router();
const db = require('../db/database');
const { actualizarProgresoMision } = require('../services/misiones');

// GET /api/tienda/kits - Lista los kits disponibles
router.get('/kits', (req, res) => {
  const kits = db.prepare('SELECT * FROM kits WHERE activo = 1 ORDER BY orden ASC').all();
  res.json({ kits });
});

/**
 * POST /api/tienda/comprar
 * body: { kitId: string, metodoPago: 'stars' | 'tron' }
 *
 * IMPORTANTE: Esta ruta asume que la verificación del pago real ya ocurrió
 * ANTES de llamar a este endpoint:
 *   - Si es 'stars': debes verificar el pago vía el flujo de Telegram Payments
 *     (pre_checkout_query + successful_payment) en tu bot, y solo entonces
 *     llamar a esta lógica de aplicar el efecto.
 *   - Si es 'tron': debes verificar que la transacción on-chain del usuario
 *     hacia tu wallet se confirmó, antes de aplicar el efecto.
 *
 * Aquí dejamos la lógica de "aplicar el efecto del kit", que es agnóstica
 * al método de pago. Conecta la verificación real donde se indica abajo.
 */
router.post('/comprar', (req, res) => {
  const telegramId = String(req.telegramUser.id);
  const { kitId, metodoPago } = req.body;

  const kit = db.prepare('SELECT * FROM kits WHERE id = ? AND activo = 1').get(kitId);
  if (!kit) return res.status(404).json({ error: 'Kit no encontrado' });

  if (!['stars', 'tron'].includes(metodoPago)) {
    return res.status(400).json({ error: 'Método de pago inválido' });
  }

  // =====================================================================
  // TODO: AQUÍ VA LA VERIFICACIÓN REAL DEL PAGO
  // - metodoPago === 'stars'  -> verifica el successful_payment de Telegram
  // - metodoPago === 'tron'   -> verifica la tx on-chain contra tu wallet
  // Si no se verifica, CUALQUIERA podría llamar a este endpoint gratis.
  // =====================================================================

  const monto = metodoPago === 'stars' ? kit.precio_stars : kit.precio_tron;
  const expiraEn = kit.duracion_horas
    ? new Date(Date.now() + kit.duracion_horas * 3600 * 1000).toISOString()
    : null;

  db.prepare(`
    INSERT INTO compras (telegram_id, kit_id, metodo_pago, monto, expira_en)
    VALUES (?, ?, ?, ?, ?)
  `).run(telegramId, kitId, metodoPago, monto, expiraEn);

  // Aplicar el efecto del kit
  if (kit.tipo_efecto === 'bellotas_instantaneas') {
    db.prepare(`
      UPDATE usuarios SET bellotas = bellotas + ?, bellotas_totales = bellotas_totales + ?
      WHERE telegram_id = ?
    `).run(kit.valor_efecto, kit.valor_efecto, telegramId);
  } else if (kit.tipo_efecto === 'bellotas_por_clic') {
    db.prepare(`
      UPDATE usuarios SET bellotas_por_clic = bellotas_por_clic + ?
      WHERE telegram_id = ?
    `).run(kit.valor_efecto, telegramId);
  }
  // 'multiplicador' no necesita tocar la tabla usuarios: se calcula
  // dinámicamente leyendo la tabla `compras` (ver services/usuarios.js)

  // Progreso de la misión "comprar tu primer kit"
  const totalCompras = db.prepare(`
    SELECT COUNT(*) as total FROM compras WHERE telegram_id = ?
  `).get(telegramId).total;
  actualizarProgresoMision(telegramId, 'mision_primer_kit', totalCompras);

  const usuarioActualizado = db.prepare('SELECT * FROM usuarios WHERE telegram_id = ?').get(telegramId);

  res.json({
    ok: true,
    bellotas: usuarioActualizado.bellotas,
    bellotasPorClic: usuarioActualizado.bellotas_por_clic
  });
});

module.exports = router;
