const { VirtualWallet, VirtualTransaction, User } = require('../models')
const { check } = require('../utils/errors')

async function flush(wallet) {
  if (!wallet?.pending) return
  const { key } = wallet.pending
  await VirtualTransaction.updateOne({ key }, {
    $setOnInsert: { ...wallet.pending, userId: wallet.userId, balanceAfter: wallet.balance }
  }, { upsert: true })
  await VirtualWallet.updateOne({ _id: wallet._id, 'pending.key': key }, { $set: { pending: null } })
}

// Store the journal intent and the balance change in the same atomic document update.
// Retrying after a crash first finishes the journal, then checks its unique idempotency key.
async function transfer(userId, key, amount, reason, predictionId) {
  await flush(await VirtualWallet.findOne({ userId, pending: { $ne: null } }))
  if (await VirtualTransaction.exists({ key })) return true
  const wallet = await VirtualWallet.findOneAndUpdate({
    userId, pending: null, balance: { $gte: Math.max(0, -amount), $lte: Number.MAX_SAFE_INTEGER - Math.max(0, amount) }
  }, {
    $inc: { balance: amount }, $set: { pending: { key, amount, reason, predictionId } }
  }, { returnDocument: 'after' })
  if (!wallet) return false
  await flush(wallet)
  return true
}
async function fund(user) {
  await VirtualWallet.updateOne({ userId: user._id }, { $setOnInsert: { balance: 0 } }, { upsert: true })
  check(await transfer(user._id, 'welcome:' + user.id, user.startingCredits, 'Welcome credits'), 500, 'Wallet could not be initialized.')
  await User.updateOne({ _id: user._id }, { $set: { funded: true } })
}
module.exports = { fund, flush, transfer }
