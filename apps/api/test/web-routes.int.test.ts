// Every address the web app calls must exist on the server; a missing one is a button that does nothing.
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { buildApp } from '../src/main.js'

const web = join(__dirname, '../../web')
const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    if (['node_modules', '.next', '__tests__'].includes(name)) return []
    const path = join(dir, name)
    return statSync(path).isDirectory() ? files(path) : /\.tsx?$/.test(name) ? [path] : []
  })

let app: Awaited<ReturnType<typeof buildApp>>
beforeAll(async () => { app = await buildApp() })
afterAll(async () => { await app.close() })

it('has a server route for every api call in the web app', async () => {
  const calls = files(web).flatMap((file) =>
    [...readFileSync(file, 'utf8').matchAll(/api\.(get|post|put|patch|delete)(?:<[^(]*?>)?\(\s*([`'])(\/api\/v1.*?)\2/g)].map(
      // `${id}` stands for one path segment; a trailing query builder is dropped.
      (m) => ({ method: m[1]!.toUpperCase(), url: m[3]!.replace(/\/\$\{[^}]*\}/g, '/x').replace(/(\$\{|\?).*$/, ''), file }),
    ),
  )
  expect(calls.length).toBeGreaterThan(80)
  const missing: string[] = []
  for (const c of calls) {
    const res = await app.inject({ method: c.method as 'GET', url: c.url })
    if (res.statusCode === 404) missing.push(`${c.method} ${c.url} (${c.file.slice(web.length + 1)})`)
  }
  expect([...new Set(missing)]).toEqual([])
})
