const fs = require('node:fs')
const path = require('node:path')
const { randomBytes } = require('node:crypto')
const file = path.join(__dirname, '../.env')
if (!fs.existsSync(file) && process.env.NODE_ENV !== 'production') {
  const template = fs.readFileSync(file + '.example', 'utf8')
  fs.writeFileSync(file, template
    .replace('JWT_SECRET=', 'JWT_SECRET=' + randomBytes(48).toString('hex'))
    .replace('ADMIN_PASSWORD=', 'ADMIN_PASSWORD=' + randomBytes(18).toString('base64url')),
    { flag: 'wx', mode: 0o600 })
  console.log('Generated local credentials in Backend/.env')
}
