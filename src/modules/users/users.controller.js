const { ObjectId } = require('mongodb');
const { collections } = require('../../config/db');
const {
  BLOOD_GROUPS,
  USER_ROLES,
  USER_STATUSES,
  asyncHandler,
  parsePagination,
  serializeUser,
  isValidObjectId,
} = require('../../utils/helpers');

// GET /api/users/me
const getMe = asyncHandler(async (req, res) => {
  const user = await collections().users.findOne({ _id: req.dbUser._id });
  if (!user) return res.status(404).json({ message: 'User not found.' });
  res.json({ user: serializeUser(user) });
});

// PATCH /api/users/me  (email, role and status cannot be changed here)
const updateMe = asyncHandler(async (req, res) => {
  const { name, bloodGroup, district, upazila, image } = req.body || {};
  const updates = {};

  if (name !== undefined) {
    if (typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ message: 'Name cannot be empty.' });
    }
    updates.name = name.trim();
  }
  if (bloodGroup !== undefined) {
    if (bloodGroup && !BLOOD_GROUPS.includes(bloodGroup)) {
      return res.status(400).json({ message: 'Invalid blood group.' });
    }
    updates.bloodGroup = bloodGroup;
  }
  if (district !== undefined) updates.district = String(district).trim();
  if (upazila !== undefined) updates.upazila = String(upazila).trim();
  if (image !== undefined) updates.image = String(image).trim();

  if (Object.keys(updates).length === 0) {
    return res.status(400).json({ message: 'Nothing to update.' });
  }
  updates.updatedAt = new Date();

  const user = await collections().users.findOneAndUpdate(
    { _id: req.dbUser._id },
    { $set: updates },
    { returnDocument: 'after' }
  );
  res.json({ user: serializeUser(user) });
});

// GET /api/users?status=active|blocked&page&limit  (admin only)
const listUsers = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = {};
  if (status) {
    if (!USER_STATUSES.includes(status)) {
      return res.status(400).json({ message: 'Invalid status filter.' });
    }
    filter.status = status;
  }

  const { page, limit, skip } = parsePagination(req);
  const usersCollection = collections().users;
  const [users, total] = await Promise.all([
    usersCollection
      .find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray(),
    usersCollection.countDocuments(filter),
  ]);

  res.json({
    users: users.map(serializeUser),
    total,
    page,
    totalPages: Math.max(Math.ceil(total / limit), 1),
  });
});

// PATCH /api/users/:id/status { status }  (admin only, cannot block self)
const updateUserStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status } = req.body || {};
  if (!isValidObjectId(id)) {
    return res.status(400).json({ message: 'Invalid user id.' });
  }
  if (!USER_STATUSES.includes(status)) {
    return res.status(400).json({ message: 'Status must be active or blocked.' });
  }
  if (id === req.dbUser.id && status === 'blocked') {
    return res.status(403).json({ message: 'You cannot block yourself.' });
  }

  const user = await collections().users.findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $set: { status, updatedAt: new Date() } },
    { returnDocument: 'after' }
  );
  if (!user) return res.status(404).json({ message: 'User not found.' });
  res.json({ user: serializeUser(user) });
});

// PATCH /api/users/:id/role { role }  (admin only, cannot change own role)
const updateUserRole = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { role } = req.body || {};
  if (!isValidObjectId(id)) {
    return res.status(400).json({ message: 'Invalid user id.' });
  }
  if (!USER_ROLES.includes(role)) {
    return res
      .status(400)
      .json({ message: 'Role must be donor, admin or volunteer.' });
  }
  if (id === req.dbUser.id) {
    return res.status(403).json({ message: 'You cannot change your own role.' });
  }

  const user = await collections().users.findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $set: { role, updatedAt: new Date() } },
    { returnDocument: 'after' }
  );
  if (!user) return res.status(404).json({ message: 'User not found.' });
  res.json({ user: serializeUser(user) });
});

module.exports = { getMe, updateMe, listUsers, updateUserStatus, updateUserRole };
