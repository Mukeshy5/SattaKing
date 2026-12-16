const mongoose = require('mongoose')
const bcrypt = require('bcryptjs')
const models = require('../models')
const config = require('./index')
const { check } = require('../utils/errors')

let transactions = false
let tail = Promise.resolve()
// One writer on standalone MongoDB. Replica sets also commit the entire operation atomically.
function write(fn) {
  const task = tail.then(() => transactions ? mongoose.connection.transaction(fn) : fn())
  tail = task.catch(() => {})
  return task
}
async function connect() {
  mongoose.set('transactionAsyncLocalStorage', true)
  await mongoose.connect(config.MONGO_URI, {
    dbName: config.MONGO_DB, serverSelectionTimeoutMS: 6000,
    ...(config.MONGO_URI.includes('localhost') ? { family: 4 } : {})
  })
  const hello = await mongoose.connection.db.admin().command({ hello: 1 })
  transactions = Boolean(hello.setName || hello.msg === 'isdbgrid')
  await Promise.all(Object.values(models).map(model => model.init()))
  if (!await models.Admin.exists({})) {
    check(config.ADMIN_PASSWORD && Buffer.byteLength(config.ADMIN_PASSWORD) <= 72, 500, 'Set an initial ADMIN_PASSWORD (12–72 bytes)')
    await models.Admin.create({
      fullName: 'Administrator', email: config.ADMIN_EMAIL,
      passwordHash: await bcrypt.hash(config.ADMIN_PASSWORD, 12)
    })
  }
}
module.exports = { write, connect }
