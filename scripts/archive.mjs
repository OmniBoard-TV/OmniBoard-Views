import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
const read = (path) => readFile(path, 'utf8')
// Refresh the offline gallery from the same catalog and assets served on the site.
export async function archive(items, folder = 'site/previews') {
  const template = await read('dist/index.html')
  const data = { catalog: { schemaVersion: 1, items }, files: {}, previews: {} }
  await mkdir('dist/previews', { recursive: true })
  const available = new Set(await readdir(folder))
  for (const item of items) {
    for (const suffix of ['.jpg', '-cover.jpg']) {
      const name = item.sha256 + suffix
      if (!available.has(name)) continue
      const bytes = await readFile(folder + '/' + name)
      if (folder !== 'dist/previews') await writeFile('dist/previews/' + name, bytes)
      data.previews[name] = 'data:image/jpeg;base64,' + bytes.toString('base64')
    }
  }
  for (const item of items) data.files[item.file] = await read('dist/' + item.file)
  const mark = 'data:image/svg+xml;base64,' + Buffer.from(await read('dist/mark.svg')).toString('base64')
  const style = await read('dist/site.css')
  const bundle = (await read('dist/site.js')).replaceAll('</script', '<\\/script')
  const inline = template
    .replaceAll('mark.svg', mark)
    .replace('class="brand" href="./"', 'class="brand" href="#library"')
    .replace(/<link rel="stylesheet" href="site.css"\s*\/?\s*>/, () => '<style>' + style + '</style>')
    .replace('<script src="site.js" defer></script>', '')
    .replace(
      '</body>',
      () =>
        '<script>window.viewArchive=' +
        JSON.stringify(data).replaceAll('<', '\\u003c') +
        '</script><script>' +
        bundle +
        '</script></body>',
    )
  await mkdir('release', { recursive: true })
  await writeFile('release/OmniBoard-Views.html', inline)
}
