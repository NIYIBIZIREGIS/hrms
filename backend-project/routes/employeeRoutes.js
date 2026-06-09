const express = require('express');
const router = express.Router();
const { getEmployees, getEmployee, createEmployee, updateEmployee, deleteEmployee } = require('../controllers/employeeController');
const { isAuthenticated, isAdmin, canModify } = require('../middleware/auth');
const { checkEmployeeStatus } = require('../middleware/rbac');
const { validateEmployee } = require('../utils/validators');

router.use(isAuthenticated, checkEmployeeStatus);

router.get('/', getEmployees);
router.get('/:id', getEmployee);
router.post('/', canModify, validateEmployee, createEmployee);
router.put('/:id', canModify, validateEmployee, updateEmployee);
router.delete('/:id', isAdmin, deleteEmployee);

module.exports = router;
