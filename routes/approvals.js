const express = require('express');
const { query } = require('../db');
const { authMiddleware } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/decide', authMiddleware, async (req, res) => {
  const { application_id, decision } = req.body;
  const approver = req.user.email;

  const app = await query(
    "SELECT * FROM applications WHERE application_id=?",
    [application_id]
  );

  if (!app.length) {
    return res.status(404).json({ error: "Not found" });
  }

  const approval = await query(
    `SELECT * FROM approvals 
     WHERE application_id=? AND approver_email=?`,
    [application_id, approver]
  );

  if (!approval.length) {
    return res.status(403).json({ error: "Not your approval" });
  }

  const level = approval[0].approval_level;

  // enforce order
  const prev = await query(
    `SELECT * FROM approvals 
     WHERE application_id=? AND approval_level < ? AND status != 'Approved'`,
    [application_id, level]
  );

  if (prev.length) {
    return res.status(400).json({ error: "Previous approvals pending" });
  }

  await query(
    `UPDATE approvals SET status=? WHERE application_id=? AND approver_email=?`,
    [decision, application_id, approver]
  );

  if (decision === "Rejected") {
    await query(
      "UPDATE applications SET Status='Rejected' WHERE application_id=?",
      [application_id]
    );
  } else {
    const pending = await query(
      "SELECT * FROM approvals WHERE application_id=? AND status!='Approved'",
      [application_id]
    );

    if (!pending.length) {
      await query(
        "UPDATE applications SET Status='Approved' WHERE application_id=?",
        [application_id]
      );
    }
  }

  res.json({ success: true });
});

module.exports = router;