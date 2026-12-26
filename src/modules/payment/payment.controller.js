const crypto = require('crypto');
const { collections } = require('../../config/db');
const { asyncHandler } = require('../../utils/helpers');

// SSLCommerz sandbox by default; set SSLCOMMERZ_IS_LIVE=true for live payments.
function sslcommerzBaseUrl() {
  return process.env.SSLCOMMERZ_IS_LIVE === 'true'
    ? 'https://securepay.sslcommerz.com'
    : 'https://sandbox.sslcommerz.com';
}

function clientUrl() {
  // CLIENT_URL may list several origins for CORS; redirects use the first.
  const first = (process.env.CLIENT_URL || 'http://localhost:3000').split(',')[0];
  return first.trim().replace(/\/+$/, '');
}

function serverUrl() {
  return (process.env.SERVER_URL || 'http://localhost:5000').replace(/\/+$/, '');
}

function isConfigured() {
  return Boolean(
    process.env.SSLCOMMERZ_STORE_ID && process.env.SSLCOMMERZ_STORE_PASSWORD
  );
}

// POST /api/payment/init { amount }  (logged-in)
// Creates a pending fund, asks SSLCommerz for a payment page, returns its URL.
const initPayment = asyncHandler(async (req, res) => {
  const amount = Number(req.body && req.body.amount);
  if (!Number.isFinite(amount) || amount < 1) {
    return res
      .status(400)
      .json({ message: 'Amount must be a number of at least 1 BDT.' });
  }
  if (!isConfigured()) {
    return res.status(500).json({
      message:
        'Payment is not configured: set SSLCOMMERZ_STORE_ID and SSLCOMMERZ_STORE_PASSWORD in the server .env file.',
    });
  }

  const roundedAmount = Math.round(amount * 100) / 100;
  // Unique transaction id (SSLCommerz allows max 30 characters).
  const tranId = `RS${Date.now()}${crypto.randomBytes(4).toString('hex')}`;

  await collections().funds.insertOne({
    name: req.dbUser.name,
    email: req.dbUser.email,
    amount: roundedAmount,
    tranId,
    status: 'pending',
    createdAt: new Date(),
  });

  const form = new URLSearchParams({
    store_id: process.env.SSLCOMMERZ_STORE_ID,
    store_passwd: process.env.SSLCOMMERZ_STORE_PASSWORD,
    total_amount: roundedAmount.toFixed(2),
    currency: 'BDT',
    tran_id: tranId,
    success_url: `${serverUrl()}/api/payment/success`,
    fail_url: `${serverUrl()}/api/payment/fail`,
    cancel_url: `${serverUrl()}/api/payment/cancel`,
    ipn_url: `${serverUrl()}/api/payment/ipn`,
    cus_name: req.dbUser.name || 'RoktoSetu Donor',
    cus_email: req.dbUser.email,
    cus_add1: req.dbUser.district || 'Dhaka',
    cus_city: req.dbUser.district || 'Dhaka',
    cus_postcode: '1000',
    cus_country: 'Bangladesh',
    cus_phone: '01700000000',
    shipping_method: 'NO',
    product_name: 'Donation to RoktoSetu',
    product_category: 'Donation',
    product_profile: 'non-physical-goods',
    num_of_item: '1',
  });

  let data;
  try {
    const response = await fetch(`${sslcommerzBaseUrl()}/gwprocess/v4/api.php`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
    });
    data = await response.json();
  } catch (error) {
    await markFund(tranId, 'failed');
    return res
      .status(502)
      .json({ message: 'Could not reach the payment gateway. Please try again.' });
  }

  if (data.status !== 'SUCCESS' || !data.GatewayPageURL) {
    await markFund(tranId, 'failed');
    return res.status(502).json({
      message: data.failedreason || 'Payment gateway rejected the request.',
    });
  }

  res.json({ url: data.GatewayPageURL });
});

// Marks a fund failed/canceled, but never overwrites a paid fund.
async function markFund(tranId, status) {
  if (!tranId) return;
  await collections().funds.updateOne(
    { tranId, status: { $ne: 'paid' } },
    { $set: { status } }
  );
}

// Validates a payment with SSLCommerz using the val_id from the callback.
// Returns true only when the gateway confirms the payment and the amount
// matches our pending fund. Marking paid is idempotent (safe to call twice,
// e.g. once from the success callback and once from IPN).
async function validateAndMarkPaid(body) {
  const tranId = body && body.tran_id;
  const valId = body && body.val_id;
  if (!tranId || !valId || !isConfigured()) return false;

  const fund = await collections().funds.findOne({ tranId });
  if (!fund) return false;
  if (fund.status === 'paid') return true; // already processed

  const params = new URLSearchParams({
    val_id: valId,
    store_id: process.env.SSLCOMMERZ_STORE_ID,
    store_passwd: process.env.SSLCOMMERZ_STORE_PASSWORD,
    format: 'json',
  });

  let data;
  try {
    const response = await fetch(
      `${sslcommerzBaseUrl()}/validator/api/validationserverAPI.php?${params.toString()}`
    );
    data = await response.json();
  } catch (error) {
    return false;
  }

  const amountMatches =
    Math.abs(Number(data.amount) - Number(fund.amount)) < 0.01;
  const isValid =
    (data.status === 'VALID' || data.status === 'VALIDATED') &&
    data.tran_id === tranId &&
    amountMatches &&
    (!data.currency || data.currency === 'BDT');

  if (!isValid) return false;

  await collections().funds.updateOne(
    { tranId, status: { $ne: 'paid' } },
    { $set: { status: 'paid', paidAt: new Date(), valId } }
  );
  return true;
}

// POST /api/payment/success  (form POST from SSLCommerz, then redirect)
const paymentSuccess = asyncHandler(async (req, res) => {
  const ok = await validateAndMarkPaid(req.body);
  res.redirect(
    ok ? `${clientUrl()}/funding/success` : `${clientUrl()}/funding/fail`
  );
});

// POST /api/payment/fail
const paymentFail = asyncHandler(async (req, res) => {
  await markFund(req.body && req.body.tran_id, 'failed');
  res.redirect(`${clientUrl()}/funding/fail`);
});

// POST /api/payment/cancel
const paymentCancel = asyncHandler(async (req, res) => {
  await markFund(req.body && req.body.tran_id, 'canceled');
  res.redirect(`${clientUrl()}/funding/cancel`);
});

// POST /api/payment/ipn  (server-to-server notification from SSLCommerz)
const paymentIpn = asyncHandler(async (req, res) => {
  const ok = await validateAndMarkPaid(req.body);
  if (!ok) {
    return res.status(400).json({ ok: false, message: 'Payment validation failed.' });
  }
  res.json({ ok: true, message: 'Payment confirmed.' });
});

module.exports = {
  initPayment,
  paymentSuccess,
  paymentFail,
  paymentCancel,
  paymentIpn,
};
