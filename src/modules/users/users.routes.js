const express = require('express');
const verifyJWT = require('../../middlewares/verifyJWT');
const requireRole = require('../../middlewares/requireRole');
const controller = require('./users.controller');

const router = express.Router();

router.get('/me', verifyJWT, controller.getMe);
router.patch('/me', verifyJWT, controller.updateMe);

// Admin only
router.get('/', verifyJWT, requireRole('admin'), controller.listUsers);
router.patch('/:id/status', verifyJWT, requireRole('admin'), controller.updateUserStatus);
router.patch('/:id/role', verifyJWT, requireRole('admin'), controller.updateUserRole);

module.exports = router;
