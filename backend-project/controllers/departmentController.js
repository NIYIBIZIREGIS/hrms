const db = require('../config/db');

const getDepartments = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;
    const search = req.query.search || '';

    let whereClauses = [];
    let params = [];

    if (req.session.user.Role !== 'Admin') {
      whereClauses.push('CreatedBy = ?');
      params.push(req.session.user.UserID);
    }

    if (search) {
      whereClauses.push('DepartName LIKE ?');
      params.push(`%${search}%`);
    }

    const whereSQL = whereClauses.length > 0 ? 'WHERE ' + whereClauses.join(' AND ') : '';

    const [countResult] = await db.execute(
      `SELECT COUNT(*) as total FROM departments ${whereSQL}`,
      params
    );
    const total = countResult[0].total;

    const [rows] = await db.execute(
      `SELECT * FROM departments ${whereSQL} ORDER BY DepartName ASC LIMIT ? OFFSET ?`,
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

const getDepartment = async (req, res, next) => {
  try {
    const [rows] = await db.execute('SELECT * FROM departments WHERE DepartID = ?', [req.params.id]);

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Department not found.' });
    }

    res.json(rows[0]);
  } catch (error) {
    next(error);
  }
};

const createDepartment = async (req, res, next) => {
  try {
    const { DepartName } = req.body;

    const [result] = await db.execute(
      'INSERT INTO departments (DepartName, CreatedBy) VALUES (?, ?)',
      [DepartName, req.session.user.UserID]
    );

    const [newDept] = await db.execute('SELECT * FROM departments WHERE DepartID = ?', [result.insertId]);

    res.status(201).json(newDept[0]);
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ message: 'Department name already exists.' });
    }
    next(error);
  }
};

const updateDepartment = async (req, res, next) => {
  try {
    const [existing] = await db.execute('SELECT * FROM departments WHERE DepartID = ?', [req.params.id]);
    if (existing.length === 0) {
      return res.status(404).json({ message: 'Department not found.' });
    }

    const { DepartName } = req.body;

    await db.execute(
      'UPDATE departments SET DepartName = ? WHERE DepartID = ?',
      [DepartName, req.params.id]
    );

    const [updated] = await db.execute('SELECT * FROM departments WHERE DepartID = ?', [req.params.id]);

    res.json(updated[0]);
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ message: 'Department name already exists.' });
    }
    next(error);
  }
};

const deleteDepartment = async (req, res, next) => {
  try {
    const [existing] = await db.execute('SELECT * FROM departments WHERE DepartID = ?', [req.params.id]);
    if (existing.length === 0) {
      return res.status(404).json({ message: 'Department not found.' });
    }

    const [empCount] = await db.execute(
      'SELECT COUNT(*) as count FROM employees WHERE DepartmentID = ?',
      [req.params.id]
    );

    if (empCount[0].count > 0) {
      return res.status(400).json({
        message: `Cannot delete department. ${empCount[0].count} employee(s) are associated with this department.`
      });
    }

    await db.execute('DELETE FROM departments WHERE DepartID = ?', [req.params.id]);

    res.json({ message: 'Department deleted successfully.' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getDepartments, getDepartment, createDepartment, updateDepartment, deleteDepartment };
