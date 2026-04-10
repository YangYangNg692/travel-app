const express = require('express');
const { query } = require('../db');
const { v4: uuidv4 } = require('uuid');
const { authMiddleware } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', authMiddleware, async (req, res) => {
  const rows = await query(
    "SELECT * FROM applications WHERE Email_Address=?",
    [req.user.email]
  );
  res.json(rows);
});

// ---------------------------
// POST /apply
// ---------------------------
router.post('/apply', authMiddleware, upload.single('file'), async (req, res) => {
  try {
    const d = req.body;

    // 1️⃣ Generate unique application ID (random string)
    const applicationId = crypto.randomBytes(5).toString('hex'); // 10 chars

    const now = new Date().toISOString();

    // 2️⃣ Insert application into DB
    await query(
      `INSERT INTO applications 
        (application_id, name, email_address, department, submission_lvl, SAP_ID, Apply_Date, From_Date, To_Date,
         Total_Days, Accomodation, Transport, Additional, Destination, Purpose, Status, created_at, updated_at, attachment)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?, ?, ?)`,
      [
        applicationId,
        d.name,
        req.user.email,   // email from JWT
        d.department,
        'Level 1',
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
        now,
        now,
        req.file ? req.file.path : null
      ]
    );

    // 3️⃣ Fetch user position for matrix
    const userRow = await query(
      `SELECT Position FROM Users WHERE Email_Address = ?`,
      [req.user.email],
      true
    );

    const pos = userRow ? (userRow.Position === '1' ? 'Executive & Manager' : 'General Manager') : 'General Manager';

    // 4️⃣ Fetch approval matrix dynamically
    const matrixRow = await query(
      `SELECT level1, level2, level3 FROM approval_matrix WHERE department = ? AND position = ?`,
      [d.department, pos],
      true
    );

    const approvers = matrixRow ? [matrixRow.level1, matrixRow.level2, matrixRow.level3] : [];

    // 5️⃣ Insert approvals
    for (let i = 0; i < approvers.length; i++) {
      if (!approvers[i]) continue;
      await query(
        `INSERT INTO approvals (application_id, Name, approver_email, approval_level, status, created_at)
         VALUES (?, ?, ?, ?, 'Pending', ?)`,
        [applicationId, d.name, approvers[i], i + 1, now]
      );
    }

    // 6️⃣ Send emails
    // First to applicant
    await sendApplicantEmail(req.user.email, d.name, applicationId);

    // Then first approver
    if (approvers[0]) {
      await sendApprovalEmail(approvers[0], applicationId, d.name);
    }

    return res.json({ success: true, application_id: applicationId });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, error: 'Server error' });
  }
});

module.exports = router;