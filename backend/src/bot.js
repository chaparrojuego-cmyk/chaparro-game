/**
 * Bot mínimo de Telegram para El Chaparro de la Vega.
 *
 * Se encarga de:
 *  - Responder /start con un botón que abre la Mini App
 *  - (Opcional) Recibir pagos con Telegram Stars para los kits de la tienda
 *
 * Esto se ejecuta como un PROCESO SEPARADO del servidor Express (server.js).
 * Puedes correr ambos con un gestor de procesos como pm2, o en contenedores
 * separados.
 */

require('dotenv').config();
const TelegramBot = require('node-telegram-bot-api');

const token = process.env.TELEGRAM_BOT_TOKEN;
const webAppUrl = process.env.WEBAPP_URL;

if (!token) {
  console.error('❌ Falta TELEGRAM_BOT_TOKEN en el archivo .env');
  process.exit(1);
}

const bot = new TelegramBot(token, { polling: true });

bot.onText(/\/start/, (msg) => {
  const chatId = msg.chat.id;

  bot.sendMessage(chatId,
    '🌳 *El Chaparro de la Vega*\n\n' +
    'Una encina de 400 años en Coripe (Sevilla), Monumento Natural y Árbol del Año 2024 en España.\n\n' +
    'Toca la pantalla para devolverle savia, cumple misiones y consigue TRON real al llegar a 100.000 bellotas.',
    {
      parse_mode: 'Markdown',
      reply_markup: {
        inline_keyboard: [[
          { text: '🌳 Abrir el Chaparro', web_app: { url: webAppUrl } }
        ]]
      }
    }
  );
});

/**
 * ====================================================================
 * PAGOS CON TELEGRAM STARS (opcional, para el método de pago "stars"
 * de la tienda). Descomenta y completa cuando lo necesites.
 * Documentación: https://core.telegram.org/bots/payments
 * ====================================================================
 */
// bot.on('pre_checkout_query', (query) => {
//   bot.answerPreCheckoutQuery(query.id, true);
// });
//
// bot.on('message', (msg) => {
//   if (msg.successful_payment) {
//     // Aquí confirmas en tu base de datos que el pago se completó
//     // y entonces aplicas el efecto del kit comprado.
//   }
// });

console.log('🤖 Bot de Telegram del Chaparro de la Vega escuchando…');
