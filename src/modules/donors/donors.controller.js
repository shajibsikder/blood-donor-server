const { collections } = require('../../config/db');
const { asyncHandler, escapeRegex } = require('../../utils/helpers');

const searchDonors = asyncHandler(async (req, res) => {
  const { bloodGroup, district, upazila } = req.query;
  if (!bloodGroup && !district && !upazila) {
    return res.json({ donors: [] });
  }

  const filter = { status: 'active' };
  const exact = (value) => ({ $regex: `^${escapeRegex(value.trim())}$`, $options: 'i' });
  if (bloodGroup) filter.bloodGroup = exact(bloodGroup);
  if (district) filter.district = exact(district);
  if (upazila) filter.upazila = exact(upazila);

  const donors = await collections()
    .users.find(filter)
    .sort({ name: 1 })
    .limit(50)
    .toArray();

  res.json({
    donors: donors.map((donor) => ({
      id: donor._id.toString(),
      name: donor.name || '',
      email: donor.email || '',
      image: donor.image || '',
      bloodGroup: donor.bloodGroup || '',
      district: donor.district || '',
      upazila: donor.upazila || '',
      status: donor.status || 'active',
    })),
  });
});

module.exports = { searchDonors };
