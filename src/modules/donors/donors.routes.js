const express = require('express');
const controller = require('./donors.controller');

const router = express.Router();

router.get('/search', controller.searchDonors);

module.exports = router;
