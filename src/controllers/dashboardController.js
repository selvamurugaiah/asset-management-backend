const Asset = require('../models/Asset');
const Assignment = require('../models/Assignment');
const Incident = require('../models/Incident');
const MaintenanceSchedule = require('../models/MaintenanceSchedule');

exports.summary = async (req, res, next) => {
  try {
    const [
      totalAssets,
      available,
      inUse,
      underMaintenance,
      lost,
      pendingReturns,
      openIncidents,
      dueSoon,
    ] = await Promise.all([
      Asset.countDocuments(),
      Asset.countDocuments({ status: 'available' }),
      Asset.countDocuments({ status: 'in_use' }),
      Asset.countDocuments({ status: 'under_maintenance' }),
      Asset.countDocuments({ status: 'lost' }),
      Assignment.countDocuments({ returnedAt: null, dueReturnAt: { $lt: new Date() } }),
      Incident.countDocuments({ status: { $in: ['open', 'in_progress'] } }),
      MaintenanceSchedule.countDocuments({
        nextDueAt: { $lte: new Date(Date.now() + 14 * 86400000) },
      }),
    ]);

    const byDepartment = await Asset.aggregate([
      { $group: { _id: '$department', count: { $sum: 1 } } },
      { $lookup: { from: 'departments', localField: '_id', foreignField: '_id', as: 'd' } },
      {
        $project: {
          name: { $ifNull: [{ $arrayElemAt: ['$d.name', 0] }, 'Unassigned'] },
          count: 1,
        },
      },
    ]);

    const frequentlyRepaired = await Incident.aggregate([
      { $group: { _id: '$asset', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 },
      { $lookup: { from: 'assets', localField: '_id', foreignField: '_id', as: 'a' } },
      {
        $project: {
          name: { $arrayElemAt: ['$a.name', 0] },
          code: { $arrayElemAt: ['$a.assetCode', 0] },
          count: 1,
        },
      },
    ]);

    const idleSince = new Date(Date.now() - 90 * 86400000);
    const idleAssets = await Asset.find({
      status: 'available',
      updatedAt: { $lt: idleSince },
    })
      .limit(20)
      .select('assetCode name updatedAt');

    res.json({
      counts: {
        totalAssets,
        available,
        inUse,
        underMaintenance,
        lost,
        pendingReturns,
        openIncidents,
        dueSoon,
      },
      byDepartment,
      frequentlyRepaired,
      idleAssets,
    });
  } catch (e) {
    next(e);
  }
};
