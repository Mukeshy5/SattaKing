const { test } = require('node:test')
const assert = require('node:assert/strict')
const crypto = require('node:crypto')
const path = require('node:path')
const frontend = require('node:module').createRequire(path.resolve(__dirname, '../../Frontend/package.json'))
const { io } = frontend('socket.io-client')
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
  let app = await start(0)
  let live, guestLive
  t.after(async () => {
    live?.disconnect()
    guestLive?.disconnect()
    try {
      if (mongoose.connection.name === db && /^citypick_test_[a-f\d]{20}$/.test(db)) await mongoose.connection.dropDatabase()
    } finally { await app.close() }
  })
  let base = 'http://127.0.0.1:' + app.server.address().port
  function client() {
    let cookie = ''
    async function request(path, method = 'GET', body, expected = 200) {
      const r = await fetch(base + '/api' + path, { method,
        headers: { 'Content-Type': 'application/json', cookie, 'X-CityPick': '1' },
        body: body && JSON.stringify(body) })
      if (r.headers.has('set-cookie')) cookie = r.headers.get('set-cookie').split(';')[0]
      const data = r.status === 204 ? null : await r.json()
      assert.equal(r.status, expected, method + ' ' + path + ' ' + JSON.stringify(data))
      return data
    }
    request.socket = () => io(base, {
      transports: ['websocket'], extraHeaders: { Cookie: cookie }, reconnection: false,
    })
    return request
  }
  const admin = client()
  const user = client()
  const guest = client()
  assert.deepEqual((await guest('/public/board')).cities, [])
  assert.equal((await guest('/public/results')).total, 0)
  for (const path of ['/admin/users', '/wallet/transactions', '/predictions/my', '/notifications', '/results']) {
    await guest(path, 'GET', null, 401)
  }
  await guest('/predictions', 'POST', {}, 401)
  await guest('/admin/results', 'POST', {}, 401)
  const password = 'Test-only-pass'
  await user('/auth/me', 'GET', null, 401)
  await admin('/auth/login', 'POST', { role: 'admin', identifier: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD })
  const person = await user('/auth/register', 'POST', { username: 'player_test', email: 'player@example.org',
    fullName: 'Test Player', mobile: '9876543210', password, confirmPassword: password }, 201)
  assert.equal((await user('/auth/me')).balance, 1000)
  live = user.socket()
  await new Promise((resolve, reject) => {
    live.once('connect', resolve)
    live.once('connect_error', reject)
  })
  const refreshed = new Promise(resolve => live.once('refresh', resolve))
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
  await refreshed
  assert.equal((await user('/notifications')).total, 2)
  t.diagnostic('An authenticated Socket.IO client received a live update and reloaded the persisted notifications.')
  live.disconnect()
  const b = await create('Test City Two', 'T2')
  const noGame = await admin('/admin/cities', 'POST', { name: 'Not scheduled', code: 'NOS' }, 201)
  const before = await guest('/public/board')
  assert.equal(before.cities.length, 3)
  assert.equal(before.startingCredits, 1000)
  assert.equal(before.days.length, 7)
  assert.equal(before.days[6], date)
  assert.deepEqual(before.cities.find(c => c._id === a.cityId).games[0].recent, Array(7).fill(null))
  assert.deepEqual(before.cities.find(c => c._id === noGame._id).games, [])
  assert.equal(before.cities.find(c => c._id === a.cityId).games[0].last, null)
  await admin('/admin/cities/' + noGame._id, 'DELETE')
  await admin('/admin/cities/' + b.cityId, 'PUT', { name: 'Test City Two', code: 'T2', active: false })
  assert.equal((await guest('/public/board')).cities.length, 1)
  assert.equal((await user('/games')).length, 1)
  await admin('/admin/cities/' + b.cityId, 'PUT', { name: 'Test City Two', code: 'T2', active: true })
  assert.equal((await user('/games'))[0].state, 'Open')
  const pick = { ...a, selectedNumber: 7, points: 50 }
  await user('/predictions', 'POST', { ...pick, cityId: b.cityId }, 404)
  await user('/predictions', 'POST', { ...pick, points: 1001 }, 409)
  await user('/predictions', 'POST', { ...pick, selectedNumber: 100 }, 400)
  await user('/predictions', 'POST', pick, 201)
  await user('/predictions', 'POST', { ...pick, selectedNumber: 8 }, 201)
  await user('/predictions', 'POST', { ...pick, ...b }, 201)
  await admin('/admin/games/' + a.gameId, 'PUT', { cityId: a.cityId, name: 'Daily', openTime: '09:00',
    deadline: '10:10', closeTime: '10:15', resultTime: '10:30', minNumber: 0, maxNumber: 99, multiplier: 5 })
  assert.equal((await user('/results?status=Pending')).total, 2)
  assert.equal((await user('/auth/me')).balance, 850)
  await admin('/admin/cities/' + a.cityId, 'DELETE', null, 409)
  const result = { ...a, winningNumber: 7 }
  await admin('/admin/results', 'POST', result, 409)
  assert.equal((await guest('/public/results')).total, 0)
  await guest('/public/results?status=Pending', 'GET', null, 400)
  await remind()
  await remind()
  assert.equal(await Notification.countDocuments({ type: 'deadline' }), 2)
  time = '10:10'
  await user('/predictions', 'POST', pick, 409)
  time = '10:30'
  await admin('/admin/results', 'POST', { ...result, cityId: b.cityId }, 404)
  guestLive = io(base + '/public', { transports: ['websocket'], reconnection: false })
  await new Promise((resolve, reject) => {
    guestLive.once('connect', resolve)
    guestLive.once('connect_error', reject)
  })
  const event = new Promise(resolve => guestLive.once('board:changed', resolve))
  await admin('/admin/results', 'POST', result, 201)
  assert.equal(await event, undefined)
  guestLive.disconnect()
  const after = await guest('/public/board')
  const visible = after.cities.find(c => c._id === a.cityId).games[0]
  assert.equal(visible.multiplier, 5)
  assert.equal(visible.minNumber, 0)
  assert.equal(visible.maxNumber, 99)
  assert.deepEqual(visible.recent, [null, null, null, null, null, null, 7])
  assert.equal(visible.last.winningNumber, 7)
  assert.equal(visible.state, 'Published')
  assert.equal(after.cities.find(c => c._id === b.cityId).games[0].last, null)
  const archive = await guest('/public/results?cityId=' + a.cityId + '&gameId=' + a.gameId + '&date=' + date)
  assert.equal(archive.items[0].winningNumber, 7)
  assert.equal((await guest('/public/results?cityId=' + b.cityId)).total, 0)
  assert.doesNotMatch(JSON.stringify([after, archive]), /adminId|userId|password|email|selectedNumber|points|settled|revision/)
  t.diagnostic('Anonymous live results show only public fields for the selected round. Account and prediction routes still require a session.')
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
  await app.close()
  app = await start(0)
  base = 'http://127.0.0.1:' + app.server.address().port
  assert.equal((await user('/auth/me')).balance, 1000)
  assert.equal((await user('/results')).items[0].winningNumber, 7)
  assert.equal((await user('/predictions/my')).total, 3)
  assert.equal((await admin('/admin/activity-logs')).items[0].adminId.email, process.env.ADMIN_EMAIL)
  t.diagnostic('Restart preserved account sessions, predictions, wallet balance, results and admin audit records.')
  await admin('/admin/cities/' + a.cityId, 'DELETE')
  assert.equal((await guest('/public/results')).total, 0)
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
