"use strict";
(() => {
  // site/contribute.ts
  function setupSubmission(items, published) {
    const modal = document.querySelector("#submit-view");
    const form = modal.querySelector("form");
    const feedback = modal.querySelector("[role=status]");
    const open = document.querySelector(".publish");
    const guide = modal.querySelector("a");
    guide.hidden = !published;
    open.onclick = () => modal.showModal();
    modal.querySelector(".dismiss").onclick = () => modal.close();
    form.onsubmit = async (event) => {
      event.preventDefault();
      const data = new FormData(form);
      const file = data.get("html");
      const field = (key) => String(data.get(key) || "").trim();
      try {
        if (!file.size || file.size > 2097152 || !file.name.toLowerCase().endsWith(".html"))
          throw Error("请选择不超过 2 MiB 的单文件 HTML。");
        const text = await file.text();
        const title = text.match(/<title>([^<>]+)<\/title>/)?.[1] || "";
        if (!title.trim() || title !== title.trim() || title.length > 32)
          throw Error("请使用不超过 32 字的 <title>视图名称</title>。");
        const id = field("id");
        if (items().some((i) => i.id === id)) throw Error("这个标识已被使用，请换一个。");
        const tags = field("tags").split(/[,，]/).map((t) => t.trim()).filter(Boolean);
        if (!tags.length || tags.length > 6 || tags.some((t) => t.length > 24))
          throw Error("请填 1 至 6 个标签，每个不超过 24 字。");
        const meta = {
          id,
          name: title,
          author: field("author"),
          category: field("category"),
          description: field("description"),
          tags,
          license: field("license"),
          version: "1.0.0"
        };
        if (!meta.category || !meta.description || !meta.author || /^omniboard$/i.test(meta.author) || [title, meta.author, meta.category, meta.description, ...tags].some((s) => /[<>\x00-\x1f]/.test(s)))
          throw Error("请使用自己的作者名，检查标签、名称和简介。");
        const link = document.createElement("a");
        link.download = "view.json";
        link.href = URL.createObjectURL(
          new Blob([JSON.stringify(meta, null, 2) + "\n"], { type: "application/json" })
        );
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 3e4);
        feedback.textContent = "已生成 view.json。将视图改名为 index.html，把两个文件放进 community/" + id + "/，通过 GitHub Pull Request 投稿。文件未上传。";
      } catch (e) {
        feedback.textContent = e instanceof Error ? e.message : "无法读取视图文件。";
      }
    };
  }

  // site/art.ts
  var palettes = [
    ["#2529da", "#dbfc63"],
    ["#ffd2bc", "#a33613"],
    ["#172f2e", "#c3eec9"],
    ["#d9cffd", "#481088"],
    ["#edfe93", "#2c3913"],
    ["#182343", "#8ee2ff"],
    ["#f6cde0", "#922355"],
    ["#eae5d9", "#111321"],
    ["#b9d9ee", "#0c384c"],
    ["#2e153c", "#ffad6e"],
    ["#ffe694", "#7a2905"],
    ["#c8e9e7", "#004c39"],
    ["#1e1c24", "#e2b0ff"],
    ["#ffb498", "#681606"],
    ["#c9d0ff", "#1b277b"],
    ["#301e16", "#ffd6a6"],
    ["#cde6a0", "#284f27"],
    ["#683a68", "#fee3ff"]
  ];
  function many(n, draw) {
    return Array.from({ length: n }, (_, i) => draw(i)).join("");
  }
  function art(index) {
    const [bg, ink] = palettes[index % palettes.length];
    const shapes = [
      () => many(
        26,
        (i) => '<rect x="-95" y="-56" width="190" height="112" rx="12" transform="rotate(' + i * 4 + ") scale(" + (1 - i * 0.027) + ')"/>'
      ),
      () => many(17, (i) => '<ellipse rx="60" ry="21" cy="' + (47 - i * 5.2) + '" transform="rotate(-23)"/>') + '<path d="M-96 -42h24m-12-12v24M85 20v28m-14-14h28"/>',
      () => many(
        5,
        (i) => '<g transform="translate(' + (i * 26 - 52) + " " + (28 - i * 14) + ')"><rect fill="' + bg + '" x="-44" y="-30" width="88" height="60" rx="3"/><path d="M-34 -20h14M34 20H20M-7 -9L7 0 -7 9Z"/></g>'
      ),
      () => many(
        13,
        (i) => '<path d="M-82 32 Q-41 -80 0 0 T82 -32" transform="translate(0 ' + (i * 6 - 36) + ')"/>'
      ),
      () => many(33, (i) => {
        const h = 7 + 42 * Math.abs(Math.sin(i * 0.45)) * Math.sin(i * 0.095);
        return '<path stroke-width="3" d="M' + (i * 6 - 96) + " " + -h + "v" + 2 * h + '"/>';
      }),
      () => many(15, (i) => '<circle cx="' + (i * 7 - 49) + '" cy="0" r="43" transform="rotate(-18)"/>'),
      () => many(
        3,
        (i) => '<g transform="translate(' + (i * 54 - 54) + ' 0)"><circle cy="-22" r="22"/><path d="M-26 35 Q0 -20 26 35Z"/></g>'
      ),
      () => '<g transform="skewX(-12)"><path stroke-width="5" d="M-80 -52h160v104H-80ZM0 -52L-18 52M0 -9h80"/><circle cx="-38" cy="-6" r="14"/><path d="M19 20h39M19 30h25"/></g>',
      () => many(
        22,
        (i) => '<circle cx="0" cy="0" r="' + (i * 2.9 + 5) + '" stroke-dasharray="96 24" transform="rotate(' + i * 11 + ')"/>'
      ),
      () => many(21, (i) => '<ellipse rx="19" ry="68" transform="rotate(' + i * 8.57 + ')"/>'),
      () => many(
        5,
        (i) => '<path stroke-width="5" d="M-69 ' + (i * 18 - 36) + "h" + (i % 2 ? 80 : 118) + 'm6 0h19"/>'
      ),
      () => many(
        14,
        (i) => '<path d="M-88 35 Q0 -100 88 35Z" transform="rotate(' + (i * 2 - 14) + ") scale(" + (1 - i * 0.05) + ')"/>'
      ),
      () => many(10, (i) => '<path d="M-26 -55L51 0 -26 55Z" transform="translate(' + (i * 9 - 47) + ' 0)"/>'),
      () => many(9, (i) => '<rect x="-70" y="-38" width="140" height="76" transform="rotate(' + i * 11.25 + ')"/>'),
      () => many(
        28,
        (i) => '<circle cx="' + (i % 7 * 24 - 72) + '" cy="' + (Math.floor(i / 7) * 24 - 36) + '" r="' + (i % 4 * 2 + 4) + '"/>'
      ),
      () => many(
        10,
        (i) => '<path d="M-60 -42h120 M0 -42v94" stroke-width="3" transform="translate(' + (i * 4 - 18) + " " + (i * 3 - 15) + ')"/>'
      ),
      () => '<path d="M-70 52L-11 -49L66 26Z" stroke-dasharray="4 4"/><circle cx="-11" cy="-49" r="12"/><circle cx="66" cy="26" r="12"/><path d="M-70 52l30 -9 -19 -18Z" fill="' + ink + '"/>',
      () => many(
        13,
        (i) => '<rect x="' + (i * 11 - 68) + '" y="' + (Math.cos(i * 0.6) * 28 - 22) + '" rx="4" width="8" height="44"/>'
      )
    ];
    return '<svg aria-hidden="true" viewBox="-180 -90 360 180" style="background:' + bg + '" preserveAspectRatio="xMidYMid meet"><g fill="none" stroke="' + ink + '" stroke-width="1.6">' + shapes[index % shapes.length]() + "</g></svg>";
  }

  // site/main.ts
  var byId = (id) => document.getElementById(id);
  var make = (tag, text = "", css = "") => {
    const el = document.createElement(tag);
    el.textContent = text;
    el.className = css;
    return el;
  };
  var grid = byId("grid");
  var results = byId("results");
  var query = byId("query");
  var dialog = byId("detail");
  var saved = byId("saved");
  var archive = window.viewArchive;
  var repo = "https://github.com/OmniBoard-TV/OmniBoard-Views";
  var all = [];
  var category = "全部";
  var onlySaved = false;
  var favorites = /* @__PURE__ */ new Set();
  try {
    for (const id of JSON.parse(localStorage.getItem("views:stars") || "[]")) favorites.add(id);
  } catch {
  }
  var hosted = location.protocol === "https:" && !archive;
  setupSubmission(() => all, hosted);
  if (!hosted) {
    document.querySelectorAll('a[href^="https://github.com/"]').forEach((a) => a.hidden = true);
    byId("src").hidden = true;
  }
  function showPreview(container, item, full = false) {
    const img = make("img");
    const file = item.sha256 + (full ? ".jpg" : "-cover.jpg");
    const fallback = () => {
      container.innerHTML = art(all.indexOf(item));
    };
    const url = archive ? archive.previews[file] : "previews/" + file;
    if (!url || !/^[a-f0-9]{64}$/.test(item.sha256)) return fallback();
    img.alt = item.name + (full ? " · 完整界面" : " · 工作区");
    img.decoding = "async";
    if (!full) img.loading = "lazy";
    img.onerror = () => {
      if (container.contains(img)) fallback();
    };
    img.src = url;
    container.replaceChildren(img);
  }
  function setupShowcase() {
    const area = byId("switches");
    const feature = document.querySelector(".feature");
    const title = byId("feature-title");
    const entries = ["code-film", "product", "storyboard", "cast"].map((id) => all.find((i) => i.id === id)).filter((item) => !!item);
    function select(item) {
      feature.href = title.href = "#" + item.id;
      feature.setAttribute("aria-label", "查看" + item.name);
      title.textContent = item.name + " ↗";
      showPreview(byId("art"), item, true);
      for (const b of area.querySelectorAll("button"))
        b.setAttribute("aria-pressed", String(b.dataset.id === item.id));
    }
    area.replaceChildren(
      ...entries.map((item) => {
        const b = make("button");
        b.dataset.id = item.id;
        b.title = item.name;
        b.setAttribute("aria-label", "展示" + item.name);
        b.onclick = () => select(item);
        return b;
      })
    );
    if (entries.length) select(entries[0]);
  }
  function render() {
    const q = query.value.trim().toLowerCase();
    const filtered = all.filter(
      (item) => (category === "全部" || item.category === category) && (!onlySaved || favorites.has(item.id)) && [item.name, item.author, item.description, item.category, item.id, ...item.tags].join(" ").toLowerCase().includes(q)
    );
    byId("total").textContent = filtered.length + " / " + all.length;
    results.replaceChildren();
    if (!filtered.length) {
      const reset = make("button", "查看全部");
      reset.onclick = () => {
        query.value = "";
        category = "全部";
        onlySaved = false;
        render();
      };
      results.append(onlySaved ? "没有匹配的收藏。 " : "未找到匹配的视图。 ", reset);
    }
    saved.setAttribute("aria-pressed", String(onlySaved));
    saved.textContent = (onlySaved ? "♥" : "♡") + " 收藏 " + favorites.size;
    byId("filters").replaceChildren(
      ...["全部", ...new Set(all.map((x) => x.category))].map((tag) => {
        const b = make("button", tag);
        b.setAttribute("aria-pressed", String(category === tag));
        b.onclick = () => {
          category = tag;
          render();
          Array.from(byId("filters").children).find((x) => x.textContent === tag)?.scrollIntoView({ block: "nearest" });
        };
        return b;
      })
    );
    grid.replaceChildren(
      ...filtered.map((item) => {
        const card = make("article"), link = make("a"), cover = make("div", "", "art"), copy = make("div", "", "copy");
        showPreview(cover, item);
        link.href = "#" + item.id;
        const line = make("div", "", "card-label");
        line.append(
          make("b", item.category),
          make("span", (item.official ? "官方" : "社区") + " · " + item.author)
        );
        copy.append(line, make("h3", item.name), make("p", item.description));
        link.append(cover, copy);
        const star = make("button", favorites.has(item.id) ? "♥" : "♡", "heart");
        star.setAttribute("aria-label", "收藏" + item.name);
        star.setAttribute("aria-pressed", String(favorites.has(item.id)));
        star.onclick = () => {
          if (favorites.has(item.id)) favorites.delete(item.id);
          else favorites.add(item.id);
          try {
            localStorage.setItem("views:stars", JSON.stringify([...favorites]));
          } catch {
          }
          render();
        };
        const actions = make("div", "", "card-tools");
        const more = make("a", "查看详情 ↗");
        more.href = link.href;
        const download = make("button", "下载 ↓");
        download.setAttribute("aria-label", "下载" + item.name);
        const feedback = make("span");
        feedback.setAttribute("role", "status");
        download.onclick = () => void downloadItem(item, download, feedback);
        actions.append(more, feedback, download);
        card.append(link, star, actions);
        return card;
      })
    );
  }
  async function verified(item) {
    let data;
    if (archive) {
      data = new TextEncoder().encode(archive.files[item.file]).buffer;
    } else {
      const res = await fetch(item.file);
      if (!res.ok) throw Error();
      data = await res.arrayBuffer();
    }
    const digest = Array.from(
      new Uint8Array(await crypto.subtle.digest("SHA-256", data)),
      (x) => x.toString(16).padStart(2, "0")
    ).join("");
    if (digest !== item.sha256 || data.byteLength !== item.bytes) throw Error();
    return data;
  }
  async function downloadItem(item, button, message, active = () => true) {
    button.disabled = true;
    message.textContent = "校验中…";
    try {
      const data = await verified(item);
      if (!active()) return;
      const link = make("a");
      link.download = item.name + ".html";
      link.href = URL.createObjectURL(new Blob([data], { type: "application/octet-stream" }));
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 3e4);
      message.textContent = message.id === "message" ? "已校验，请在桌面项目顶部点「＋」→「导入视图」。" : "已校验";
    } catch {
      if (active()) message.textContent = "下载失败，请重试";
    } finally {
      if (active()) button.disabled = false;
    }
  }
  function route() {
    const item = all.find((x) => x.id === location.hash.slice(1));
    if (!item) {
      dialog.close();
      return;
    }
    byId("title").textContent = item.name;
    byId("desc").textContent = item.description;
    showPreview(byId("detail-art"), item, true);
    byId("byline").textContent = [
      item.official ? "官方" : "社区",
      item.author,
      "v" + item.version,
      item.license
    ].join("  /  ");
    byId("tags").textContent = item.tags.map((t) => "#" + t).join("　");
    byId("permissions").textContent = "可读取画布文字和节点，保存本机草稿、定位节点，写入须确认。连接开发者服务后可访问额外项目数据。请先检查源码。";
    byId("digest").textContent = "SHA-256 · " + item.sha256;
    byId("src").href = repo + "/blob/main/" + (item.official ? "views/" + item.id + ".ts" : "community/" + item.id + "/index.html");
    const message = byId("message"), button = byId("download");
    message.textContent = "";
    const stage = byId("stage"), demo = byId("demo");
    const source = byId("source");
    source.open = false;
    byId("code").textContent = "";
    stage.replaceChildren();
    dialog.classList.remove("testing");
    demo.hidden = !item.official;
    demo.textContent = "试用示例";
    const current = () => dialog.open && location.hash === "#" + item.id;
    source.ontoggle = async () => {
      if (!source.open) return;
      try {
        const bytes = await verified(item);
        if (current()) byId("code").textContent = new TextDecoder().decode(bytes);
      } catch {
        if (current()) byId("code").textContent = "读取或校验失败，请重试。";
      }
    };
    demo.onclick = async () => {
      if (stage.childElementCount) {
        stage.replaceChildren();
        dialog.classList.remove("testing");
        demo.textContent = "试用示例";
        return;
      }
      if (!item.official) return;
      try {
        const bytes = await verified(item);
        if (!current()) return;
        const frame = make("iframe");
        frame.title = item.name + " · 示例试用";
        frame.sandbox.add("allow-scripts");
        frame.referrerPolicy = "no-referrer";
        frame.srcdoc = `<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; base-uri 'none'; form-action 'none'">` + new TextDecoder().decode(bytes);
        stage.replaceChildren(frame);
        dialog.classList.add("testing");
        demo.textContent = "结束试用";
      } catch {
        message.textContent = "读取或校验失败，请重试。";
      }
    };
    button.disabled = false;
    button.textContent = "下载视图 ↓　" + Math.ceil(item.bytes / 1024) + " KB";
    button.onclick = () => void downloadItem(item, button, message, current);
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  }
  byId("close").onclick = () => dialog.close();
  dialog.onclose = () => {
    if (dialog.open) return;
    byId("stage").replaceChildren();
    dialog.classList.remove("testing");
    if (all.some((i) => "#" + i.id === location.hash))
      history.replaceState(null, "", location.pathname + location.search);
  };
  byId("install").onclick = () => dialog.close();
  saved.onclick = () => {
    onlySaved = !onlySaved;
    render();
  };
  query.oninput = render;
  window.onhashchange = route;
  async function load() {
    try {
      const data = archive?.catalog ?? await (await fetch("catalog.json", { cache: "no-cache" })).json();
      all = data.items;
      setupShowcase();
      render();
      route();
      if (["#desktop", "#library", "#guide"].includes(location.hash)) {
        byId(location.hash.slice(1)).scrollIntoView();
      }
    } catch {
      const retry = make("button", "重新加载");
      retry.onclick = load;
      results.replaceChildren("目录暂时无法访问。 ", retry);
    }
  }
  void load();
})();
