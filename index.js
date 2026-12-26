require('dotenv').config();
const app = require('./src/app');
const { connectDB } = require('./src/config/db');

const PORT = process.env.PORT || 5000;

// Connect to MongoDB first, then start listening. If the database is
// unreachable we still start: /api/health responds and database routes
// return a clear 503 JSON error instead of crashing.
async function startServer() {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`🚀 RoktoSetu server is running on port ${PORT}`);
  });
}

startServer();

module.exports = app;
