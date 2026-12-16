const { z } = require('zod')
const id = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid ID.')
const date = z.iso.date()
const time = z.iso.time({ precision: -1 })
const text = max => z.string().trim().min(2).max(max).regex(/^[^<>\x00-\x1F]+$/u, 'Unsupported characters.')
const password = z.string().min(8).max(72).refine(s => Buffer.byteLength(s) <= 72, 'Use 72 bytes or fewer.')
const register = z.strictObject({
  fullName: text(80), username: z.string().trim().toLowerCase().regex(/^[a-z0-9_]{3,30}$/, 'Use 3–30 letters, numbers or underscores.'),
  mobile: z.string().trim().regex(/^\+?[0-9]{10,15}$/, 'Enter 10 to 15 digits.'),
  email: z.string().trim().toLowerCase().pipe(z.email().max(254)), password, confirmPassword: password
}).refine(v => v.password === v.confirmPassword, 'Passwords do not match.')
const login = z.strictObject({
  identifier: z.string().trim().toLowerCase().min(1).max(254), password: z.string().min(1).max(72),
  role: z.enum(['user', 'admin']).default('user')
})
const city = z.strictObject({
  name: text(60), code: z.string().trim().toUpperCase().regex(/^[A-Z0-9-]{2,12}$/, 'Use 2–12 letters, digits or hyphens.'), active: z.boolean().default(true)
})
const game = z.strictObject({
  cityId: id, name: text(60), openTime: time, closeTime: time, deadline: time, resultTime: time,
  minNumber: z.int().min(0).max(9999), maxNumber: z.int().min(1).max(9999),
  multiplier: z.int().min(1).max(100), active: z.boolean().default(true)
}).refine(v => v.minNumber < v.maxNumber, 'Maximum must exceed minimum.')
  .refine(v => v.openTime < v.deadline && v.deadline <= v.closeTime && v.closeTime <= v.resultTime,
    'Use opening < deadline ≤ closing ≤ declaration, on the same day (IST).')
const round = { gameId: id, cityId: id, date }
const prediction = z.strictObject({ ...round, selectedNumber: z.int().min(0).max(9999), points: z.int().min(1).max(1000000) })
const result = z.strictObject({ ...round, winningNumber: z.int().min(0).max(9999) })
module.exports = { id, date, text, password, register, login, city, game, prediction, result }
