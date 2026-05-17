const QRCode = require('qrcode');
const path = require('path');
const fs = require('fs');

const dir = path.join(__dirname, '..', '..', 'qrcodes');
fs.mkdirSync(dir, { recursive: true });

async function generate(assetCode) {
  const url = `${process.env.APP_URL || 'http://localhost:5173'}/scan/${assetCode}`;
  const file = path.join(dir, `${assetCode}.png`);
  await QRCode.toFile(file, url, { width: 400, margin: 2, color: { dark: '#0a0a0b', light: '#ffffff' } });
  return `/qrcodes/${assetCode}.png`;
}

module.exports = { generate };
