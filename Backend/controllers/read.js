const { z } = require('zod')
const { User, City, Game, Prediction, Result, VirtualWallet, VirtualTransaction, Notification, AdminActivityLog } = require('../models')
const { clock, dayOffset, gameState } = require('../utils/time')
const { id, date } = require('../utils/validation')
const { check } = require('../utils/errors')
const { profile } = require('../middleware/auth')

async function page(query, req) {
  const current = z.coerce.number().int().min(1).max(100000).default(1).parse(req.query.page)
  const size = 25
  const total = await query.model.countDocuments(query.getFilter())
  const items = await query.sort({ createdAt: -1, _id: -1 }).skip((current - 1) * size).limit(size).lean()
  return { items, total, page: current, pages: Math.ceil(total / size) }
}
async function cities(req, res) {
  const match = req.role === 'admin' ? {} : { active: true }
  res.json(await City.find({ ...match, deletedAt: null }).sort('name'))
}
async function games(req, res) {
  const admin = req.role === 'admin'
  const now = clock()
  const rows = await Game.find(admin ? {} : { active: true }).populate('cityId').sort('name').lean()
  const latest = await Result.aggregate([
    { $match: { status: 'Published' } }, { $sort: { publishedAt: -1 } },
    { $group: { _id: '$gameId', latest: { $first: '$$ROOT' }, dates: { $max: '$date' } } }
  ])
  const byGame = new Map(latest.map(r => [String(r._id), r]))
  res.json(rows.filter(g => g.cityId && !g.cityId.deletedAt && (admin || g.cityId.active)).map(g => {
    const info = byGame.get(String(g._id))
    return { ...g, city: g.cityId, cityId: g.cityId._id, latest: info?.latest,
      state: gameState(g, info?.dates === now.date, now), today: now.date }
  }))
}
function roundFilter(req) {
  const { cityId, gameId, date: day } = req.query
  const filter = {}
  if (req.params.cityId || cityId) filter.cityId = id.parse(req.params.cityId || cityId)
  if (gameId) filter.gameId = id.parse(gameId)
  if (day) filter.date = date.parse(day)
  return filter
}
async function results(req, res) {
  const filter = roundFilter(req)
  if (req.query.status === 'Pending') {
    // Only show rounds with outstanding predictions visible to this viewer.
    const match = Prediction.find({ ...filter, status: 'Pending', ...(req.role === 'user' && { userId: req.account._id }) })
    const rows = await Prediction.aggregate([
      { $match: match.cast(Prediction) },
      { $group: { _id: { gameId: '$gameId', date: '$date' }, cityName: { $first: '$cityName' }, gameName: { $first: '$gameName' } } },
      { $sort: { '_id.date': -1, '_id.gameId': 1 } }
    ])
    const n = z.coerce.number().int().min(1).default(1).parse(req.query.page)
    const items = rows.slice((n - 1) * 25, n * 25).map(r => ({ ...r, date: r._id.date,
      _id: r._id.gameId + '-' + r._id.date, status: 'Pending' }))
    return res.json({ page: n, total: rows.length, pages: Math.ceil(rows.length / 25), items })
  }
  const query = Result.find({ ...filter, status: 'Published' })
  if (req.role === 'admin') query.populate('adminId', 'email')
  res.json(await page(query, req))
}
async function predictions(req, res) {
  const filter = roundFilter(req)
  if (req.role === 'user') filter.userId = req.account._id
  else if (req.query.userId) filter.userId = id.parse(req.query.userId)
  filter.status = req.query.status ? z.enum(['Pending', 'Won', 'Lost']).parse(req.query.status) : { $ne: 'Processing' }
  const query = Prediction.find(filter).populate('resultId', 'winningNumber')
  if (req.role === 'admin') query.populate('userId', 'username')
  res.json(await page(query, req))
}
async function transactions(req, res) {
  const userId = req.role === 'admin' ? id.parse(req.params.id) : req.account._id
  res.json(await page(VirtualTransaction.find({ userId }), req))
}
async function users(req, res) {
  const q = z.string().trim().max(100).default('').parse(req.query.q)
  const filter = {}
  if (q) {
    const term = new RegExp(q.replace(/[^a-zA-Z0-9 ]/g, '\\$&'), 'i')
    filter.$or = ['fullName', 'email', 'username'].map(field => ({ [field]: term }))
  }
  const list = await page(User.find(filter).select('-version -startingCredits -funded'), req)
  const wallets = await VirtualWallet.find({ userId: { $in: list.items.map(u => u._id) } })
  for (const user of list.items) user.balance = wallets.find(w => w.userId.equals(user._id))?.balance || 0
  res.json(list)
}
async function user(req, res) {
  const userId = id.parse(req.params.id)
  const account = await User.findById(userId)
  check(account, 404, 'Account not found.')
  const wallet = await VirtualWallet.findOne({ userId })
  res.json({ ...profile(account, 'user'), balance: wallet?.balance || 0 })
}
async function notifications(req, res) {
  const filter = req.role === 'admin' ? { type: 'announcement' } : { userId: { $in: [null, req.account._id] } }
  const data = await page(Notification.find(filter), req)
  data.items = data.items.map(({ readBy, ...n }) => ({ ...n, read: readBy.some(x => x.equals(req.account._id)) }))
  res.json(data)
}
async function activity(req, res) {
  res.json(await page(AdminActivityLog.find().populate('adminId', 'email'), req))
}
async function dashboard(req, res) {
  const { date: today } = clock()
  const start = dayOffset(today, -6)
  const admin = req.role === 'admin'
  const filter = { ...(admin ? {} : { userId: req.account._id }), status: { $ne: 'Processing' } }
  const trend = await Prediction.aggregate([
    { $match: { ...filter, date: { $gte: start } } },
    { $group: { _id: '$date', predictions: { $sum: 1 }, won: { $sum: { $cond: [{ $eq: ['$status', 'Won'] }, 1, 0] } } } }
  ])
  const series = Array.from({ length: 7 }, (_, i) => {
    const day = dayOffset(start, i)
    const row = trend.find(r => r._id === day)
    return { date: day, predictions: row?.predictions || 0, won: row?.won || 0 }
  })
  const data = {
    series, today, predictions: series[6].predictions,
    resultCount: await Result.countDocuments({ date: today, status: 'Published' }),
    results: await Result.find({ status: 'Published' }).sort('-publishedAt').limit(6),
    recent: await Prediction.find(filter).sort('-createdAt').limit(5).populate('resultId', 'winningNumber')
  }
  if (admin) {
    const activeCities = await City.find({ deletedAt: null, active: true }).distinct('_id')
    data.users = await User.countDocuments()
    data.activeUsers = await User.countDocuments({ active: true })
    data.cities = await City.countDocuments({ deletedAt: null })
    data.games = await Game.countDocuments({ cityId: { $in: activeCities }, active: true })
    data.credits = (await VirtualWallet.aggregate([{ $group: { _id: null, total: { $sum: '$balance' } } }]))[0]?.total || 0
    data.activity = await AdminActivityLog.find().sort('-createdAt').limit(6)
  } else {
    const recent = await Notification.find({ userId: { $in: [null, req.account._id] } }).sort('-createdAt').limit(3).lean()
    data.notifications = recent.map(({ readBy, ...n }) => ({ ...n, read: readBy.some(x => x.equals(req.account._id)) }))
  }
  res.json(data)
}
module.exports = { cities, games, results, predictions, transactions, users, user, notifications, activity, dashboard }
