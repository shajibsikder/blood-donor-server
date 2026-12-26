const express = require('express');
const verifyJWT = require('../../middlewares/verifyJWT');
const requireRole = require('../../middlewares/requireRole');
const controller = require('./stats.controller');

const router = express.Router();

// Admin + volunteer dashboard statistics
router.use(verifyJWT, requireRole('admin', 'volunteer'));
router.get('/', controller.getStats);
router.get('/chart', controller.getChart);

module.exports = router;
