
const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const USER_ROLES = ['donor', 'admin', 'volunteer'];
const USER_STATUSES = ['active', 'blocked'];
const REQUEST_STATUSES = ['pending', 'inprogress', 'done', 'canceled'];

function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

function parsePagination(req, defaultLimit = 10) {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(
    Math.max(parseInt(req.query.limit, 10) || defaultLimit, 1),
    50
  );
  return { page, limit, skip: (page - 1) * limit };
}

function serialize(doc) {
  if (!doc) return doc;
  const { _id, ...rest } = doc;
  return { id: _id.toString(), _id: _id.toString(), ...rest };
}

// Only safe user fields, never password or session data.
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

// Escape input before using it in a RegExp, e.g. the A+ blood group.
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
