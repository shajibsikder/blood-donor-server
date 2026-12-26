const express = require('express');
const verifyJWT = require('../../middlewares/verifyJWT');
const requireRole = require('../../middlewares/requireRole');
const controller = require('./donationRequests.controller');

const router = express.Router();

// Public: pending requests for the home / all-requests page.
// (Defined before /:id so "pending" is not treated as an id.)
router.get('/pending', controller.listPendingRequests);

// Logged-in user: own requests
router.get('/my', verifyJWT, controller.listMyRequests);
router.get('/recent', verifyJWT, controller.listRecentMyRequests);
router.post('/', verifyJWT, controller.createRequest);

// Admin + volunteer: all requests
router.get('/', verifyJWT, requireRole('admin', 'volunteer'), controller.listAllRequests);

// Single request
router.get('/:id', verifyJWT, controller.getRequestById);
router.patch('/:id', verifyJWT, controller.updateRequest);
router.patch('/:id/status', verifyJWT, controller.updateRequestStatus);
router.delete('/:id', verifyJWT, controller.deleteRequest);
router.post('/:id/donate', verifyJWT, controller.donateToRequest);

module.exports = router;
