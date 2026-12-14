import { readdirSync, statSync } from 'node:fs'
const bytes = readdirSync('dist', { recursive: true }).reduce((total, f) => {
  const entry = statSync('dist/' + f)
  return total + (entry.isFile() ? entry.size : 0)
}, 0)
console.log('Total static payload', bytes, 'bytes')
if (bytes > 2500000) throw Error('Static payload over 2.5 MB')
