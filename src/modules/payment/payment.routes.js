const express = require('express');
const verifyJWT = require('../../middlewares/verifyJWT');
const controller = require('./payment.controller');

const router = express.Router();

// Logged-in user starts a funding payment.
router.post('/init', verifyJWT, controller.initPayment);

// SSLCommerz calls these back with form data (no JWT), then we redirect
// the browser to the client funding result pages.
router.post('/success', controller.paymentSuccess);
router.post('/fail', controller.paymentFail);
router.post('/cancel', controller.paymentCancel);
router.post('/ipn', controller.paymentIpn);

module.exports = router;
