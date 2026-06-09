const bcrypt = require('bcryptjs');
const db = require('../config/db');

const register = async (req, res, next) => {
  try {
    const { UserName, Email, Password, SecurityQuestions, EmployeeID } = req.body;

    const [empRows] = await db.execute(
      'SELECT EmpID FROM employees WHERE EmpEmail = ?',
      [Email]
    );
    if (empRows.length === 0) {
      return res.status(400).json({ message: 'No employee record found with this email. Registration requires a matching employee email.' });
    }

    const [existingUser] = await db.execute(
      'SELECT UserID FROM users WHERE UserName = ? OR Email = ?',
      [UserName, Email]
    );
    if (existingUser.length > 0) {
      return res.status(400).json({ message: 'Username or email already taken.' });
    }

    const hashedPassword = await bcrypt.hash(Password, 10);

    const questions = SecurityQuestions
      ? (typeof SecurityQuestions === 'string' ? SecurityQuestions : JSON.stringify(SecurityQuestions))
      : null;

    const empId = EmployeeID || empRows[0].EmpID;

    await db.execute(
      'INSERT INTO users (UserName, Password, Email, SecurityQuestions, Role, Status, EmployeeID) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [UserName, hashedPassword, Email, questions, 'Employee', 'Pending', empId]
    );

    res.status(201).json({ message: 'Registration successful. Awaiting admin approval.' });
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { UserName, Password } = req.body;

    const [rows] = await db.execute(
      'SELECT UserID, UserName, Password, Role, EmployeeID, Status FROM users WHERE UserName = ?',
      [UserName]
    );

    if (rows.length === 0) {
      return res.status(401).json({ message: 'Invalid username or password.' });
    }

    const user = rows[0];

    const isMatch = await bcrypt.compare(Password, user.Password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid username or password.' });
    }

    if (user.Status !== 'Active') {
      return res.status(403).json({ message: `Account is ${user.Status}. Cannot login.` });
    }

    req.session.user = {
      UserID: user.UserID,
      UserName: user.UserName,
      Role: user.Role,
      EmployeeID: user.EmployeeID,
      Status: user.Status
    };

    res.json({
      message: 'Login successful',
      user: req.session.user
    });
  } catch (error) {
    next(error);
  }
};

const logout = (req, res, next) => {
  req.session.destroy((err) => {
    if (err) {
      return next(err);
    }
    res.clearCookie('connect.sid');
    res.json({ message: 'Logout successful.' });
  });
};

const getMe = (req, res) => {
  if (!req.session.user) {
    return res.status(401).json({ message: 'Not authenticated.' });
  }
  res.json({ user: req.session.user });
};

const getProfile = async (req, res, next) => {
  try {
    const userId = req.session.user.UserID;
    const [rows] = await db.execute(`
      SELECT u.UserID, u.UserName, u.Email, u.Role, u.Status, u.EmployeeID, u.SecurityQuestions,
             e.EmpID, e.EmpFirstName, e.EmpLastName, e.EmpGender, e.EmpDateOfBirth,
             e.EmpEmail, e.EmpTelephone, e.EmpAddress, e.EmpHireDate, e.EmpStatus,
             d.DepartName, p.PosName
      FROM users u
      LEFT JOIN employees e ON u.EmployeeID = e.EmpID
      LEFT JOIN departments d ON e.DepartmentID = d.DepartID
      LEFT JOIN positions p ON e.PositionID = p.PosID
      WHERE u.UserID = ?
    `, [userId]);

    if (rows.length === 0) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const profile = rows[0];
    if (profile.SecurityQuestions && typeof profile.SecurityQuestions === 'string') {
      try { profile.SecurityQuestions = JSON.parse(profile.SecurityQuestions); } catch { profile.SecurityQuestions = null; }
    }

    res.json(profile);
  } catch (error) {
    next(error);
  }
};

const updateProfile = async (req, res, next) => {
  try {
    const userId = req.session.user.UserID;
    const { EmpTelephone, EmpAddress, Password, SecurityQuestions } = req.body;

    const [userRows] = await db.execute('SELECT EmployeeID FROM users WHERE UserID = ?', [userId]);
    if (userRows.length === 0) {
      return res.status(404).json({ message: 'User not found.' });
    }

    if (userRows[0].EmployeeID && (EmpTelephone || EmpAddress)) {
      const updates = [];
      const params = [];
      if (EmpTelephone) { updates.push('EmpTelephone = ?'); params.push(EmpTelephone); }
      if (EmpAddress) { updates.push('EmpAddress = ?'); params.push(EmpAddress); }
      if (updates.length > 0) {
        params.push(userRows[0].EmployeeID);
        await db.execute(`UPDATE employees SET ${updates.join(', ')} WHERE EmpID = ?`, params);
      }
    }

    if (Password) {
      const hashedPassword = await bcrypt.hash(Password, 10);
      await db.execute('UPDATE users SET Password = ? WHERE UserID = ?', [hashedPassword, userId]);
    }

    if (SecurityQuestions) {
      const questions = typeof SecurityQuestions === 'string' ? SecurityQuestions : JSON.stringify(SecurityQuestions);
      await db.execute('UPDATE users SET SecurityQuestions = ? WHERE UserID = ?', [questions, userId]);
    }

    res.json({ message: 'Profile updated successfully.' });
  } catch (error) {
    next(error);
  }
};

const getSecurityQuestions = async (req, res, next) => {
  try {
    const { UserName } = req.query;

    if (!UserName) {
      return res.status(400).json({ message: 'Username is required.' });
    }

    const [rows] = await db.execute(
      'SELECT SecurityQuestions FROM users WHERE UserName = ?',
      [UserName]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'User not found.' });
    }

    let questions = rows[0].SecurityQuestions;
    if (typeof questions === 'string') {
      try {
        questions = JSON.parse(questions);
      } catch {
        questions = null;
      }
    }

    res.json({ securityQuestions: questions });
  } catch (error) {
    next(error);
  }
};

module.exports = { register, login, logout, getMe, getProfile, updateProfile, getSecurityQuestions };
