const crypto = require('crypto');

/**
 * Valida el `initData` que envía el Telegram WebApp SDK desde el frontend.
 * Esto evita que cualquiera llame a la API simulando ser otro usuario.
 *
 * Doc oficial: https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
 */
function validarInitData(initData, botToken) {
  if (!initData) return null;

  const urlParams = new URLSearchParams(initData);
  const hash = urlParams.get('hash');
  if (!hash) return null;

  urlParams.delete('hash');

  // Construir el data-check-string ordenando alfabéticamente
  const pares = [];
  for (const [key, value] of urlParams.entries()) {
    pares.push(`${key}=${value}`);
  }
  pares.sort();
  const dataCheckString = pares.join('\n');

  // secret_key = HMAC_SHA256(bot_token, "WebAppData")
  const secretKey = crypto
    .createHmac('sha256', 'WebAppData')
    .update(botToken)
    .digest();

  const hashCalculado = crypto
    .createHmac('sha256', secretKey)
    .update(dataCheckString)
    .digest('hex');

  if (hashCalculado !== hash) {
    return null; // firma inválida -> posible falsificación
  }

  // Verificar que no sea muy antiguo (protección anti-replay, 24h)
  const authDate = parseInt(urlParams.get('auth_date'), 10);
  const ahora = Math.floor(Date.now() / 1000);
  if (ahora - authDate > 86400) {
    return null; // sesión expirada
  }

  const userRaw = urlParams.get('user');
  if (!userRaw) return null;

  try {
    const user = JSON.parse(userRaw);
    return user; // { id, first_name, username, ... }
  } catch {
    return null;
  }
}

/**
 * Middleware de Express. Espera el header: Authorization: tma <initData>
 * (Es la convención recomendada por Telegram para Mini Apps)
 */
function authTelegram(req, res, next) {
  const authHeader = req.headers['authorization'] || '';
  const initData = authHeader.startsWith('tma ')
    ? authHeader.slice(4)
    : null;

  if (!initData) {
    return res.status(401).json({ error: 'Falta autenticación de Telegram (header Authorization: tma ...)' });
  }

  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const user = validarInitData(initData, botToken);

  if (!user) {
    return res.status(401).json({ error: 'Autenticación de Telegram inválida o expirada' });
  }

  req.telegramUser = user;
  next();
}

module.exports = { authTelegram, validarInitData };
