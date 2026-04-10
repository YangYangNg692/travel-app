const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { query } = require('../db');
const { SECRET } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/register', async (req, res) => {
  const { email, password } = req.body;

  const hash = await bcrypt.hash(password, 10);

  await query(
    "INSERT INTO Users (Email_Address, Password) VALUES (?, ?)",
    [email, hash]
  );

  res.json({ success: true });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  const rows = await query(
    "SELECT * FROM Users WHERE Email_Address=?",
    [email]
  );

  if (!rows.length) {
    return res.status(404).json({ error: "User not found" });
  }

  const user = rows[0];

  const match = await bcrypt.compare(password, user.Password);

  if (!match) {
    return res.status(401).json({ error: "Invalid password" });
  }

  const token = jwt.sign(
    { email: user.Email_Address },
    SECRET,
    { expiresIn: "1d" }
  );

  res.json({ success: true, token });
});

module.exports = router;