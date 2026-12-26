const { collections } = require('../../config/db');
const { asyncHandler, serialize } = require('../../utils/helpers');

// GET /api/funds  (logged-in) — paid funds only, newest first, plus total.
const listFunds = asyncHandler(async (req, res) => {
  const fundsCollection = collections().funds;
  const [funds, totals] = await Promise.all([
    fundsCollection
      .find({ status: 'paid' })
      .sort({ paidAt: -1, createdAt: -1 })
      .toArray(),
    fundsCollection
      .aggregate([
        { $match: { status: 'paid' } },
        { $group: { _id: null, totalAmount: { $sum: '$amount' } } },
      ])
      .toArray(),
  ]);

  res.json({
    funds: funds.map((fund) => ({
      ...serialize(fund),
      name: fund.name || '',
      amount: fund.amount,
      createdAt: fund.createdAt || null,
      paidAt: fund.paidAt || fund.createdAt || null,
    })),
    totalAmount: totals.length ? totals[0].totalAmount : 0,
  });
});

module.exports = { listFunds };
