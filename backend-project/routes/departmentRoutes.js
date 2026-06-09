const express = require('express');
const router = express.Router();
const { getDepartments, getDepartment, createDepartment, updateDepartment, deleteDepartment } = require('../controllers/departmentController');
const { isAuthenticated, isAdmin, canModify } = require('../middleware/auth');
const { checkEmployeeStatus } = require('../middleware/rbac');
const { validateDepartment } = require('../utils/validators');

router.use(isAuthenticated, checkEmployeeStatus);

router.get('/', getDepartments);
router.get('/:id', getDepartment);
router.post('/', canModify, validateDepartment, createDepartment);
router.put('/:id', canModify, validateDepartment, updateDepartment);
router.delete('/:id', isAdmin, deleteDepartment);

module.exports = router;
