require('dotenv').config();
const { connectDB, collections, closeDB } = require('../src/config/db');

// Usage: npm run make-admin -- user@example.com
// The user must register in the app first, then run this to make them admin.
async function makeAdmin() {
  const email = process.argv[2];
  if (!email) {
    console.error('Usage: npm run make-admin -- user@example.com');
    process.exit(1);
  }

  const db = await connectDB();
  if (!db) {
    console.error('❌ Cannot connect: check MONGODB_URI in your .env file.');
    process.exit(1);
  }

  const result = await collections().users.updateOne(
    { email },
    { $set: { role: 'admin', status: 'active', updatedAt: new Date() } }
  );

  if (result.matchedCount === 0) {
    console.error(`❌ No user found with email ${email}. Register in the app first.`);
    await closeDB();
    process.exit(1);
  }

  console.log(`✅ ${email} is now an admin (role: admin, status: active).`);
  await closeDB();
}

makeAdmin().catch(async (error) => {
  console.error('❌ Failed:', error.message);
  await closeDB();
  process.exit(1);
});
