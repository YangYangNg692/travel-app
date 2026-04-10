const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: "mail.coscon.com",
  port: 587,
  secure: false,
  auth: { user: "mysnoreply@coscon.com", pass: "RPA#250825#" },
});

async function sendApprovalEmail(to, applicationId, applicantName) {
  const html = `
    <p>Hi Approver,</p>
    <p>Ticket #${applicationId} submitted by ${applicantName} is pending your approval.</p>
    <a href="http://localhost:3000/login">Click here to review</a>
  `;
  await transporter.sendMail({ from: 'mysnoreply@coscon.com', to, subject: `Approval Required - Ticket #${applicationId}`, html });
}

async function sendApplicantEmail(to, applicantName, applicationId) {
  const html = `
    <p>Hi ${applicantName},</p>
    <p>Your application #${applicationId} has been successfully submitted.</p>
    <a href="http://localhost:3000/login">Track your request</a>
  `;
  await transporter.sendMail({ from: 'mysnoreply@coscon.com', to, subject: `Application Submitted - Ticket #${applicationId}`, html });
}

module.exports = { sendApprovalEmail, sendApplicantEmail };