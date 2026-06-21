require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const { authTelegram } = require('./middleware/authTelegram');
const { limpiarLogsAntiguos } = require('./services/anticheat');

const usuarioRoutes = require('./routes/usuario');
const misionesRoutes = require('./routes/misiones');
const tiendaRoutes = require('./routes/tienda');
const canjeRoutes = require('./routes/canje');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(helmet());
app.use(cors({
  origin: process.env.WEBAPP_URL || '*'
}));
app.use(express.json());

// Rate limiting general para evitar abuso de la API
const limiteGeneral = rateLimit({
  windowMs: 60 * 1000,
  max: 600, // 600 peticiones por minuto por IP (suficiente para clics rápidos legítimos)
  standardHeaders: true,
  legacyHeaders: false
});
app.use('/api', limiteGeneral);

app.get('/health', (req, res) => res.json({ ok: true, app: 'Chaparro de la Vega' }));

// Todas las rutas /api/* requieren autenticación válida de Telegram
app.use('/api/usuario', authTelegram, usuarioRoutes);
app.use('/api/misiones', authTelegram, misionesRoutes);
app.use('/api/tienda', authTelegram, tiendaRoutes);
app.use('/api/canje', authTelegram, canjeRoutes);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Error interno del servidor' });
});

app.listen(PORT, () => {
  console.log(`🌳 Servidor del Chaparro de la Vega escuchando en puerto ${PORT}`);
});

// Limpieza periódica del log de clics cada 6 horas
setInterval(limpiarLogsAntiguos, 6 * 60 * 60 * 1000);
