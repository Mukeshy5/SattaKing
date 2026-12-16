const { Game, User, Prediction, Result, VirtualWallet } = require('../models')
const { transfer, fund, flush } = require('./wallet')
const { log, notify } = require('./events')
const { clock, gameState } = require('../utils/time')
const { check } = require('../utils/errors')

async function debit(p) {
  const paid = await transfer(p.userId, 'pick:' + p.id, -p.points, p.cityName + ' · Prediction', p._id)
  if (!paid) {
    await Prediction.deleteOne({ _id: p._id, status: 'Processing' })
    return false
  }
  p.status = 'Pending'
  await p.save()
  return true
}

async function predict(userId, input) {
  const game = await Game.findOne({ _id: input.gameId, cityId: input.cityId }).populate('cityId')
  check(game, 404, 'Select a game belonging to this city.')
  const now = clock()
  check(input.date === now.date && gameState(game, false, now) === 'Open', 409, 'Predictions are only accepted while this round is open today (IST).')
  check(input.selectedNumber >= game.minNumber && input.selectedNumber <= game.maxNumber, 400, 'Number outside the permitted range.')
  check(!await Result.exists({ gameId: game._id, date: input.date }), 409, 'This result has already been declared.')
  // Changing the game also conflicts with concurrent schedule edits on replica sets.
  await Game.updateOne({ _id: game._id }, { $inc: { revision: 1 } })
  const p = await Prediction.create({
    ...input, userId, cityName: game.cityId.name, gameName: game.name, multiplier: game.multiplier
  })
  check(await debit(p), 409, 'You do not have enough virtual credits.')
  return p
}

async function settle(result) {
  const label = result.cityName + ' · ' + result.gameName + ' · ' + result.date
  await log(result.adminId, 'Result published', label + ' → ' + result.winningNumber, result._id, 'result:' + result.id)
  await notify('result', result.cityName + ' result published', label + ' · Winning number ' + result.winningNumber, 'result:' + result.id)
  const outstanding = { gameId: result.gameId, cityId: result.cityId, date: result.date, status: 'Pending' }
  for (;;) {
    const batch = await Prediction.find(outstanding).limit(100)
    if (!batch.length) break
    for (const p of batch) {
      const won = p.selectedNumber === result.winningNumber
      const reward = won ? p.points * p.multiplier : 0
      if (won) check(await transfer(p.userId, 'reward:' + p.id, reward, p.cityName + ' · Correct prediction', p._id), 500, 'Reward could not be credited.')
      await notify('evaluation', won ? 'Correct prediction! +' + reward + ' credits' : 'Prediction evaluated',
        label + ' · You picked ' + p.selectedNumber + '. Winning number ' + result.winningNumber + '.', 'evaluate:' + p.id, p.userId)
      await Prediction.updateOne({ _id: p._id, status: 'Pending' }, {
        $set: { status: won ? 'Won' : 'Lost', evaluatedAt: new Date(), reward, resultId: result._id }
      })
    }
  }
  result.settled = true
  await result.save()
}
async function publish(adminId, input) {
  const game = await Game.findOne({ _id: input.gameId, cityId: input.cityId }).populate('cityId')
  check(game && !game.cityId.deletedAt, 404, 'Select a game belonging to the chosen city.')
  const now = clock()
  check(input.date >= game.createdDate, 400, 'This game did not exist on that date.')
  check(input.date < now.date || (input.date === now.date && now.time >= game.resultTime), 409, 'The declaration time has not arrived yet.')
  check(input.winningNumber >= game.minNumber && input.winningNumber <= game.maxNumber, 400, 'Winning number outside the permitted range.')
  check(!await Result.exists({ gameId: game._id, date: input.date }), 409, 'This result has already been published.')
  // A failed standalone write may be waiting for the next recovery tick.
  for (const p of await Prediction.find({ gameId: game._id, date: input.date, status: 'Processing' })) await debit(p)
  await Game.updateOne({ _id: game._id }, { $inc: { revision: 1 } })
  const result = await Result.create({
    ...input, adminId, publishedAt: new Date(), status: 'Published', cityName: game.cityId.name, gameName: game.name
  })
  await settle(result)
  return result
}
async function recover() {
  let count = 0
  for (const w of await VirtualWallet.find({ pending: { $ne: null } })) { await flush(w); count++ }
  for (const u of await User.find({ funded: false })) { await fund(u); count++ }
  for (const p of await Prediction.find({ status: 'Processing' })) { await debit(p); count++ }
  for (const r of await Result.find({ settled: false })) { await settle(r); count++ }
  return count
}
module.exports = { predict, publish, recover }
