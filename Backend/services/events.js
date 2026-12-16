const { randomUUID } = require('node:crypto')
const { Notification, AdminActivityLog, Game, Result } = require('../models')
const { clock, gameState } = require('../utils/time')

async function log(adminId, action, details, targetId, key) {
  const row = { adminId, action, details, targetId }
  if (!key) return AdminActivityLog.create(row)
  return AdminActivityLog.updateOne({ key }, { $setOnInsert: row }, { upsert: true })
}
async function notify(type, title, message, key = randomUUID(), userId = null) {
  const result = await Notification.updateOne({ key }, {
    $setOnInsert: { type, title, message, userId }
  }, { upsert: true })
  return result.upsertedCount
}
async function remind() {
  const now = clock()
  let changes = 0
  const minutes = time => Number(time.slice(0, 2)) * 60 + Number(time.slice(-2))
  const games = await Game.find({ active: true, openTime: { $lte: now.time }, deadline: { $gt: now.time } }).populate('cityId')
  for (const game of games) {
    if (gameState(game, false, now) !== 'Open' || minutes(game.deadline) - minutes(now.time) > 10) continue
    const key = 'deadline:' + game.id + ':' + now.date + ':' + game.deadline
    if (await Notification.exists({ key }) || await Result.exists({ gameId: game._id, date: now.date })) continue
    changes += await notify('deadline', game.cityId.name + ' closes soon', game.name + ' accepts predictions until ' + game.deadline + ' IST today.', key)
  }
  return changes
}
module.exports = { log, notify, remind }
