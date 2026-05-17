const cron = require('node-cron');
const Schedule = require('../models/MaintenanceSchedule');
const Assignment = require('../models/Assignment');
const Asset = require('../models/Asset');
const notify = require('../services/notify');

function start() {
  cron.schedule('0 8 * * *', async () => {
    try {
      const soon = new Date(Date.now() + 7 * 86400000);
      const due = await Schedule.find({ nextDueAt: { $lte: soon }, notifiedAt: null }).populate('asset');
      for (const s of due) {
        await notify.notifyDeptManagers(s.asset?.department, {
          type: 'maintenance',
          title: `${s.type} due: ${s.asset?.assetCode || ''}`,
          body: `Due ${s.nextDueAt.toDateString()}`,
          link: '/maintenance',
          refType: 'MaintenanceSchedule',
          refId: s._id,
          sendEmail: true,
        });
        s.notifiedAt = new Date();
        await s.save();
      }
      if (due.length) console.log(`[reminder] ${due.length} maintenance notifications sent`);

      const overdue = await Assignment.find({
        returnedAt: null,
        dueReturnAt: { $lt: new Date() },
      }).populate('asset assignedTo');
      for (const a of overdue) {
        await notify.dispatch({
          users: a.assignedTo,
          type: 'overdue',
          title: `Overdue: ${a.asset?.assetCode || 'asset'}`,
          body: `Was due ${a.dueReturnAt.toDateString()}`,
          link: `/assets/${a.asset?._id}`,
          refType: 'Assignment',
          refId: a._id,
        });
      }
      if (overdue.length) console.log(`[reminder] ${overdue.length} overdue notifications sent`);
    } catch (err) {
      console.error('[reminder] failed:', err.message);
    }
  });
}

module.exports = { start };
