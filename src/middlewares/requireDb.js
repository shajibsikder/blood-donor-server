const { connectDB, isConnected } = require('../config/db');

// Return 503 instead of crashing when the database is down.
async function requireDb(req, res, next) {
  if (isConnected()) return next();
  await connectDB();
  if (isConnected()) return next();
  return res
    .status(503)
    .json({ message: 'Database is not connected. Please try again later.' });
}

module.exports = requireDb;
