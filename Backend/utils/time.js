// All rounds use the Asia/Kolkata calendar, independent of the server timezone.
function clock(now = Date.now()) {
  const iso = new Date(now + 330 * 60000).toISOString()
  return { date: iso.slice(0, 10), time: iso.slice(11, 16) }
}
function dayOffset(date, n) {
  return new Date(Date.parse(date) + n * 86400000).toISOString().slice(0, 10)
}
function gameState(game, published, now = clock()) {
  if (!game.active || !game.cityId?.active || game.cityId.deletedAt) return 'Inactive'
  return roundState(game, published, now)
}
function roundState(game, published, now) {
  if (published) return 'Published'
  if (now.time < game.openTime) return 'Upcoming'
  if (now.time < game.deadline) return 'Open'
  if (now.time < game.closeTime) return 'Locked'
  return 'Closed'
}
module.exports = { clock, dayOffset, gameState, roundState }
