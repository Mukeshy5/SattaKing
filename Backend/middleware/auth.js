const jwt = require('jsonwebtoken')
const { Admin, User } = require('../models')
const config = require('../config')
const { check } = require('../utils/errors')
const cookie = 'citypick_session'
const options = {
  httpOnly: true, secure: config.NODE_ENV === 'production',
  sameSite: config.COOKIE_SAME_SITE, path: '/'
}
function signIn(res, account, role) {
  const token = jwt.sign({ sub: account.id, role, v: account.version }, config.JWT_SECRET, {
    expiresIn: '12h', algorithm: 'HS256', issuer: 'citypick'
  })
  res.cookie(cookie, token, { ...options, maxAge: 43200000 })
}
function signOut(res) { res.clearCookie(cookie, options) }
async function verify(cookies) {
  let payload
  try {
    payload = jwt.verify(cookies[cookie], config.JWT_SECRET, { issuer: 'citypick', algorithms: ['HS256'] })
  } catch { check(false, 401, 'Please sign in to continue.') }
  const { role, sub, v, exp } = payload
  const model = role === 'admin' ? Admin : User
  const account = await model.findOne({ _id: sub, active: true, version: v })
  check(account, 401, 'Your session has expired or your account is disabled.')
  return { role, account, exp }
}
async function auth(req, res, next) {
  Object.assign(req, await verify(req.cookies))
  next()
}
const only = role => (req, res, next) => {
  check(req.role === role, 403, 'You do not have permission to do that.')
  next()
}
function profile(doc, role) {
  const { _id, fullName, email, username, mobile, active, createdAt } = doc
  return { _id, fullName, email, username, mobile, active, createdAt, role }
}
module.exports = { auth, only, profile, verify, signIn, signOut }
