const { z } = require('zod')
const { City, Game, Result } = require('../models')
const { clock, dayOffset, roundState } = require('../utils/time')
const { STARTING_CREDITS } = require('../config')
const { id, date } = require('../utils/validation')

// Keep this read model independent of all player and administrator endpoints.
async function board(req, res) {
  const now = clock()
  const cities = await City.find({ active: true, deletedAt: null }).select('name code').sort('name').lean()
  const games = await Game.find({ active: true, cityId: { $in: cities.map(c => c._id) } })
    .select('cityId name openTime deadline closeTime resultTime minNumber maxNumber multiplier').sort('resultTime name').lean()
  const days = Array.from({ length: 7 }, (_, i) => dayOffset(now.date, i - 6))
  const published = { gameId: { $in: games.map(g => g._id) }, status: 'Published' }
  const [results, week] = await Promise.all([
    Result.aggregate([
      { $match: { ...published, date: { $lte: now.date } } },
      { $sort: { gameId: 1, date: -1 } },
      { $group: { _id: '$gameId', last: { $first: { date: '$date', winningNumber: '$winningNumber', publishedAt: '$publishedAt' } } } }
    ]),
    Result.find({ ...published, date: { $in: days } }).select('-_id gameId date winningNumber').lean()
  ])
  const numbers = new Map(week.map(r => [r.gameId + ':' + r.date, r.winningNumber]))
  const latest = new Map(results.map(r => [String(r._id), r.last]))
  const byId = new Map(cities.map(c => [String(c._id), { ...c, games: [] }]))
  for (const game of games) {
    const city = byId.get(String(game.cityId))
    const last = latest.get(String(game._id)) || null
    const state = roundState(game, last?.date === now.date, now)
    const recent = days.map(date => numbers.get(game._id + ':' + date) ?? null)
    city.games.push({ ...game, state, last, recent })
  }
  res.json({ ...now, days, startingCredits: STARTING_CREDITS, cities: [...byId.values()] })
}

async function history(req, res) {
  const input = z.strictObject({
    cityId: id.optional(), gameId: id.optional(), date: date.optional(),
    page: z.coerce.number().int().min(1).max(100000).default(1)
  }).parse(req.query)
  const cities = await City.distinct('_id', { active: true, deletedAt: null, ...(input.cityId && { _id: input.cityId }) })
  const games = await Game.distinct('_id', {
    active: true, cityId: { $in: cities }, ...(input.gameId && { _id: input.gameId })
  })
  const filter = {
    status: 'Published', cityId: { $in: cities }, gameId: { $in: games },
    date: input.date || { $lte: clock().date }
  }
  const size = 24
  const [items, total] = await Promise.all([
    Result.find(filter).select('cityId gameId cityName gameName date winningNumber publishedAt')
      .sort({ publishedAt: -1, _id: -1 }).skip((input.page - 1) * size).limit(size).lean(),
    Result.countDocuments(filter)
  ])
  res.json({ items, page: input.page, total, pages: Math.ceil(total / size) })
}
module.exports = { board, history }
