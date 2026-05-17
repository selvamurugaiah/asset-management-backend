const Notification = require('../models/Notification');
const User = require('../models/User');
const mailer = require('../utils/mailer');

async function dispatch({ users, type, title, body = '', link = '', actor, refType, refId, sendEmail = false }) {
  if (!Array.isArray(users)) users = [users];
  const ids = users.map((u) => (u && u._id ? u._id : u)).filter(Boolean);
  if (ids.length === 0) return;

  const docs = ids.map((u) => ({ user: u, type, title, body, link, actor, refType, refId }));
  await Notification.insertMany(docs);

  if (sendEmail) {
    const fullUsers = await User.find({ _id: { $in: ids } });
    await Promise.all(
      fullUsers.map((u) =>
        mailer.send({
          to: u.email,
          subject: title,
          html: `<p>${body}</p>${link ? `<p><a href="${process.env.APP_URL}${link}">View</a></p>` : ''}`,
        })
      )
    );
  }
}

async function notifyAdmins(payload) {
  const admins = await User.find({ role: { $in: ['admin', 'manager'] }, active: true });
  return dispatch({ users: admins, ...payload });
}

async function notifyDeptManagers(deptId, payload) {
  if (!deptId) return notifyAdmins(payload);
  const managers = await User.find({
    role: { $in: ['admin', 'manager'] },
    department: deptId,
    active: true,
  });
  if (managers.length === 0) return notifyAdmins(payload);
  return dispatch({ users: managers, ...payload });
}

module.exports = { dispatch, notifyAdmins, notifyDeptManagers };
