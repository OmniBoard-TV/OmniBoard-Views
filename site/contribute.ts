import type { Item } from '../src/types'
export function setupSubmission(items: () => Item[], published: boolean) {
  const modal = document.querySelector<HTMLDialogElement>('#submit-view')!
  const form = modal.querySelector('form')!
  const feedback = modal.querySelector<HTMLElement>('[role=status]')!
  const open = document.querySelector<HTMLButtonElement>('.publish')!
  const guide = modal.querySelector<HTMLAnchorElement>('a')!
  guide.hidden = !published
  open.onclick = () => modal.showModal()
  modal.querySelector<HTMLButtonElement>('.dismiss')!.onclick = () => modal.close()
  form.onsubmit = async (event) => {
    event.preventDefault()
    const data = new FormData(form)
    const file = data.get('html') as File
    const field = (key: string) => String(data.get(key) || '').trim()
    try {
      if (!file.size || file.size > 2097152 || !file.name.toLowerCase().endsWith('.html'))
        throw Error('请选择不超过 2 MiB 的单文件 HTML。')
      const text = await file.text()
      const title = text.match(/<title>([^<>]+)<\/title>/)?.[1] || ''
      if (!title.trim() || title !== title.trim() || title.length > 32)
        throw Error('请使用不超过 32 字的 <title>视图名称</title>。')
      const id = field('id')
      if (items().some((i) => i.id === id)) throw Error('这个标识已被使用，请换一个。')
      const tags = field('tags')
        .split(/[,，]/)
        .map((t) => t.trim())
        .filter(Boolean)
      if (!tags.length || tags.length > 6 || tags.some((t) => t.length > 24))
        throw Error('请填 1 至 6 个标签，每个不超过 24 字。')
      const meta = {
        id,
        name: title,
        author: field('author'),
        category: field('category'),
        description: field('description'),
        tags,
        license: field('license'),
        version: '1.0.0',
      }
      if (
        !meta.category ||
        !meta.description ||
        !meta.author ||
        /^omniboard$/i.test(meta.author) ||
        [title, meta.author, meta.category, meta.description, ...tags].some((s) => /[<>\x00-\x1f]/.test(s))
      )
        throw Error('请使用自己的作者名，检查标签、名称和简介。')
      const link = document.createElement('a')
      link.download = 'view.json'
      link.href = URL.createObjectURL(
        new Blob([JSON.stringify(meta, null, 2) + '\n'], { type: 'application/json' }),
      )
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 30000)
      feedback.textContent =
        '已生成 view.json。将视图改名为 index.html，把两个文件放进 community/' +
        id +
        '/，通过 GitHub Pull Request 投稿。文件未上传。'
    } catch (e) {
      feedback.textContent = e instanceof Error ? e.message : '无法读取视图文件。'
    }
  }
}
