const db = require('../config/db');

const getPositions = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;
    const search = req.query.search || '';

    let whereClauses = [];
    let params = [];
    const available = req.query.available === 'true';

    if (search) {
      whereClauses.push('p.PosName LIKE ?');
      params.push(`%${search}%`);
    }

    if (req.session.user.Role !== 'Admin') {
      whereClauses.push('p.CreatedBy = ?');
      params.push(req.session.user.UserID);
    }

    if (available) {
      whereClauses.push('p.PosID NOT IN (SELECT PositionID FROM employees WHERE PositionID IS NOT NULL)');
    }

    const whereSQL = whereClauses.length > 0 ? 'WHERE ' + whereClauses.join(' AND ') : '';

    const [countResult] = await db.execute(
      `SELECT COUNT(*) as total FROM positions p ${whereSQL}`,
      params
    );
    const total = countResult[0].total;

    const [rows] = await db.execute(
      `SELECT p.* FROM positions p ${whereSQL} ORDER BY p.PosName ASC LIMIT ? OFFSET ?`,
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

const getPosition = async (req, res, next) => {
  try {
    const [rows] = await db.execute('SELECT * FROM positions WHERE PosID = ?', [req.params.id]);

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Position not found.' });
    }

    res.json(rows[0]);
  } catch (error) {
    next(error);
  }
};

const createPosition = async (req, res, next) => {
  try {
    const { PosName, RequiredQualification } = req.body;

    const [result] = await db.execute(
      'INSERT INTO positions (PosName, RequiredQualification, CreatedBy) VALUES (?, ?, ?)',
      [PosName, RequiredQualification || null, req.session.user.UserID]
    );

    const [newPos] = await db.execute('SELECT * FROM positions WHERE PosID = ?', [result.insertId]);

    res.status(201).json(newPos[0]);
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ message: 'Position name already exists.' });
    }
    next(error);
  }
};

const updatePosition = async (req, res, next) => {
  try {
    const [existing] = await db.execute('SELECT * FROM positions WHERE PosID = ?', [req.params.id]);
    if (existing.length === 0) {
      return res.status(404).json({ message: 'Position not found.' });
    }

    const { PosName, RequiredQualification } = req.body;

    await db.execute(
      'UPDATE positions SET PosName = ?, RequiredQualification = ? WHERE PosID = ?',
      [PosName, RequiredQualification || null, req.params.id]
    );

    const [updated] = await db.execute('SELECT * FROM positions WHERE PosID = ?', [req.params.id]);

    res.json(updated[0]);
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ message: 'Position name already exists.' });
    }
    next(error);
  }
};

const deletePosition = async (req, res, next) => {
  try {
    const [existing] = await db.execute('SELECT * FROM positions WHERE PosID = ?', [req.params.id]);
    if (existing.length === 0) {
      return res.status(404).json({ message: 'Position not found.' });
    }

    const [empCount] = await db.execute(
      'SELECT COUNT(*) as count FROM employees WHERE PositionID = ?',
      [req.params.id]
    );

    if (empCount[0].count > 0) {
      return res.status(400).json({
        message: `Cannot delete position. ${empCount[0].count} employee(s) are associated with this position.`
      });
    }

    await db.execute('DELETE FROM positions WHERE PosID = ?', [req.params.id]);

    res.json({ message: 'Position deleted successfully.' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getPositions, getPosition, createPosition, updatePosition, deletePosition };
