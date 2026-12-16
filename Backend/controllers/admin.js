const { z } = require('zod')
const bcrypt = require('bcryptjs')
const rules = require('../utils/validation')
const { User, City, Game, Prediction } = require('../models')
const { log, notify } = require('../services/events')
const { check } = require('../utils/errors')
const { clock } = require('../utils/time')

async function saveCity(req) {
  const input = rules.city.parse(req.body)
  const key = req.params.id && rules.id.parse(req.params.id)
  const city = key ? await City.findOneAndUpdate({ _id: key, deletedAt: null }, { $set: input }, { returnDocument: 'after' }) : await City.create(input)
  check(city, 404, 'City not found.')
  await log(req.account._id, key ? 'City updated' : 'City added', city.name + ' (' + city.code + ') · ' + (city.active ? 'Enabled' : 'Disabled'), city._id)
  await notify('city', key ? 'City updated' : 'New city added', city.name + ' · ' + (city.active ? 'Active' : 'Inactive'))
  return city
}
async function deleteCity(req) {
  const cityId = rules.id.parse(req.params.id)
  check(!await Prediction.exists({ cityId, status: { $in: ['Processing', 'Pending'] } }), 409, 'Publish all outstanding results before removing this city.')
  const city = await City.findOneAndUpdate({ _id: cityId, deletedAt: null }, { $set: { active: false, deletedAt: new Date() } })
  check(city, 404, 'City not found.')
  await Game.updateMany({ cityId }, { $set: { active: false } })
  await log(req.account._id, 'City removed', city.name, cityId)
  await notify('city', 'City removed', city.name + ' is no longer available.')
  return { message: 'City removed.' }
}
async function saveGame(req) {
  const input = rules.game.parse(req.body)
  const city = await City.findOne({ _id: input.cityId, deletedAt: null })
  check(city, 404, 'City not found.')
  const key = req.params.id && rules.id.parse(req.params.id)
  let game
  if (key) {
    game = await Game.findOne({ _id: key, cityId: input.cityId })
    check(game, 404, 'This game does not belong to the chosen city.')
    if (input.minNumber !== game.minNumber || input.maxNumber !== game.maxNumber) {
      check(!await Prediction.exists({ gameId: key, status: { $in: ['Processing', 'Pending'] } }), 409, 'Finish pending rounds before changing the number range.')
    }
    game.set(input)
    game.revision++
    await game.save()
  } else {
    game = await Game.create({ ...input, createdDate: clock().date })
  }
  const details = city.name + ' · ' + game.name + (game.active ?
    ' · ' + game.openTime + '–' + game.closeTime + ' IST · Deadline ' + game.deadline + ' · Result ' + game.resultTime : ' · Disabled')
  await log(req.account._id, key ? 'Game updated' : 'Game added', details + ' · ' + game.minNumber + '–' + game.maxNumber + ' · ' + game.multiplier + '×', game._id)
  await notify('game', key ? 'Game schedule updated' : 'New game added', details)
  return game
}
async function manageUser(req) {
  const id = rules.id.parse(req.params.id)
  const reset = req.path.endsWith('/password')
  const update = reset ? { passwordHash: await bcrypt.hash(z.strictObject({ password: rules.password }).parse(req.body).password, 12) }
    : z.strictObject({ active: z.boolean() }).parse(req.body)
  const user = await User.findByIdAndUpdate(id, { $set: update, $inc: { version: 1 } }, { returnDocument: 'after' })
  check(user, 404, 'User not found.')
  const action = reset ? 'Password reset' : user.active ? 'Account activated' : 'Account deactivated'
  await log(req.account._id, action, '@' + user.username, user._id)
  await notify('account', action, 'An administrator updated your account.', undefined, user._id)
  return { message: action }
}
async function announce(req) {
  const { title, message } = z.strictObject({ title: rules.text(100), message: rules.text(600) }).parse(req.body)
  await notify('announcement', title, message)
  await log(req.account._id, 'Announcement sent', title)
  return { message: 'Announcement sent.' }
}
module.exports = { saveCity, deleteCity, saveGame, manageUser, announce }
