// Small shared helpers used by the controllers.

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const USER_ROLES = ['donor', 'admin', 'volunteer'];
const USER_STATUSES = ['active', 'blocked'];
const REQUEST_STATUSES = ['pending', 'inprogress', 'done', 'canceled'];

// Wraps an async controller so errors reach the error handler in app.js.
function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

// page defaults to 1, limit defaults to 10 and is capped at 50.
function parsePagination(req, defaultLimit = 10) {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(
    Math.max(parseInt(req.query.limit, 10) || defaultLimit, 1),
    50
  );
  return { page, limit, skip: (page - 1) * limit };
}

// MongoDB documents use _id; the client also gets a plain `id` string.
function serialize(doc) {
  if (!doc) return doc;
  const { _id, ...rest } = doc;
  return { id: _id.toString(), _id: _id.toString(), ...rest };
}

// Only the user fields the client needs (never password/session data).
function serializeUser(user) {
  if (!user) return user;
  return {
    id: user._id.toString(),
    name: user.name || '',
    email: user.email || '',
    image: user.image || '',
    role: user.role || 'donor',
    status: user.status || 'active',
    bloodGroup: user.bloodGroup || '',
    district: user.district || '',
    upazila: user.upazila || '',
    createdAt: user.createdAt || null,
  };
}

function isValidObjectId(id) {
  return typeof id === 'string' && /^[0-9a-fA-F]{24}$/.test(id);
}

// Escape user input before using it inside a RegExp (e.g. "A+" blood group).
function escapeRegex(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = {
  BLOOD_GROUPS,
  USER_ROLES,
  USER_STATUSES,
  REQUEST_STATUSES,
  asyncHandler,
  parsePagination,
  serialize,
  serializeUser,
  isValidObjectId,
  escapeRegex,
};
