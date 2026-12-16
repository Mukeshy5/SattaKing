const bcrypt = require('bcryptjs')
const { z } = require('zod')
const config = require('../config')
const { User, Admin, VirtualWallet, Notification } = require('../models')
const { profile, signIn, signOut } = require('../middleware/auth')
const { check } = require('../utils/errors')
const rules = require('../utils/validation')
const { clock } = require('../utils/time')
const { write } = require('../config/database')
const { fund } = require('../services/wallet')
const { log } = require('../services/events')

async function register(req, res) {
  const { fullName, username, email, mobile, password } = rules.register.parse(req.body)
  check(email !== config.ADMIN_EMAIL, 409, 'That email is unavailable.')
  const passwordHash = await bcrypt.hash(password, 12)
  const user = await write(async () => {
    const account = await User.create({ fullName, username, email, mobile, passwordHash, startingCredits: config.STARTING_CREDITS })
    await fund(account)
    return account
  })
  signIn(res, user, 'user')
  req.app.get('io').to('admin').emit('refresh')
  res.status(201).json(profile(user, 'user'))
}
async function login(req, res) {
  const { role, identifier, password } = rules.login.parse(req.body)
  const model = role === 'admin' ? Admin : User
  const match = role === 'admin' || identifier.includes('@') ? { email: identifier } : { username: identifier }
  const account = await model.findOne(match).select('+passwordHash')
  check(account?.active && await bcrypt.compare(password, account.passwordHash), 401, 'Incorrect credentials or disabled account.')
  signIn(res, account, role)
  res.json(profile(account, role))
}
async function logout(req, res) {
  const model = req.role === 'admin' ? Admin : User
  await model.updateOne({ _id: req.account._id, version: req.account.version }, { $inc: { version: 1 } })
  signOut(res)
  req.app.get('io').in(req.account.id).disconnectSockets()
  res.sendStatus(204)
}
async function password(req, res) {
  const input = z.strictObject({ currentPassword: z.string().min(1).max(72), password: rules.password }).parse(req.body)
  const model = req.role === 'admin' ? Admin : User
  const old = await model.findById(req.account._id).select('+passwordHash')
  check(await bcrypt.compare(input.currentPassword, old.passwordHash), 400, 'Current password is incorrect.')
  const passwordHash = await bcrypt.hash(input.password, 12)
  const account = await write(async () => {
    const changed = await model.findOneAndUpdate({ _id: old._id, version: req.account.version },
      { $set: { passwordHash }, $inc: { version: 1 } }, { returnDocument: 'after' })
    check(changed, 409, 'Session changed. Please sign in again.')
    if (req.role === 'admin') await log(old._id, 'Password changed', 'Administrator updated their password', old._id)
    return changed
  })
  signIn(res, account, req.role)
  req.app.get('io').in(account.id).disconnectSockets()
  res.json({ message: 'Password updated.' })
}
async function me(req, res) {
  const data = { ...profile(req.account, req.role), ...clock() }
  if (req.role === 'user') {
    data.balance = (await VirtualWallet.findOne({ userId: req.account._id }))?.balance ?? 0
    data.unread = await Notification.countDocuments({ userId: { $in: [null, req.account._id] }, readBy: { $ne: req.account._id } })
  }
  res.json(data)
}
module.exports = { register, login, logout, me, password }
