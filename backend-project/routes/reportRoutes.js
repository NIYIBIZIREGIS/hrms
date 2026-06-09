const express = require('express');
const router = express.Router();
const { getEmployeeReport, exportEmployeeCSV, getCreatedByStats, getReportUsers } = require('../controllers/reportController');
const { isAuthenticated, isAdmin } = require('../middleware/auth');
const { checkEmployeeStatus } = require('../middleware/rbac');

router.use(isAuthenticated, checkEmployeeStatus);

router.get('/employees', getEmployeeReport);
router.get('/employees/csv', exportEmployeeCSV);
router.get('/created-by', isAdmin, getCreatedByStats);
router.get('/users-for-report', isAdmin, getReportUsers);

module.exports = router;
