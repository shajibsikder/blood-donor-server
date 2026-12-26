const express = require('express');
const cors = require('cors');
const requireDb = require('./middlewares/requireDb');
const usersRoutes = require('./modules/users/users.routes');
const donorsRoutes = require('./modules/donors/donors.routes');
const donationRequestsRoutes = require('./modules/donationRequests/donationRequests.routes');
const fundsRoutes = require('./modules/funds/funds.routes');
const statsRoutes = require('./modules/stats/stats.routes');
const paymentRoutes = require('./modules/payment/payment.routes');
const contactRoutes = require('./modules/contact/contact.routes');

const app = express();

// Other origins get no CORS headers, so SSLCommerz callbacks still work.
const allowedOrigins = [
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  ...(process.env.CLIENT_URL || '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean),
];

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin.replace(/\/+$/, ''))) {
        callback(null, true);
      } else {
        callback(null, false);
      }
    },
    credentials: true,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/', (req, res) => {
  res.json({ ok: true, message: 'RoktoSetu server is running.' });
});

app.get('/api/health', (req, res) => {
  res.json({ ok: true, message: 'RoktoSetu server is healthy.' });
});

app.use('/api', requireDb);

app.use('/api/users', usersRoutes);
app.use('/api/donors', donorsRoutes);
app.use('/api/donation-requests', donationRequestsRoutes);
app.use('/api/funds', fundsRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/payment', paymentRoutes);
app.use('/api/contact', contactRoutes);

app.use((req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
});

// eslint-disable-next-line no-unused-vars
app.use((error, req, res, next) => {
  console.error(error);
  const statusCode = error.statusCode || (error.type === 'entity.parse.failed' ? 400 : 500);
  res.status(statusCode).json({
    message:
      statusCode === 400 && error.type === 'entity.parse.failed'
        ? 'Invalid JSON in request body.'
        : error.message || 'Something went wrong on the server.',
  });
});

module.exports = app;
