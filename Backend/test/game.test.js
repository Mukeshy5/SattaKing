const { test } = require('node:test')
const assert = require('node:assert/strict')
const crypto = require('node:crypto')
const mongoose = require('mongoose')
const db = 'citypick_test_' + crypto.randomBytes(10).toString('hex')
Object.assign(process.env, {
  NODE_ENV: 'test', MONGO_DB: db, MONGO_URI: 'mongodb://localhost:27017',
  JWT_SECRET: crypto.randomBytes(48).toString('hex'), ADMIN_EMAIL: 'test@example.org',
  ADMIN_PASSWORD: crypto.randomBytes(12).toString('hex'), STARTING_CREDITS: '1000',
  CLIENT_ORIGINS: 'http://localhost:5173'
})
const calendar = require('../utils/time')
const date = calendar.clock().date
let time = '10:00'
calendar.clock = () => ({ date, time })
const { start } = require('../server')
const { Prediction, Result, VirtualTransaction, AdminActivityLog, Notification, VirtualWallet } = require('../models')
const { recover } = require('../services/rounds')
const { remind } = require('../services/events')

test('real MongoDB, authentication, scheduling and settlement', { timeout: 45000 }, async t => {
  const app = await start(0)
  t.after(async () => {
    try {
      if (mongoose.connection.name === db && /^citypick_test_[a-f\d]{20}$/.test(db)) await mongoose.connection.dropDatabase()
    } finally { await app.close() }
  })
  const base = 'http://127.0.0.1:' + app.server.address().port
  function client() {
    let cookie = ''
    return async function request(path, method = 'GET', body, expected = 200) {
      const r = await fetch(base + '/api' + path, { method,
        headers: { 'Content-Type': 'application/json', cookie, 'X-CityPick': '1' },
        body: body && JSON.stringify(body) })
      if (r.headers.has('set-cookie')) cookie = r.headers.get('set-cookie').split(';')[0]
      const data = r.status === 204 ? null : await r.json()
      assert.equal(r.status, expected, method + ' ' + path + ' ' + JSON.stringify(data))
      return data
    }
  }
  const admin = client()
  const user = client()
  const password = 'Test-only-pass'
  await user('/auth/me', 'GET', null, 401)
  await admin('/auth/login', 'POST', { role: 'admin', identifier: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD })
  const person = await user('/auth/register', 'POST', { username: 'player_test', email: 'player@example.org',
    fullName: 'Test Player', mobile: '9876543210', password, confirmPassword: password }, 201)
  assert.equal((await user('/auth/me')).balance, 1000)
  await user('/admin/cities', 'POST', {}, 403)
  await user('/admin/results', 'POST', {}, 403)
  await admin('/admin/results', 'POST', { date, winningNumber: 10 }, 400)
  const create = async (name, code) => {
    const city = await admin('/admin/cities', 'POST', { name, code }, 201)
    const game = await admin('/admin/games', 'POST', { cityId: city._id, name: 'Daily',
      openTime: '09:00', deadline: '10:10', closeTime: '10:15', resultTime: '10:30',
      minNumber: 0, maxNumber: 99, multiplier: 3 }, 201)
    return { cityId: city._id, gameId: game._id, date }
  }
  const a = await create('Test City One', 'T1')
  const b = await create('Test City Two', 'T2')
  assert.equal((await user('/games'))[0].state, 'Open')
  const pick = { ...a, selectedNumber: 7, points: 50 }
  await user('/predictions', 'POST', { ...pick, cityId: b.cityId }, 404)
  await user('/predictions', 'POST', { ...pick, points: 1001 }, 409)
  await user('/predictions', 'POST', { ...pick, selectedNumber: 100 }, 400)
  await user('/predictions', 'POST', pick, 201)
  await user('/predictions', 'POST', { ...pick, selectedNumber: 8 }, 201)
  await user('/predictions', 'POST', { ...pick, ...b }, 201)
  assert.equal((await user('/results?status=Pending')).total, 2)
  assert.equal((await user('/auth/me')).balance, 850)
  await admin('/admin/cities/' + a.cityId, 'DELETE', null, 409)
  const result = { ...a, winningNumber: 7 }
  await admin('/admin/results', 'POST', result, 409)
  await remind()
  await remind()
  assert.equal(await Notification.countDocuments({ type: 'deadline' }), 2)
  time = '10:10'
  await user('/predictions', 'POST', pick, 409)
  time = '10:30'
  await admin('/admin/results', 'POST', { ...result, cityId: b.cityId }, 404)
  await admin('/admin/results', 'POST', result, 201)
  await admin('/admin/results', 'POST', result, 409)
  assert.equal((await user('/auth/me')).balance, 1000)
  assert.equal((await user('/results/city/' + a.cityId)).total, 1)
  assert.equal((await user('/results/city/' + b.cityId)).total, 0)
  assert.equal((await user('/wallet/transactions')).total, 5)
  assert.equal((await user('/predictions/my?status=Won')).total, 1)
  assert.equal((await admin('/admin/predictions?status=Lost')).total, 1)
  assert.equal((await user('/dashboard')).predictions, 3)
  assert.equal((await admin('/dashboard')).credits, 1000)
  assert.equal((await admin('/admin/users?q=player_test')).total, 1)
  assert.equal(await Prediction.countDocuments({ cityId: b.cityId, status: 'Pending' }), 1)
  // Simulate an interruption between wallet update and settlement completion.
  const winning = await Prediction.findOne({ status: 'Won' })
  await Prediction.updateOne({ _id: winning._id }, { $set: { status: 'Pending' } })
  await Result.updateOne({}, { $set: { settled: false } })
  const ledger = await VirtualTransaction.findOne({ key: 'reward:' + winning.id })
  await VirtualWallet.updateOne({ userId: person._id }, { $set: { pending: {
    key: ledger.key, amount: ledger.amount, reason: ledger.reason, predictionId: winning._id
  } } })
  await VirtualTransaction.deleteOne({ _id: ledger._id })
  await recover()
  assert.equal((await user('/auth/me')).balance, 1000)
  assert.equal(await VirtualTransaction.countDocuments(), 5)
  assert.equal(await AdminActivityLog.countDocuments({ action: 'Result published' }), 1)
  await admin('/admin/cities/' + a.cityId, 'DELETE')
  assert.equal((await user('/games')).length, 1)
  assert.equal((await user('/results')).total, 1)
  await admin('/admin/notifications', 'POST', { title: 'Test note', message: 'A test message' }, 201)
  const notice = (await user('/notifications')).items[0]
  await user('/notifications/' + notice._id + '/read', 'PATCH', {}, 204)
  assert.equal((await user('/notifications')).items[0].read, true)
  const accountPath = '/admin/users/' + person._id
  await admin(accountPath + '/status', 'PATCH', { active: false })
  await user('/auth/me', 'GET', null, 401)
  await admin(accountPath + '/status', 'PATCH', { active: true })
  await admin(accountPath + '/password', 'PATCH', { password: password + '2' })
  await user('/auth/login', 'POST', { identifier: 'player_test', password }, 401)
  await user('/auth/login', 'POST', { identifier: 'player_test', password: password + '2' })
  await user('/auth/logout', 'POST', {}, 204)
  await user('/auth/me', 'GET', null, 401)
})
