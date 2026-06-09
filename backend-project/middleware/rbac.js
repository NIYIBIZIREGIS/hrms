const db = require('../config/db');

const checkEmployeeStatus = async (req, res, next) => {
  if (!req.session.user || req.session.user.Role !== 'Employee') {
    return next();
  }

  try {
    const [rows] = await db.execute(
      'SELECT EmpStatus FROM employees WHERE EmpID = ?',
      [req.session.user.EmployeeID]
    );

    if (rows.length === 0) {
      return next();
    }

    const status = rows[0].EmpStatus;
    const restrictedStatuses = ['Left', 'Deceased', 'Blacklisted'];
    const limitedStatuses = ['On Leave', 'On Mission'];

    if (restrictedStatuses.includes(status)) {
      return res.status(403).json({ message: `Access denied. Employee status is '${status}'.` });
    }

    if (limitedStatuses.includes(status) && req.method !== 'GET') {
      return res.status(403).json({ message: `Access restricted to read-only. Employee status is '${status}'.` });
    }

    next();
  } catch (error) {
    next(error);
  }
};

module.exports = { checkEmployeeStatus };
