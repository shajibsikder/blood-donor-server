const jwt = require('jsonwebtoken');
const { collections } = require('../config/db');

// The Next.js client signs a JWT with { email } using the shared JWT_SECRET.
// This middleware verifies it and loads the full user from the `user`
// collection, so role/status always come from the database, not the token.
async function verifyJWT(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Unauthorized: no token provided.' });
    }

    if (!process.env.JWT_SECRET) {
      return res
        .status(500)
        .json({ message: 'Server is not configured: JWT_SECRET is missing.' });
    }

    const token = authHeader.split(' ')[1];
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (error) {
      return res.status(401).json({ message: 'Unauthorized: invalid or expired token.' });
    }

    if (!decoded.email) {
      return res.status(401).json({ message: 'Unauthorized: token has no email.' });
    }

    const user = await collections().users.findOne({ email: decoded.email });
    if (!user) {
      return res.status(401).json({ message: 'Unauthorized: user not found.' });
    }

    req.dbUser = {
      id: user._id.toString(),
      _id: user._id,
      name: user.name || '',
      email: user.email,
      image: user.image || '',
      role: user.role || 'donor',
      status: user.status || 'active',
      bloodGroup: user.bloodGroup || '',
      district: user.district || '',
      upazila: user.upazila || '',
      createdAt: user.createdAt || null,
    };
    next();
  } catch (error) {
    next(error);
  }
}

module.exports = verifyJWT;
