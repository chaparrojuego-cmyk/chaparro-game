const express = require('express');
const router = express.Router();
const { listarMisionesConProgreso, reclamarRecompensaMision } = require('../services/misiones');

// GET /api/misiones - Lista todas las misiones con el progreso del usuario
router.get('/', (req, res) => {
  const telegramId = String(req.telegramUser.id);
  const misiones = listarMisionesConProgreso(telegramId);
  res.json({ misiones });
});

// POST /api/misiones/:id/reclamar - Reclama la recompensa de una misión completada
router.post('/:id/reclamar', (req, res) => {
  const telegramId = String(req.telegramUser.id);
  const misionId = req.params.id;

  const resultado = reclamarRecompensaMision(telegramId, misionId);
  if (!resultado.ok) {
    return res.status(400).json({ error: resultado.error });
  }

  res.json({ ok: true, recompensa: resultado.recompensa });
});

module.exports = router;
