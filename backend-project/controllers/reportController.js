const db = require('../config/db');

const getEmployeeReport = async (req, res, next) => {
  try {
    let whereClause = '';
    let params = [];

    if (req.session.user.Role !== 'Admin') {
      whereClause = 'WHERE e.CreatedBy = ?';
      params.push(req.session.user.UserID);
    }

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    const [countResult] = await db.execute(
      `SELECT COUNT(*) as total FROM employees e ${whereClause}`,
      params
    );
    const total = countResult[0].total;

    const [rows] = await db.execute(
      `SELECT e.EmpID, e.EmpFirstName, e.EmpLastName, e.EmpGender, e.EmpDateOfBirth,
              e.EmpEmail, e.EmpTelephone, e.EmpAddress, e.EmpHireDate, e.EmpStatus,
              d.DepartName, p.PosName
       FROM employees e
       LEFT JOIN departments d ON e.DepartmentID = d.DepartID
       LEFT JOIN positions p ON e.PositionID = p.PosID
       ${whereClause}
       ORDER BY e.EmpLastName ASC, e.EmpFirstName ASC
       LIMIT ? OFFSET ?`,
      [...params, String(limit), String(offset)]
    );

    res.json({
      data: rows,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }
    });
  } catch (error) {
    next(error);
  }
};

const exportEmployeeCSV = async (req, res, next) => {
  try {
    let whereClause = '';
    let params = [];

    if (req.session.user.Role !== 'Admin') {
      whereClause = 'WHERE e.CreatedBy = ?';
      params.push(req.session.user.UserID);
    }

    const [rows] = await db.execute(
      `SELECT e.EmpID, e.EmpFirstName, e.EmpLastName, e.EmpGender, e.EmpDateOfBirth,
              e.EmpEmail, e.EmpTelephone, e.EmpAddress, e.EmpHireDate, e.EmpStatus,
              d.DepartName, p.PosName
       FROM employees e
       LEFT JOIN departments d ON e.DepartmentID = d.DepartID
       LEFT JOIN positions p ON e.PositionID = p.PosID
       ${whereClause}
       ORDER BY e.EmpLastName ASC, e.EmpFirstName ASC`,
      params
    );

    const headers = [
      'EmpID', 'FirstName', 'LastName', 'Gender', 'DateOfBirth',
      'Email', 'Telephone', 'Address', 'HireDate', 'Status',
      'Department', 'Position'
    ];

    const escapeCSV = (val) => {
      if (val === null || val === undefined) return '';
      const str = String(val);
      if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
        return '"' + str.replace(/"/g, '""') + '"';
      }
      return str;
    };

    let csv = headers.join(',') + '\r\n';

    for (const row of rows) {
      csv += [
        escapeCSV(row.EmpID),
        escapeCSV(row.EmpFirstName),
        escapeCSV(row.EmpLastName),
        escapeCSV(row.EmpGender),
        escapeCSV(row.EmpDateOfBirth),
        escapeCSV(row.EmpEmail),
        escapeCSV(row.EmpTelephone),
        escapeCSV(row.EmpAddress),
        escapeCSV(row.EmpHireDate),
        escapeCSV(row.EmpStatus),
        escapeCSV(row.DepartName),
        escapeCSV(row.PosName)
      ].join(',') + '\r\n';
    }

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="employees_report.csv"');
    res.send(csv);
  } catch (error) {
    next(error);
  }
};

const getCreatedByStats = async (req, res, next) => {
  try {
    const { userId } = req.query;

    if (!userId) {
      return res.status(400).json({ message: 'userId is required' });
    }

    const [empCount] = await db.execute(
      'SELECT COUNT(*) as total FROM employees WHERE CreatedBy = ?',
      [userId]
    );
    const [deptCount] = await db.execute(
      'SELECT COUNT(*) as total FROM departments WHERE CreatedBy = ?',
      [userId]
    );
    const [posCount] = await db.execute(
      'SELECT COUNT(*) as total FROM positions WHERE CreatedBy = ?',
      [userId]
    );

    const [employees] = await db.execute(
      `SELECT e.*, d.DepartName, p.PosName
       FROM employees e
       LEFT JOIN departments d ON e.DepartmentID = d.DepartID
       LEFT JOIN positions p ON e.PositionID = p.PosID
       WHERE e.CreatedBy = ?
       ORDER BY e.EmpID DESC`,
      [userId]
    );
    const [departments] = await db.execute(
      'SELECT * FROM departments WHERE CreatedBy = ? ORDER BY DepartName ASC',
      [userId]
    );
    const [positions] = await db.execute(
      'SELECT * FROM positions WHERE CreatedBy = ? ORDER BY PosName ASC',
      [userId]
    );

    res.json({
      stats: {
        employees: empCount[0].total,
        departments: deptCount[0].total,
        positions: posCount[0].total,
      },
      details: { employees, departments, positions },
    });
  } catch (error) {
    next(error);
  }
};

const getReportUsers = async (req, res, next) => {
  try {
    const search = req.query.search || '';
    let whereClause = '';
    let params = [];

    if (search) {
      whereClause = 'WHERE (u.UserName LIKE ? OR e.EmpFirstName LIKE ? OR e.EmpLastName LIKE ?)';
      const term = `%${search}%`;
      params = [term, term, term];
    }

    const [rows] = await db.execute(
      `SELECT u.UserID, u.UserName, e.EmpFirstName, e.EmpLastName
       FROM users u
       LEFT JOIN employees e ON u.EmployeeID = e.EmpID
       ${whereClause}
       ORDER BY u.UserName ASC`,
      params
    );

    res.json({ data: rows });
  } catch (error) {
    next(error);
  }
};

module.exports = { getEmployeeReport, exportEmployeeCSV, getCreatedByStats, getReportUsers };
