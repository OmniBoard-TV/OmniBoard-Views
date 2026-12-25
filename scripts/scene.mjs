import { build } from 'esbuild'
import { readFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { sheetFor } from '../src/media.ts'
const read = (path) => readFile(path, 'utf8')
export const settings = {
  bundle: true,
  platform: 'browser',
  target: 'es2022',
  charset: 'utf8',
  legalComments: 'none',
}
const css = (
  await Promise.all(['desk', 'monitor', 'boards', 'layout'].map((name) => read('src/' + name + '.css')))
).join('\n')
export async function buildScene(info) {
  const custom = 'views/' + info.id + '.css'
  const styles = existsSync(custom) ? await read(custom) : ''
  const contents =
    'import { mount } from "./src/desk.ts"; import desk from "./views/' +
    info.id +
    '.ts"; mount(' +
    JSON.stringify(info) +
    ',desk)'
  const { outputFiles } = await build({
    ...settings,
    stdin: { contents, resolveDir: process.cwd(), loader: 'ts' },
    write: false,
  })
  const sheet = sheetFor(info.id)
  const mediaCss = sheet
    ? 'body{--sheet:url(data:image/webp;base64,' +
      (await readFile('media/' + sheet + '.webp')).toString('base64') +
      ')}'
    : ''
  const html =
    '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' +
    info.name +
    '</title><style>' +
    css +
    '\n' +
    styles +
    '\n' +
    mediaCss +
    '</style></head><body><main id="app"></main><script>' +
    outputFiles[0].text +
    '</script></body></html>'
  return html
}
