import { readdirSync, statSync } from 'node:fs'

let application = 0
let crests = 0
for (const file of readdirSync('dist', { recursive: true })) {
  const entry = statSync('dist/' + file)
  if (!entry.isFile()) continue
  if (file.startsWith('crests/')) crests += entry.size
  else application += entry.size
}
console.log({ application, crests, offlineTotal: application + crests })
if (application > 1500000) throw Error('Application over 1.5 MB')
if (crests > 2800000) throw Error('Offline crest library over 2.8 MB')
