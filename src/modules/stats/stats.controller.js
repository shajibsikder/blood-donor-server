const { collections } = require('../../config/db');
const { asyncHandler, serialize } = require('../../utils/helpers');

// GET /api/stats  (admin + volunteer)
const getStats = asyncHandler(async (req, res) => {
  const { users, donationRequests, funds } = collections();
  const [totalUsers, totalRequests, fundingTotals, recentRequests] =
    await Promise.all([
      users.countDocuments(),
      donationRequests.countDocuments(),
      funds
        .aggregate([
          { $match: { status: 'paid' } },
          { $group: { _id: null, total: { $sum: '$amount' } } },
        ])
        .toArray(),
      donationRequests.find().sort({ createdAt: -1 }).limit(5).toArray(),
    ]);

  res.json({
    totalUsers,
    totalFunding: fundingTotals.length ? fundingTotals[0].total : 0,
    totalRequests,
    recentRequests: recentRequests.map(serialize),
  });
});

// Builds the bucket labels (oldest first) for a chart range, in UTC so the
// labels match MongoDB's $dateToString grouping below.
// daily = last 7 days, weekly = last 8 weeks (Monday start), monthly = last 6 months.
function buildBuckets(range) {
  const now = new Date();
  const buckets = [];

  if (range === 'weekly') {
    const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    const daysSinceMonday = (new Date(today).getUTCDay() + 6) % 7;
    const thisMonday = today - daysSinceMonday * 86400000;
    for (let i = 7; i >= 0; i--) {
      const start = new Date(thisMonday - i * 7 * 86400000);
      buckets.push({ label: start.toISOString().slice(0, 10), start });
    }
    return { buckets, end: new Date(thisMonday + 7 * 86400000), format: '%Y-%m-%d' };
  }

  if (range === 'monthly') {
    for (let i = 5; i >= 0; i--) {
      const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
      buckets.push({ label: start.toISOString().slice(0, 7), start });
    }
    const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
    return { buckets, end, format: '%Y-%m' };
  }

  // daily
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  for (let i = 6; i >= 0; i--) {
    const start = new Date(today - i * 86400000);
    buckets.push({ label: start.toISOString().slice(0, 10), start });
  }
  return { buckets, end: new Date(today + 86400000), format: '%Y-%m-%d' };
}

// GET /api/stats/chart?range=daily|weekly|monthly  (admin + volunteer)
// Donation requests grouped by createdAt; empty buckets are filled with 0.
const getChart = asyncHandler(async (req, res) => {
  const range = req.query.range || 'daily';
  if (!['daily', 'weekly', 'monthly'].includes(range)) {
    return res
      .status(400)
      .json({ message: 'range must be daily, weekly or monthly.' });
  }

  const { buckets, end, format } = buildBuckets(range);
  const start = buckets[0].start;

  // For weekly, first truncate each date to its Monday, then format it.
  const groupDate =
    range === 'weekly'
      ? {
          $dateTrunc: { date: '$createdDate', unit: 'week', startOfWeek: 'monday' },
        }
      : '$createdDate';

  const rows = await collections()
    .donationRequests.aggregate([
      // createdAt is a Date in our data; $convert also accepts string dates.
      {
        $project: {
          createdDate: {
            $convert: { input: '$createdAt', to: 'date', onError: null, onNull: null },
          },
        },
      },
      { $match: { createdDate: { $gte: start, $lt: end } } },
      {
        $group: {
          _id: { $dateToString: { format, date: groupDate } },
          count: { $sum: 1 },
        },
      },
    ])
    .toArray();

  const counts = {};
  rows.forEach((row) => {
    counts[row._id] = row.count;
  });

  res.json({
    chart: buckets.map((bucket) => ({
      label: bucket.label,
      count: counts[bucket.label] || 0,
    })),
  });
});

module.exports = { getStats, getChart };
