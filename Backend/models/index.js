const mongoose = require('mongoose')
const { Schema } = mongoose
const id = ref => ({ type: Schema.Types.ObjectId, ref, required: true })
const str = { type: String, required: true }
const num = { type: Number, required: true }
function define(name, fields, indexes = []) {
  const schema = new Schema(fields, { timestamps: true, versionKey: false })
  for (const [keys, options] of indexes) schema.index(keys, options)
  return mongoose.model(name, schema)
}
const account = {
  fullName: str,
  email: { ...str, unique: true },
  passwordHash: { ...str, select: false },
  version: { type: Number, default: 0 },
  active: { type: Boolean, default: true }
}
const User = define('User', {
  ...account, username: { ...str, unique: true }, mobile: str, startingCredits: num, funded: { type: Boolean, default: false }
})
const Admin = define('Admin', account)
const City = define('City', {
  name: str, code: { ...str, unique: true }, active: { type: Boolean, default: true }, deletedAt: Date
})
const Game = define('Game', {
  cityId: id('City'), name: str, openTime: str, closeTime: str, deadline: str, resultTime: str,
  minNumber: num, maxNumber: num, multiplier: num, active: { type: Boolean, default: true },
  createdDate: str, revision: { type: Number, default: 0 }
}, [[{ cityId: 1, name: 1 }, { unique: true }]])
const round = { cityId: id('City'), gameId: id('Game'), date: str, cityName: str, gameName: str }
const Prediction = define('Prediction', {
  ...round, userId: id('User'), selectedNumber: num, points: num, multiplier: num,
  status: { type: String, enum: ['Processing', 'Pending', 'Won', 'Lost'], default: 'Processing' },
  reward: { type: Number, default: 0 }, evaluatedAt: Date, resultId: { type: Schema.Types.ObjectId, ref: 'Result' }
}, [[{ userId: 1, createdAt: -1 }], [{ gameId: 1, date: 1, status: 1 }], [{ date: 1 }]])
const Result = define('Result', {
  ...round, adminId: id('Admin'), winningNumber: num, publishedAt: Date,
  status: { type: String, enum: ['Published'], required: true }, settled: { type: Boolean, default: false }
}, [[{ gameId: 1, date: 1 }, { unique: true }], [{ cityId: 1, publishedAt: -1 }]])
const VirtualWallet = define('VirtualWallet', {
  userId: { ...id('User'), unique: true }, balance: { type: Number, default: 0 },
  // A single uncommitted ledger entry survives an interrupted standalone write.
  pending: { type: Schema.Types.Mixed, default: null }
})
const VirtualTransaction = define('VirtualTransaction', {
  userId: id('User'), key: { ...str, unique: true }, amount: num, balanceAfter: num, reason: str,
  predictionId: { type: Schema.Types.ObjectId, ref: 'Prediction' }
}, [[{ userId: 1, createdAt: -1 }]])
const Notification = define('Notification', {
  key: { ...str, unique: true }, type: str, title: str, message: str,
  userId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  readBy: [{ type: Schema.Types.ObjectId }]
}, [[{ userId: 1, createdAt: -1 }]])
const AdminActivityLog = define('AdminActivityLog', {
  adminId: id('Admin'), action: str, details: str, targetId: Schema.Types.ObjectId,
  key: { type: String, unique: true, sparse: true }
}, [[{ createdAt: -1 }]])
module.exports = { User, Admin, City, Game, Prediction, Result, VirtualWallet, VirtualTransaction, Notification, AdminActivityLog }
