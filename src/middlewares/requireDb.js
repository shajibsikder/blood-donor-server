const { connectDB, isConnected } = require('../config/db');

// Routes that need MongoDB return a clear 503 JSON error instead of
// crashing when the database is not connected. It also retries the
// connection once per request, which helps after a temporary outage.
async function requireDb(req, res, next) {
  if (isConnected()) return next();
  await connectDB();
  if (isConnected()) return next();
  return res
    .status(503)
    .json({ message: 'Database is not connected. Please try again later.' });
}

module.exports = requireDb;
