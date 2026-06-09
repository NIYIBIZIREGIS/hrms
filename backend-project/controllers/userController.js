const db = require('../config/db');
const bcrypt = require('bcryptjs');

const getUsers = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;
    const search = req.query.search || '';
    const status = req.query.status || '';
    const role = req.query.role || '';

    let whereClauses = [];
    let params = [];

    if (search) {
      whereClauses.push('(u.UserName LIKE ? OR u.Email LIKE ?)');
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm);
    }

    if (status) {
      whereClauses.push('u.Status = ?');
      params.push(status);
    }

    if (role) {
      whereClauses.push('u.Role = ?');
      params.push(role);
    }

    const whereSQL = whereClauses.length > 0 ? 'WHERE ' + whereClauses.join(' AND ') : '';

    const [countResult] = await db.execute(
      `SELECT COUNT(*) as total FROM users u ${whereSQL}`,
      params
    );
    const total = countResult[0].total;

    const [rows] = await db.execute(
      `SELECT u.UserID, u.UserName, u.Email, u.Role, u.Status, u.EmployeeID, u.created_at, u.updated_at,
              e.EmpFirstName, e.EmpLastName
       FROM users u
       LEFT JOIN employees e ON u.EmployeeID = e.EmpID
       ${whereSQL}
       ORDER BY u.UserID DESC
       LIMIT ? OFFSET ?`,
      [...params, String(limit), String(offset)]
    );

    res.json({
      data: rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    next(error);
  }
};

const getUser = async (req, res, next) => {
  try {
    const [rows] = await db.execute(
      `SELECT u.UserID, u.UserName, u.Email, u.Role, u.Status, u.EmployeeID, u.created_at, u.updated_at,
              e.EmpFirstName, e.EmpLastName
       FROM users u
       LEFT JOIN employees e ON u.EmployeeID = e.EmpID
       WHERE u.UserID = ?`,
      [req.params.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'User not found.' });
    }

    res.json(rows[0]);
  } catch (error) {
    next(error);
  }
};

const approveUser = async (req, res, next) => {
  try {
    const [existing] = await db.execute('SELECT * FROM users WHERE UserID = ?', [req.params.id]);
    if (existing.length === 0) {
      return res.status(404).json({ message: 'User not found.' });
    }

    if (existing[0].Status !== 'Pending') {
      return res.status(400).json({ message: `User status is '${existing[0].Status}'. Only 'Pending' users can be approved.` });
    }

    await db.execute('UPDATE users SET Status = ? WHERE UserID = ?', ['Active', req.params.id]);

    const [updated] = await db.execute(
      `SELECT UserID, UserName, Email, Role, Status, EmployeeID FROM users WHERE UserID = ?`,
      [req.params.id]
    );

    res.json({ message: 'User approved successfully.', user: updated[0] });
  } catch (error) {
    next(error);
  }
};

const suspendUser = async (req, res, next) => {
  try {
    const [existing] = await db.execute('SELECT * FROM users WHERE UserID = ?', [req.params.id]);
    if (existing.length === 0) {
      return res.status(404).json({ message: 'User not found.' });
    }

    if (existing[0].Role === 'Admin') {
      return res.status(400).json({ message: 'Cannot suspend an admin account.' });
    }

    await db.execute('UPDATE users SET Status = ? WHERE UserID = ?', ['Suspended', req.params.id]);

    const [updated] = await db.execute(
      `SELECT UserID, UserName, Email, Role, Status, EmployeeID FROM users WHERE UserID = ?`,
      [req.params.id]
    );

    res.json({ message: 'User suspended successfully.', user: updated[0] });
  } catch (error) {
    next(error);
  }
};

const deleteUser = async (req, res, next) => {
  try {
    const [existing] = await db.execute('SELECT * FROM users WHERE UserID = ?', [req.params.id]);
    if (existing.length === 0) {
      return res.status(404).json({ message: 'User not found.' });
    }

    if (existing[0].Role === 'Admin') {
      return res.status(400).json({ message: 'Cannot delete an admin account.' });
    }

    await db.execute('DELETE FROM users WHERE UserID = ?', [req.params.id]);

    res.json({ message: 'User deleted successfully.' });
  } catch (error) {
    next(error);
  }
};

const getUnpermittedEmployees = async (req, res, next) => {
  try {
    const [rows] = await db.execute(`
      SELECT e.EmpID, e.EmpFirstName, e.EmpLastName, e.EmpEmail
      FROM employees e
      LEFT JOIN users u ON e.EmpID = u.EmployeeID
      WHERE u.UserID IS NULL
      ORDER BY e.EmpFirstName ASC
    `);
    res.json({ data: rows });
  } catch (error) {
    next(error);
  }
};

const permitEmployee = async (req, res, next) => {
  try {
    const { employeeId } = req.params;

    const [empRows] = await db.execute('SELECT * FROM employees WHERE EmpID = ?', [employeeId]);
    if (empRows.length === 0) {
      return res.status(404).json({ message: 'Employee not found.' });
    }

    const emp = empRows[0];

    const [existingUser] = await db.execute('SELECT UserID FROM users WHERE EmployeeID = ?', [employeeId]);
    if (existingUser.length > 0) {
      return res.status(400).json({ message: 'Employee already has a user account.' });
    }

    const username = (emp.EmpFirstName + emp.EmpLastName).toLowerCase().replace(/\s+/g, '');
    const defaultPassword = 'Employee@123';
    const hashedPassword = await bcrypt.hash(defaultPassword, 10);

    const [dupUser] = await db.execute('SELECT UserID FROM users WHERE UserName = ?', [username]);
    if (dupUser.length > 0) {
      return res.status(400).json({ message: `Generated username '${username}' already exists.` });
    }

    await db.execute(
      'INSERT INTO users (UserName, Password, Email, Role, Status, EmployeeID) VALUES (?, ?, ?, ?, ?, ?)',
      [username, hashedPassword, emp.EmpEmail, 'Employee', 'Active', employeeId]
    );

    res.status(201).json({
      message: 'Employee permitted successfully.',
      credentials: { username, password: defaultPassword }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getUsers, getUser, approveUser, suspendUser, deleteUser, getUnpermittedEmployees, permitEmployee };
