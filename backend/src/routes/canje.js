const express = require('express');
const router = express.Router();
const {
  BELLOTAS_PARA_CANJE,
  TRON_POR_CANJE,
  solicitarCanje,
  procesarCanjePendiente,
  listarCanjesDeUsuario
} = require('../services/canjes');
const db = require('../db/database');

// GET /api/canje/info - Info general de las condiciones de canje + progreso del usuario
router.get('/info', (req, res) => {
  const telegramId = String(req.telegramUser.id);
  const usuario = db.prepare('SELECT bellotas FROM usuarios WHERE telegram_id = ?').get(telegramId);

  res.json({
    bellotasRequeridas: BELLOTAS_PARA_CANJE,
    tronPorCanje: TRON_POR_CANJE,
    bellotasActuales: usuario?.bellotas || 0,
    puedeCanjear: (usuario?.bellotas || 0) >= BELLOTAS_PARA_CANJE
  });
});

// POST /api/canje/solicitar - body: { wallet: string }
router.post('/solicitar', async (req, res) => {
  const telegramId = String(req.telegramUser.id);
  const { wallet } = req.body;

  const resultado = solicitarCanje(telegramId, wallet);
  if (!resultado.ok) {
    return res.status(400).json({ error: resultado.error });
  }

  // Guardamos la wallet usada como la wallet preferida del usuario
  db.prepare('UPDATE usuarios SET wallet_tron = ? WHERE telegram_id = ?').run(wallet, telegramId);

  // Procesamos el pago de forma asíncrona (no bloqueamos la respuesta al usuario).
  // En producción real, esto debería ir a una cola de trabajos (BullMQ, etc.)
  // en lugar de ejecutarse directamente, para poder reintentar si falla.
  procesarCanjePendiente(resultado.canjeId).catch(err => {
    console.error('Error procesando canje', resultado.canjeId, err);
  });

  res.json({
    ok: true,
    mensaje: 'Tu canje ha sido solicitado y está siendo procesado.',
    canjeId: resultado.canjeId
  });
});

// GET /api/canje/historial - Historial de canjes del usuario
router.get('/historial', (req, res) => {
  const telegramId = String(req.telegramUser.id);
  const canjes = listarCanjesDeUsuario(telegramId);
  res.json({ canjes });
});

module.exports = router;
