require('dotenv').config();
const express = require('express');
const cors = require('cors');
const session = require('express-session');
const path = require('path');
const fs = require('fs');
const mysql = require('mysql2');
const bcrypt = require('bcryptjs');
const db = require('./config/db');

const app = express();

app.use(cors({
  origin: 'http://localhost:5173',
  credentials: true
}));

app.use(session({
  secret: process.env.SESSION_SECRET || 'hrms_super_secret_key_2026',
  resave: false,
  saveUninitialized: false,
  cookie: {
    maxAge: 24 * 60 * 60 * 1000,
    httpOnly: true,
    secure: false
  }
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const authRoutes = require('./routes/authRoutes');
const employeeRoutes = require('./routes/employeeRoutes');
const departmentRoutes = require('./routes/departmentRoutes');
const positionRoutes = require('./routes/positionRoutes');
const userRoutes = require('./routes/userRoutes');
const reportRoutes = require('./routes/reportRoutes');

app.use('/api/auth', authRoutes);
app.use('/api/employees', employeeRoutes);
app.use('/api/departments', departmentRoutes);
app.use('/api/positions', positionRoutes);
app.use('/api/users', userRoutes);
app.use('/api/reports', reportRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ message: 'Internal server error', error: err.message });
});

const initializeDatabase = async () => {
  const initConn = mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true
  });

  try {
    const initSqlPath = path.join(__dirname, 'config', 'init.sql');
    const initSql = fs.readFileSync(initSqlPath, 'utf8');

    await initConn.promise().query(initSql);

    initConn.end();

    console.log('Database tables initialized successfully');

    const [adminRows] = await db.execute(
      'SELECT UserID FROM users WHERE UserName = ?',
      ['admin']
    );

    if (adminRows.length === 0) {
      const hashedPassword = await bcrypt.hash('Admin@123', 10);
      await db.execute(
        'INSERT INTO users (UserName, Password, Email, Role, Status) VALUES (?, ?, ?, ?, ?)',
        ['admin', hashedPassword, 'admin@hrms.com', 'Admin', 'Active']
      );
      console.log('Default admin user created (admin / Admin@123)');
    }

    // Ensure admin has an employee record
    const [adminUser] = await db.execute(
      'SELECT u.UserID, u.EmployeeID FROM users u WHERE u.UserName = ?',
      ['admin']
    );
    if (adminUser.length > 0 && !adminUser[0].EmployeeID) {
      const [deptRows] = await db.execute(
        "SELECT DepartID FROM departments WHERE DepartName = 'Administration'"
      );
      let deptId;
      if (deptRows.length === 0) {
        const [deptResult] = await db.execute(
          "INSERT INTO departments (DepartName) VALUES ('Administration')"
        );
        deptId = deptResult.insertId;
      } else {
        deptId = deptRows[0].DepartID;
      }

      const [posRows] = await db.execute(
        "SELECT PosID FROM positions WHERE PosName = 'System Administrator'"
      );
      let posId;
      if (posRows.length === 0) {
        const [posResult] = await db.execute(
          "INSERT INTO positions (PosName, RequiredQualification) VALUES ('System Administrator', 'Management')"
        );
        posId = posResult.insertId;
      } else {
        posId = posRows[0].PosID;
      }

      const [empResult] = await db.execute(
        `INSERT INTO employees (EmpFirstName, EmpLastName, EmpGender, EmpDateOfBirth, EmpEmail, EmpTelephone, EmpAddress, EmpHireDate, EmpStatus, DepartmentID, PositionID)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        ['System', 'Admin', 'Male', '2024-01-01', 'admin@hrms.com', '0788000000', 'HQ', '2024-01-01', 'Active', deptId, posId]
      );

      await db.execute(
        'UPDATE users SET EmployeeID = ? WHERE UserName = ?',
        [empResult.insertId, 'admin']
      );
      console.log('Admin employee record created and linked.');
    }

    // Migration: add CreatedBy columns and FK if missing
    for (const table of ['departments', 'positions', 'employees']) {
      try {
        await db.execute(`ALTER TABLE ${table} ADD COLUMN CreatedBy INT`);
        console.log(`Added CreatedBy to ${table}`);
      } catch (e) {
        if (!e.message.includes('Duplicate column')) {
          console.log(`Note: ${table} CreatedBy column: ${e.message}`);
        }
      }
      try {
        await db.execute(`ALTER TABLE ${table} ADD CONSTRAINT fk_${table}_createdby FOREIGN KEY (CreatedBy) REFERENCES users(UserID) ON DELETE SET NULL`);
        console.log(`Added CreatedBy FK to ${table}`);
      } catch (e) {
        if (!e.message.includes('already exists')) {
          console.log(`Note: ${table} CreatedBy FK: ${e.message}`);
        }
      }
    }
  } catch (error) {
    if (initConn) initConn.end();
    console.error('Database initialization error:', error);
    throw error;
  }
};

const PORT = process.env.PORT || 5000;

const start = async () => {
  try {
    await initializeDatabase();
    app.listen(PORT, () => {
      console.log(`HRMS Backend server running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

start();

module.exports = app;
