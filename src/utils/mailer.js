const nodemailer = require('nodemailer');

let transporter = null;

function get() {
  if (!process.env.SMTP_HOST) return null;
  if (transporter) return transporter;
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: false,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  return transporter;
}

async function send({ to, subject, html }) {
  const t = get();
  if (!t) {
    console.log('[mail-skip]', subject, '→', to);
    return;
  }
  await t.sendMail({ from: process.env.SMTP_USER, to, subject, html });
}

module.exports = { send };
