const db = require('../config/db');

const getEmployees = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;
    const search = req.query.search || '';
    const department = req.query.department || '';
    const status = req.query.status || '';

    let whereClauses = [];
    let params = [];

    if (req.session.user.Role !== 'Admin') {
      whereClauses.push('e.CreatedBy = ?');
      params.push(req.session.user.UserID);
    }

    if (search) {
      whereClauses.push('(e.EmpFirstName LIKE ? OR e.EmpLastName LIKE ? OR e.EmpEmail LIKE ? OR e.EmpTelephone LIKE ?)');
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm, searchTerm, searchTerm);
    }

    if (department) {
      whereClauses.push('e.DepartmentID = ?');
      params.push(department);
    }

    if (status) {
      whereClauses.push('e.EmpStatus = ?');
      params.push(status);
    }

    const whereSQL = whereClauses.length > 0 ? 'WHERE ' + whereClauses.join(' AND ') : '';

    const [countResult] = await db.execute(
      `SELECT COUNT(*) as total FROM employees e ${whereSQL}`,
      params
    );
    const total = countResult[0].total;

    const [rows] = await db.execute(
      `SELECT e.*, d.DepartName, p.PosName
       FROM employees e
       LEFT JOIN departments d ON e.DepartmentID = d.DepartID
       LEFT JOIN positions p ON e.PositionID = p.PosID
       ${whereSQL}
       ORDER BY e.EmpID DESC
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

const getEmployee = async (req, res, next) => {
  try {
    const [rows] = await db.execute(
      `SELECT e.*, d.DepartName, p.PosName
       FROM employees e
       LEFT JOIN departments d ON e.DepartmentID = d.DepartID
       LEFT JOIN positions p ON e.PositionID = p.PosID
       WHERE e.EmpID = ?`,
      [req.params.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Employee not found.' });
    }

    res.json(rows[0]);
  } catch (error) {
    next(error);
  }
};

const createEmployee = async (req, res, next) => {
  try {
    const {
      EmpFirstName, EmpLastName, EmpGender, EmpDateOfBirth,
      EmpEmail, EmpTelephone, EmpAddress, EmpHireDate,
      EmpStatus, DepartmentID, PositionID
    } = req.body;

    if (!PositionID) {
      return res.status(400).json({ message: 'Position is required for an employee.' });
    }

    const [posTaken] = await db.execute(
      'SELECT EmpID FROM employees WHERE PositionID = ?',
      [PositionID]
    );
    if (posTaken.length > 0) {
      return res.status(400).json({ message: 'This position is already assigned to another employee. Each position can have only one employee.' });
    }

    const [result] = await db.execute(
      `INSERT INTO employees (EmpFirstName, EmpLastName, EmpGender, EmpDateOfBirth, EmpEmail, EmpTelephone, EmpAddress, EmpHireDate, EmpStatus, DepartmentID, PositionID, CreatedBy)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        EmpFirstName, EmpLastName, EmpGender, EmpDateOfBirth,
        EmpEmail, EmpTelephone, EmpAddress, EmpHireDate,
        EmpStatus || 'Active', DepartmentID || null, PositionID,
        req.session.user.UserID
      ]
    );

    const [newEmployee] = await db.execute(
      `SELECT e.*, d.DepartName, p.PosName
       FROM employees e
       LEFT JOIN departments d ON e.DepartmentID = d.DepartID
       LEFT JOIN positions p ON e.PositionID = p.PosID
       WHERE e.EmpID = ?`,
      [result.insertId]
    );

    res.status(201).json(newEmployee[0]);
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ message: 'Duplicate entry. Email or telephone already exists.' });
    }
    next(error);
  }
};

const updateEmployee = async (req, res, next) => {
  try {
    const [existing] = await db.execute('SELECT * FROM employees WHERE EmpID = ?', [req.params.id]);
    if (existing.length === 0) {
      return res.status(404).json({ message: 'Employee not found.' });
    }

    const {
      EmpFirstName, EmpLastName, EmpGender, EmpDateOfBirth,
      EmpEmail, EmpTelephone, EmpAddress, EmpHireDate,
      EmpStatus, DepartmentID, PositionID
    } = req.body;

    if (!PositionID) {
      return res.status(400).json({ message: 'Position is required for an employee.' });
    }

    const [posTaken] = await db.execute(
      'SELECT EmpID FROM employees WHERE PositionID = ? AND EmpID != ?',
      [PositionID, req.params.id]
    );
    if (posTaken.length > 0) {
      return res.status(400).json({ message: 'This position is already assigned to another employee. Each position can have only one employee.' });
    }

    await db.execute(
      `UPDATE employees SET
        EmpFirstName = ?, EmpLastName = ?, EmpGender = ?, EmpDateOfBirth = ?,
        EmpEmail = ?, EmpTelephone = ?, EmpAddress = ?, EmpHireDate = ?,
        EmpStatus = ?, DepartmentID = ?, PositionID = ?
       WHERE EmpID = ?`,
      [
        EmpFirstName, EmpLastName, EmpGender, EmpDateOfBirth,
        EmpEmail, EmpTelephone, EmpAddress, EmpHireDate,
        EmpStatus || 'Active', DepartmentID || null, PositionID,
        req.params.id
      ]
    );

    const [updated] = await db.execute(
      `SELECT e.*, d.DepartName, p.PosName
       FROM employees e
       LEFT JOIN departments d ON e.DepartmentID = d.DepartID
       LEFT JOIN positions p ON e.PositionID = p.PosID
       WHERE e.EmpID = ?`,
      [req.params.id]
    );

    res.json(updated[0]);
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ message: 'Duplicate entry. Email or telephone already exists.' });
    }
    next(error);
  }
};

const deleteEmployee = async (req, res, next) => {
  try {
    const [existing] = await db.execute('SELECT * FROM employees WHERE EmpID = ?', [req.params.id]);
    if (existing.length === 0) {
      return res.status(404).json({ message: 'Employee not found.' });
    }

    await db.execute('DELETE FROM employees WHERE EmpID = ?', [req.params.id]);

    res.json({ message: 'Employee deleted successfully.' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getEmployees, getEmployee, createEmployee, updateEmployee, deleteEmployee };
