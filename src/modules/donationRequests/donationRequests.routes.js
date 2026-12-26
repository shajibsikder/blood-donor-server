const express = require('express');
const verifyJWT = require('../../middlewares/verifyJWT');
const requireRole = require('../../middlewares/requireRole');
const controller = require('./donationRequests.controller');

const router = express.Router();

// Keep this before /:id so "pending" is not read as an id.
router.get('/pending', controller.listPendingRequests);

router.get('/my', verifyJWT, controller.listMyRequests);
router.get('/recent', verifyJWT, controller.listRecentMyRequests);
router.post('/', verifyJWT, controller.createRequest);

router.get('/', verifyJWT, requireRole('admin', 'volunteer'), controller.listAllRequests);

router.get('/:id', verifyJWT, controller.getRequestById);
router.patch('/:id', verifyJWT, controller.updateRequest);
router.patch('/:id/status', verifyJWT, controller.updateRequestStatus);
router.delete('/:id', verifyJWT, controller.deleteRequest);
router.post('/:id/donate', verifyJWT, controller.donateToRequest);

module.exports = router;
