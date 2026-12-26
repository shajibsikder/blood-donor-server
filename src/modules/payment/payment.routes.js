const express = require('express');
const verifyJWT = require('../../middlewares/verifyJWT');
const controller = require('./payment.controller');

const router = express.Router();

router.post('/init', verifyJWT, controller.initPayment);

// SSLCommerz callbacks send form data, so they carry no JWT.
router.post('/success', controller.paymentSuccess);
router.post('/fail', controller.paymentFail);
router.post('/cancel', controller.paymentCancel);
router.post('/ipn', controller.paymentIpn);

module.exports = router;
