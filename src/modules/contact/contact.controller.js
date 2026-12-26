const { collections } = require('../../config/db');
const { asyncHandler } = require('../../utils/helpers');

// POST /api/contact { name, email, message }  (public)
const createContactMessage = asyncHandler(async (req, res) => {
  const { name, email, message } = req.body || {};
  if (!name || !String(name).trim()) {
    return res.status(400).json({ message: 'Name is required.' });
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim())) {
    return res.status(400).json({ message: 'A valid email is required.' });
  }
  if (!message || !String(message).trim()) {
    return res.status(400).json({ message: 'Message is required.' });
  }

  await collections().contactMessages.insertOne({
    name: String(name).trim(),
    email: String(email).trim(),
    message: String(message).trim(),
    createdAt: new Date(),
  });

  res.status(201).json({ ok: true, message: 'Message sent successfully.' });
});

module.exports = { createContactMessage };
