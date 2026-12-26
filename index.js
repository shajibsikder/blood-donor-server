require('dotenv').config();
const app = require('./src/app');
const { connectDB } = require('./src/config/db');

const PORT = process.env.PORT || 5000;

// Start even if the database is down; those routes return 503.
async function startServer() {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`🚀 RoktoSetu server is running on port ${PORT}`);
  });
}

startServer();

module.exports = app;
