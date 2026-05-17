const cron = require('node-cron');
const gemini = require('../services/gemini');
const User = require('../models/User');
const Asset = require('../models/Asset');
const Incident = require('../models/Incident');
const MaintenanceSchedule = require('../models/MaintenanceSchedule');
const mailer = require('../utils/mailer');

function start() {
  cron.schedule('30 7 * * *', async () => {
    if (!process.env.GEMINI_API_KEY) return;
    try {
      const [assetCount, openIncidents, dueSoon] = await Promise.all([
        Asset.countDocuments(),
        Incident.find({ status: { $in: ['open', 'in_progress'] } }).populate('asset').lean(),
        MaintenanceSchedule.find({ nextDueAt: { $lte: new Date(Date.now() + 7 * 86400000) } })
          .populate('asset')
          .lean(),
      ]);
      const prompt = `Write a friendly 4-line morning briefing for the asset manager.
Cover: top risk, most urgent action today, anything trending. Tone: warm, professional.
Data: total=${assetCount}, openIncidents=${openIncidents.length}, maintenanceDueIn7d=${dueSoon.length}.
Incident details: ${JSON.stringify(
        openIncidents.slice(0, 5).map((i) => ({
          asset: i.asset?.name,
          severity: i.severity,
          desc: (i.description || '').slice(0, 100),
        }))
      )}`;
      const briefing = await gemini.generate(prompt);
      const admins = await User.find({ role: { $in: ['admin', 'manager'] } });
      await Promise.all(
        admins.map((u) =>
          mailer.send({
            to: u.email,
            subject: `Morning briefing — ${assetCount} assets · ${openIncidents.length} open incidents`,
            html: `<p style="font-family: Inter, sans-serif; line-height: 1.6">${briefing.replace(
              /\n/g,
              '<br/>'
            )}</p>`,
          })
        )
      );
      console.log(`[ai-summary] briefing sent to ${admins.length} admins`);
    } catch (err) {
      console.error('[ai-summary] failed:', err.message);
    }
  });
}

module.exports = { start };
