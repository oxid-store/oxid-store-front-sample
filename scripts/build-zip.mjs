// Builds the storefront in same-origin mode and packs dist/ into storefront-theme.zip,
// ready to upload in OxidStore Admin (/admin/storefront). No external `zip` binary needed.
import { execSync } from 'node:child_process'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { crc32, deflateRawSync } from 'node:zlib'

// Limits enforced by OxidStore on theme uploads.
const MAX_ZIP = 50 * 1024 * 1024
const MAX_TOTAL = 100 * 1024 * 1024
const MAX_FILE = 25 * 1024 * 1024
const MAX_FILES = 2000
const OUTPUT = 'storefront-theme.zip'

// An empty VITE_API_URL overrides any value in .env: the theme calls the store that serves it.
execSync('npm run build', { stdio: 'inherit', env: { ...process.env, VITE_API_URL: '' } })

const files = readdirSync('dist', { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => join(entry.parentPath, entry.name))
  .map((path) => ({ path, name: path.slice('dist/'.length).replaceAll('\\', '/') }))
  .sort((a, b) => a.name.localeCompare(b.name))

function fail(message) {
  console.error(`build:zip failed: ${message}`)
  process.exit(1)
}

if (!files.some((f) => f.name === 'index.html')) fail('dist/index.html is missing')
// OxidStore refuses a theme without a versioned theme.json (source: public/theme.json).
if (!files.some((f) => f.name === 'theme.json')) fail('dist/theme.json is missing')
const theme = JSON.parse(readFileSync('dist/theme.json', 'utf8'))
if (!/^[a-z0-9-]{1,64}$/.test(theme.slug ?? '')) fail('theme.json: slug must use a-z, 0-9 and "-"')
if (!theme.name?.trim()) fail('theme.json: name is required')
if (!/^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?(\+[0-9A-Za-z.-]+)?$/.test(theme.version ?? '')) fail('theme.json: version must be SemVer')
if (files.length > MAX_FILES) fail(`${files.length} files, the limit is ${MAX_FILES}`)

const local = []
const central = []
let offset = 0
let total = 0

for (const file of files) {
  const data = readFileSync(file.path)
  if (data.length > MAX_FILE) fail(`${file.name} is larger than 25 MB`)
  total += data.length

  const name = Buffer.from(file.name, 'utf8')
  const packed = deflateRawSync(data, { level: 9 })

  // Fields shared by the local and central headers, from "version needed" to "extra length".
  const common = Buffer.alloc(26)
  common.writeUInt16LE(20, 0) // version needed
  common.writeUInt16LE(0x0800, 2) // UTF-8 names
  common.writeUInt16LE(8, 4) // deflate
  common.writeUInt32LE(0x00210000, 6) // fixed date (1980-01-01) keeps builds reproducible
  common.writeUInt32LE(crc32(data), 10)
  common.writeUInt32LE(packed.length, 14)
  common.writeUInt32LE(data.length, 18)
  common.writeUInt16LE(name.length, 22)

  const localHeader = Buffer.alloc(4)
  localHeader.writeUInt32LE(0x04034b50)
  local.push(localHeader, common, name, packed)

  const start = Buffer.alloc(6)
  start.writeUInt32LE(0x02014b50, 0)
  start.writeUInt16LE(20, 4) // version made by
  const end = Buffer.alloc(14)
  end.writeUInt32LE(offset, 10)
  central.push(start, common, end, name)

  offset += 4 + common.length + name.length + packed.length
}

const directory = Buffer.concat(central)
const footer = Buffer.alloc(22)
footer.writeUInt32LE(0x06054b50, 0)
footer.writeUInt16LE(files.length, 8)
footer.writeUInt16LE(files.length, 10)
footer.writeUInt32LE(directory.length, 12)
footer.writeUInt32LE(offset, 16)

const zip = Buffer.concat([...local, directory, footer])
if (total > MAX_TOTAL) fail('extracted theme is larger than 100 MB')
if (zip.length > MAX_ZIP) fail('ZIP is larger than 50 MB')

writeFileSync(OUTPUT, zip)
console.log(`\n${OUTPUT}: ${files.length} files, ${(zip.length / 1024).toFixed(0)} KB`)
console.log('Upload it in OxidStore Admin → Storefront (/admin/storefront).')
