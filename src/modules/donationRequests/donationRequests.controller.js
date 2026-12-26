const { ObjectId } = require('mongodb');
const { collections } = require('../../config/db');
const {
  BLOOD_GROUPS,
  REQUEST_STATUSES,
  asyncHandler,
  parsePagination,
  serialize,
  isValidObjectId,
} = require('../../utils/helpers');

const EDITABLE_FIELDS = [
  'recipientName',
  'recipientDistrict',
  'recipientUpazila',
  'hospitalName',
  'fullAddress',
  'bloodGroup',
  'donationDate',
  'donationTime',
  'requestMessage',
];

// Validates the editable fields. With requireAll=true every field is required.
function validateRequestFields(body, requireAll) {
  const data = {};
  for (const field of EDITABLE_FIELDS) {
    const value = body ? body[field] : undefined;
    if (value === undefined || value === null || String(value).trim() === '') {
      if (requireAll) return { error: `${field} is required.` };
      continue;
    }
    data[field] = String(value).trim();
  }
  if (data.bloodGroup && !BLOOD_GROUPS.includes(data.bloodGroup)) {
    return { error: 'Invalid blood group.' };
  }
  if (data.donationDate && !/^\d{4}-\d{2}-\d{2}$/.test(data.donationDate)) {
    return { error: 'donationDate must be in YYYY-MM-DD format.' };
  }
  if (data.donationTime && !/^([01]\d|2[0-3]):[0-5]\d$/.test(data.donationTime)) {
    return { error: 'donationTime must be in HH:mm format.' };
  }
  return { data };
}

// Shared paginated list response: { requests, total, page, totalPages }
async function sendRequestList(req, res, filter, defaultLimit = 10) {
  const { page, limit, skip } = parsePagination(req, defaultLimit);
  const requestsCollection = collections().donationRequests;
  const [requests, total] = await Promise.all([
    requestsCollection
      .find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray(),
    requestsCollection.countDocuments(filter),
  ]);
  res.json({
    requests: requests.map(serialize),
    total,
    page,
    totalPages: Math.max(Math.ceil(total / limit), 1),
  });
}

// GET /api/donation-requests/pending?page=1&limit=9  (public)
const listPendingRequests = asyncHandler(async (req, res) => {
  await sendRequestList(req, res, { donationStatus: 'pending' }, 9);
});

// GET /api/donation-requests/my?status&page&limit  (own requests)
const listMyRequests = asyncHandler(async (req, res) => {
  const filter = { requesterEmail: req.dbUser.email };
  if (req.query.status) {
    if (!REQUEST_STATUSES.includes(req.query.status)) {
      return res.status(400).json({ message: 'Invalid status filter.' });
    }
    filter.donationStatus = req.query.status;
  }
  await sendRequestList(req, res, filter);
});

// GET /api/donation-requests/recent  (max 3 own newest, for the dashboard)
const listRecentMyRequests = asyncHandler(async (req, res) => {
  const requests = await collections()
    .donationRequests.find({ requesterEmail: req.dbUser.email })
    .sort({ createdAt: -1 })
    .limit(3)
    .toArray();
  res.json({ requests: requests.map(serialize) });
});

// GET /api/donation-requests?status&page&limit  (admin + volunteer)
const listAllRequests = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status) {
    if (!REQUEST_STATUSES.includes(req.query.status)) {
      return res.status(400).json({ message: 'Invalid status filter.' });
    }
    filter.donationStatus = req.query.status;
  }
  await sendRequestList(req, res, filter);
});

// POST /api/donation-requests  (blocked users cannot create requests)
const createRequest = asyncHandler(async (req, res) => {
  if (req.dbUser.status === 'blocked') {
    return res
      .status(403)
      .json({ message: 'Your account is blocked. You cannot create a donation request.' });
  }

  const { data, error } = validateRequestFields(req.body, true);
  if (error) return res.status(400).json({ message: error });

  const now = new Date();
  const request = {
    requesterName: req.dbUser.name,
    requesterEmail: req.dbUser.email,
    ...data,
    donationStatus: 'pending', // always forced, whatever the client sends
    donorName: '',
    donorEmail: '',
    createdAt: now,
    updatedAt: now,
  };

  const result = await collections().donationRequests.insertOne(request);
  res.status(201).json({ request: serialize({ _id: result.insertedId, ...request }) });
});

// Finds a request by id, or sends 400/404 and returns null.
async function findRequestOr404(req, res) {
  if (!isValidObjectId(req.params.id)) {
    res.status(400).json({ message: 'Invalid donation request id.' });
    return null;
  }
  const request = await collections().donationRequests.findOne({
    _id: new ObjectId(req.params.id),
  });
  if (!request) {
    res.status(404).json({ message: 'Donation request not found.' });
    return null;
  }
  return request;
}

