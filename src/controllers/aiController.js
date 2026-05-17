const gemini = require('../services/gemini');
const Asset = require('../models/Asset');
const Incident = require('../models/Incident');
const MaintenanceSchedule = require('../models/MaintenanceSchedule');

const SYSTEM_CONTEXT = `You are an asset management assistant for a manufacturing company.
You help users find assets, check status, identify issues, and recommend actions.
Be concise (2-4 sentences). When listing assets, format as a brief bullet list.
You have access to live asset data provided in each prompt. Never invent IDs or names.
If you don't have data to answer, say so honestly.`;

async function getAssetContext() {
  const [assets, incidents, schedules] = await Promise.all([
    Asset.find().limit(50).populate('department currentHolder').lean(),
    Incident.find({ status: { $in: ['open', 'in_progress'] } }).populate('asset').lean(),
    MaintenanceSchedule.find({
      nextDueAt: { $lte: new Date(Date.now() + 30 * 86400000) },
    })
      .populate('asset')
      .lean(),
  ]);
  return { assets, incidents, schedules };
}

exports.chat = async (req, res, next) => {
  try {
    const { history = [], message } = req.body;
    if (!message) return res.status(400).json({ error: 'Missing message' });
    const ctx = await getAssetContext();
    const sys = `${SYSTEM_CONTEXT}\n\nLive data snapshot:\n${JSON.stringify(
      {
        assets: ctx.assets.map((a) => ({
          code: a.assetCode,
          name: a.name,
          status: a.status,
          condition: a.condition,
          location: a.location,
          dept: a.department?.name,
          holder: a.currentHolder?.name,
        })),
        openIncidents: ctx.incidents.length,
        maintenanceDueSoon: ctx.schedules.length,
      },
      null,
      2
    )}`;
    const reply = await gemini.chat(history, message, sys);
    res.json({ reply });
  } catch (e) {
    next(e);
  }
};

exports.triageIncident = async (req, res, next) => {
  try {
    const { description } = req.body;
    if (!description) return res.status(400).json({ error: 'Missing description' });
    const prompt = `Classify this asset incident report into severity: low, medium, high, or critical.
Reply ONLY as JSON in this exact shape: {"severity": "low|medium|high|critical", "reasoning": "one sentence", "suggestedAction": "one sentence"}.

Report: "${description}"`;
    const result = await gemini.generate(prompt, { json: true });
    res.json(result);
  } catch (e) {
    next(e);
  }
};

exports.dashboardInsights = async (req, res, next) => {
  try {
    const ctx = await getAssetContext();
    const summary = {
      totalAssets: await Asset.countDocuments(),
      byStatus: await Asset.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      openIncidents: ctx.incidents.length,
      maintenanceDueSoon: ctx.schedules.length,
      mostReportedAssets: await Incident.aggregate([
        { $group: { _id: '$asset', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 5 },
        { $lookup: { from: 'assets', localField: '_id', foreignField: '_id', as: 'a' } },
        {
          $project: {
            count: 1,
            name: { $arrayElemAt: ['$a.name', 0] },
            code: { $arrayElemAt: ['$a.assetCode', 0] },
          },
        },
      ]),
    };
    const prompt = `You are a data analyst. Given this asset management snapshot, write 3-5 bullet-point insights highlighting risks, patterns, or recommendations a manager should act on. Be specific (cite asset names or counts). Reply ONLY as JSON: {"insights": ["...", "..."]}.

Data:
${JSON.stringify(summary, null, 2)}`;
    const result = await gemini.generate(prompt, { json: true });
    res.json(result);
  } catch (e) {
    next(e);
  }
};
