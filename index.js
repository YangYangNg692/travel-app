const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcrypt');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');

const app = express();
app.use(express.json());
app.use(cors());

const db = new sqlite3.Database('./user.db');
function query(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}

app.post('/register', async (req, res) => {
  const { email, password } = req.body;

  const hash = await bcrypt.hash(password, 10);

  await query(
    "INSERT INTO Users (Email_Address, Password) VALUES (?, ?)",
    [email, hash]
  );

  res.json({ success: true });
});

app.post('/login', async (req, res) => {
  const { email, password } = req.body;

  const rows = await query(
    "SELECT * FROM Users WHERE Email_Address = ?",
    [email]
  );

  if (rows.length === 0) {
    return res.status(404).json({ success: false, error: "User not found" });
  }

  const user = rows[0];

  const match = await bcrypt.compare(password, user.Password);

  if (!match) {
    return res.status(401).json({ success: false, error: "Invalid password" });
  }

  res.json({ success: true });
});

app.post('/apply', async (req, res) => {
  const d = req.body;

  const applicationId = Math.random().toString(36).substring(2, 12);
  const now = new Date().toISOString();

  await query(`
    INSERT INTO applications (
      Email_Address, Name, department, submission_lvl, SAP_ID,
      Apply_Date, From_Date, To_Date, Total_Days,
      Accomodation, Transport, Additional,
      Destination, Purpose, application_id,
      created_at, updated_at, Status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, [
    d.email,
    d.name,
    d.department,
    "Level 1",
    d.sapID,
    d.apply_date,
    d.start_date,
    d.end_date,
    d.total_days,
    d.accommodation_pay_by_applicant,
    d.travellingmode,
    d.additional50,
    d.destination,
    d.purpose,
    applicationId,
    now,
    now,
    "Pending"
  ]);

  res.json({ success: true, applicationId });
});

const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: "mail.coscon.com",
  port: 587,
  secure: false,
  auth: {
    user: "mysnoreply@coscon.com",
    pass: "RPA#250825#"
  }
});

async function sendEmail(to, subject, html) {
  await transporter.sendMail({
    from: '"No Reply" <mysnoreply@coscon.com>',
    to,
    subject,
    html
  });
}

app.get('/approvals', async (req, res) => {
  const email = req.query.email;

  const rows = await query(`
    SELECT a.*
    FROM approvals a
    WHERE a.approver_email = ?
    AND a.status = 'Pending'
  `, [email]);

  res.json(rows);
});

app.post('/upload_file', async (req, res) => {
  const { application_id, file_data } = req.body;

  const buffer = Buffer.from(file_data, 'base64');

  db.run(
    "UPDATE applications SET attachment=? WHERE id=?",
    [buffer, application_id]
  );

  res.json({ success: true });
});

const { chromium } = require('playwright');

app.post('/generate-document', async (req, res) => {
  const { application_id } = req.body;

  const rows = await query(
    "SELECT * FROM applications WHERE application_id=?",
    [application_id]
  );

  const html = `<h1>Application ${application_id}</h1>`;

  const browser = await chromium.launch();
  const page = await browser.newPage();

  await page.setContent(html);

  const path = `./${uuidv4()}.pdf`;

  await page.pdf({
    path,
    format: 'A4'
  });

  await browser.close();

  res.download(path, "application.pdf");
});

app.listen(5000, () => {
  console.log("Server running on port 5000");
});