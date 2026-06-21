const express = require('express');
const router = express.Router();
const db = require('../db/database');
const { obtenerOCrearUsuario, aplicarClics } = require('../services/usuarios');
const { validarLoteDeClics, registrarClics } = require('../services/anticheat');
const { revisarMisionesPorClics } = require('../services/misiones');

// GET /api/usuario/perfil - Devuelve el estado actual del jugador
router.get('/perfil', (req, res) => {
  const usuario = obtenerOCrearUsuario(req.telegramUser);
  res.json({
    telegramId: usuario.telegram_id,
    username: usuario.username,
    nombre: usuario.nombre,
    bellotas: usuario.bellotas,
    bellotasTotales: usuario.bellotas_totales,
    bellotasPorClic: usuario.bellotas_por_clic,
    walletTron: usuario.wallet_tron
  });
});

// POST /api/usuario/clic - Registra un lote de clics del usuario
// body: { cantidad: number }  (cantidad de toques desde el último envío, normalmente 1-10)
router.post('/clic', (req, res) => {
  const telegramId = String(req.telegramUser.id);
  const cantidad = parseInt(req.body.cantidad, 10);

  const usuario = obtenerOCrearUsuario(req.telegramUser);
  if (usuario.baneado) {
    return res.status(403).json({ error: 'Cuenta suspendida' });
  }

  const validacion = validarLoteDeClics(telegramId, cantidad);
  if (!validacion.permitido) {
    return res.status(429).json({ error: validacion.motivo });
  }

  registrarClics(telegramId, cantidad);
  const bellotasGanadas = aplicarClics(telegramId, cantidad);

  const usuarioActualizado = db.prepare('SELECT * FROM usuarios WHERE telegram_id = ?').get(telegramId);

  // Calcular bellotas ganadas hoy (para misiones diarias)
  const hoy = db.prepare(`
    SELECT COALESCE(SUM(cantidad), 0) as total
    FROM clics_log
    WHERE telegram_id = ? AND date(creado_en) = date('now')
  `).get(telegramId);

  revisarMisionesPorClics(telegramId, usuarioActualizado.bellotas_totales, hoy.total);

  res.json({
    bellotasGanadas,
    bellotas: usuarioActualizado.bellotas,
    bellotasTotales: usuarioActualizado.bellotas_totales
  });
});

// POST /api/usuario/wallet - Guarda/actualiza la wallet TRON del usuario
router.post('/wallet', (req, res) => {
  const telegramId = String(req.telegramUser.id);
  const { wallet } = req.body;

  const { formatoWalletTronValido } = require('../services/canjes');
  if (!formatoWalletTronValido(wallet)) {
    return res.status(400).json({ error: 'Formato de wallet TRON inválido' });
  }

  db.prepare('UPDATE usuarios SET wallet_tron = ? WHERE telegram_id = ?').run(wallet, telegramId);
  res.json({ ok: true });
});

module.exports = router;
