const db = require('../db/database');

const BELLOTAS_PARA_CANJE = parseInt(process.env.BELLOTAS_PARA_CANJE || '100000', 10);
const TRON_POR_CANJE = parseFloat(process.env.TRON_POR_CANJE || '0.05');

/**
 * Validación básica de formato de dirección TRON (empieza por 'T', 34 caracteres base58).
 * Esto NO verifica que la wallet exista en la red, solo el formato.
 */
function formatoWalletTronValido(wallet) {
  return typeof wallet === 'string' && /^T[a-zA-Z0-9]{33}$/.test(wallet);
}

function solicitarCanje(telegramId, walletDestino) {
  if (!formatoWalletTronValido(walletDestino)) {
    return { ok: false, error: 'La dirección de wallet TRON no tiene un formato válido' };
  }

  const usuario = db.prepare('SELECT * FROM usuarios WHERE telegram_id = ?').get(telegramId);
  if (!usuario) return { ok: false, error: 'Usuario no encontrado' };

  if (usuario.baneado) {
    return { ok: false, error: 'Cuenta suspendida' };
  }

  if (usuario.bellotas < BELLOTAS_PARA_CANJE) {
    return {
      ok: false,
      error: `Necesitas ${BELLOTAS_PARA_CANJE} bellotas para canjear. Tienes ${usuario.bellotas}.`
    };
  }

  // Evitar doble-gasto: descontamos las bellotas y creamos el registro de canje
  // dentro de una transacción atómica.
  const resultado = db.transaction(() => {
    db.prepare(`
      UPDATE usuarios SET bellotas = bellotas - ? WHERE telegram_id = ?
    `).run(BELLOTAS_PARA_CANJE, telegramId);

    const insert = db.prepare(`
      INSERT INTO canjes (telegram_id, wallet_destino, bellotas_usadas, monto_tron, estado)
      VALUES (?, ?, ?, ?, 'pendiente')
    `).run(telegramId, walletDestino, BELLOTAS_PARA_CANJE, TRON_POR_CANJE);

    return insert.lastInsertRowid;
  })();

  return { ok: true, canjeId: resultado };
}

/**
 * =========================================================================
 * PUNTO DE INTEGRACIÓN CON TU BACKEND/WALLET DE PAGOS TRON
 * =========================================================================
 * Esta función NO firma ni envía transacciones TRON directamente.
 * Llama a tu propio servicio de pagos (el que ya tienes montado) para que
 * sea ÉL quien firme y envíe la transacción con tu clave privada/wallet.
 *
 * Sustituye la URL y el payload según la API real de tu backend de pagos.
 * =========================================================================
 */
async function procesarCanjePendiente(canjeId) {
  const canje = db.prepare('SELECT * FROM canjes WHERE id = ?').get(canjeId);
  if (!canje || canje.estado !== 'pendiente') return;

  db.prepare(`UPDATE canjes SET estado = 'procesando' WHERE id = ?`).run(canjeId);

  try {
    const respuesta = await fetch(process.env.TRON_PAYOUT_SERVICE_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.TRON_PAYOUT_SERVICE_API_KEY}`
      },
      body: JSON.stringify({
        destino: canje.wallet_destino,
        monto: canje.monto_tron,
        referencia: `canje_${canje.id}_usuario_${canje.telegram_id}`
      })
    });

    if (!respuesta.ok) {
      throw new Error(`El servicio de pagos respondió ${respuesta.status}`);
    }

    const data = await respuesta.json();
    // Se asume que tu backend de pagos devuelve algo como { txHash: "..." }
    // Ajusta esto al contrato real de tu API.

    db.prepare(`
      UPDATE canjes SET estado = 'completado', tx_hash = ?, resuelto_en = datetime('now')
      WHERE id = ?
    `).run(data.txHash || null, canjeId);

    return { ok: true, txHash: data.txHash };
  } catch (err) {
    db.prepare(`
      UPDATE canjes SET estado = 'fallido', error_mensaje = ?, resuelto_en = datetime('now')
      WHERE id = ?
    `).run(String(err.message || err), canjeId);

    // Importante: devolvemos las bellotas al usuario si el pago falló,
    // para no quitarle bellotas sin haberle pagado.
    db.prepare(`
      UPDATE usuarios SET bellotas = bellotas + ? WHERE telegram_id = ?
    `).run(canje.bellotas_usadas, canje.telegram_id);

    return { ok: false, error: String(err.message || err) };
  }
}

function listarCanjesDeUsuario(telegramId) {
  return db.prepare(`
    SELECT * FROM canjes WHERE telegram_id = ? ORDER BY creado_en DESC
  `).all(telegramId);
}

module.exports = {
  BELLOTAS_PARA_CANJE,
  TRON_POR_CANJE,
  solicitarCanje,
  procesarCanjePendiente,
  listarCanjesDeUsuario,
  formatoWalletTronValido
};