// GET /api/donation-requests/:id  (any logged-in user)
const getRequestById = asyncHandler(async (req, res) => {
  const request = await findRequestOr404(req, res);
  if (!request) return;
  res.json({ request: serialize(request) });
});

// PATCH /api/donation-requests/:id  (owner or admin; volunteers cannot edit)
const updateRequest = asyncHandler(async (req, res) => {
  const request = await findRequestOr404(req, res);
  if (!request) return;

  const isOwner = request.requesterEmail === req.dbUser.email;
  if (req.dbUser.role === 'volunteer' || (!isOwner && req.dbUser.role !== 'admin')) {
    return res
      .status(403)
      .json({ message: 'Forbidden: only the owner or an admin can edit this request.' });
  }

  const { data, error } = validateRequestFields(req.body, false);
  if (error) return res.status(400).json({ message: error });
  if (Object.keys(data).length === 0) {
    return res.status(400).json({ message: 'Nothing to update.' });
  }

  const updated = await collections().donationRequests.findOneAndUpdate(
    { _id: request._id },
    { $set: { ...data, updatedAt: new Date() } },
    { returnDocument: 'after' }
  );
  res.json({ request: serialize(updated) });
});

// PATCH /api/donation-requests/:id/status { status }
// Owner, admin or volunteer. done/canceled only from inprogress;
// pending -> canceled is allowed for the owner or an admin.
const updateRequestStatus = asyncHandler(async (req, res) => {
  const { status } = req.body || {};
  if (!REQUEST_STATUSES.includes(status)) {
    return res
      .status(400)
      .json({ message: 'Status must be pending, inprogress, done or canceled.' });
  }

  const request = await findRequestOr404(req, res);
  if (!request) return;

  const isOwner = request.requesterEmail === req.dbUser.email;
  const isAdmin = req.dbUser.role === 'admin';
  const isVolunteer = req.dbUser.role === 'volunteer';
  if (!isOwner && !isAdmin && !isVolunteer) {
    return res
      .status(403)
      .json({ message: 'Forbidden: you cannot change the status of this request.' });
  }

  const from = request.donationStatus;
  const allowed =
    (from === 'inprogress' && (status === 'done' || status === 'canceled')) ||
    (from === 'pending' && status === 'canceled' && (isOwner || isAdmin));
  if (!allowed) {
    return res.status(400).json({
      message: `Cannot change status from ${from} to ${status}.`,
    });
  }

  const updated = await collections().donationRequests.findOneAndUpdate(
    { _id: request._id },
    { $set: { donationStatus: status, updatedAt: new Date() } },
    { returnDocument: 'after' }
  );
  res.json({ request: serialize(updated) });
});

// DELETE /api/donation-requests/:id  (owner or admin; volunteers cannot delete)
const deleteRequest = asyncHandler(async (req, res) => {
  const request = await findRequestOr404(req, res);
  if (!request) return;

  const isOwner = request.requesterEmail === req.dbUser.email;
  if (req.dbUser.role === 'volunteer' || (!isOwner && req.dbUser.role !== 'admin')) {
    return res
      .status(403)
      .json({ message: 'Forbidden: only the owner or an admin can delete this request.' });
  }

  await collections().donationRequests.deleteOne({ _id: request._id });
  res.json({ ok: true, message: 'Donation request deleted.' });
});

// POST /api/donation-requests/:id/donate
// Any active logged-in user can confirm donation on a pending request.
const donateToRequest = asyncHandler(async (req, res) => {
  if (req.dbUser.status === 'blocked') {
    return res
      .status(403)
      .json({ message: 'Your account is blocked. You cannot donate.' });
  }
  if (!isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid donation request id.' });
  }

  // Atomic update: only succeeds while the request is still pending,
  // so two donors cannot confirm the same request at the same time.
  const updated = await collections().donationRequests.findOneAndUpdate(
    { _id: new ObjectId(req.params.id), donationStatus: 'pending' },
    {
      $set: {
        donationStatus: 'inprogress',
        donorName: req.dbUser.name,
        donorEmail: req.dbUser.email,
        updatedAt: new Date(),
      },
    },
    { returnDocument: 'after' }
  );

  if (!updated) {
    const exists = await collections().donationRequests.findOne({
      _id: new ObjectId(req.params.id),
    });
    if (!exists) {
      return res.status(404).json({ message: 'Donation request not found.' });
    }
    return res
      .status(400)
      .json({ message: 'This request is no longer pending, so you cannot donate to it.' });
  }

  res.json({ request: serialize(updated) });
});

module.exports = {
  listPendingRequests,
  listMyRequests,
  listRecentMyRequests,
  listAllRequests,
  createRequest,
  getRequestById,
  updateRequest,
  updateRequestStatus,
  deleteRequest,
  donateToRequest,
};
