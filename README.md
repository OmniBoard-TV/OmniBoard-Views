<div align="center">

<img src="site/mark.svg" width="58" alt="" />

# OmniBoard Views

**画布视图社区**　·　为 OmniBoard 桌面画布挑选、试用和分享创作工具

[浏览全部视图](https://omniboard-tv.github.io/OmniBoard-Views/#library)　 / 　[下载桌面版](https://omniboard-tv.github.io/OmniBoard-Views/#desktop)　 / 　[离线合集](https://github.com/OmniBoard-TV/OmniBoard-Views/releases/latest)　 / 　[投稿](CONTRIBUTING.md)　 / 　[创作交流](https://github.com/OmniBoard-TV/OmniBoard-Views/discussions)　 / 　[反馈](https://github.com/OmniBoard-TV/OmniBoard-Views/issues)

</div>

[![打开画布视图社区，体验代码成片](docs/community.jpg)](https://omniboard-tv.github.io/OmniBoard-Views/#code-film)

| [**商品摄影棚**](https://omniboard-tv.github.io/OmniBoard-Views/#product) | [**分镜导演台**](https://omniboard-tv.github.io/OmniBoard-Views/#storyboard) | [**角色设定集**](https://omniboard-tv.github.io/OmniBoard-Views/#cast) |
| :---: | :---: | :---: |
| [![商品摄影棚](site/previews/7f6206649ff78668e2fb81737459ad82d016a266d55cf9148906d84fc092ef98-cover.jpg)](https://omniboard-tv.github.io/OmniBoard-Views/#product) | [![分镜导演台](site/previews/921d31e9e8b75636377142adf799a865b61c145115e40cee6ccebd7f6a9feeeb-cover.jpg)](https://omniboard-tv.github.io/OmniBoard-Views/#storyboard) | [![角色设定集](site/previews/2f338355792548c3a76d960e1a57ae0f507ce3914dd1abc4a422b0f402e9fb76-cover.jpg)](https://omniboard-tv.github.io/OmniBoard-Views/#cast) |
| 布置灯光与机位 | 预演镜头与切换节奏 | 整理角色外观与设定 |

## 按创作场景查找

18 个官方创作台可以在线试用。另有一个 GitHub 社区投稿示例「场景速记」，可查看截图、检查源码或下载到本机。

| 场景 | 点击名称查看界面和下载文件 |
| :--- | :--- |
| 代码成片 | [代码成片](https://omniboard-tv.github.io/OmniBoard-Views/#code-film)　·　[片头字效台](https://omniboard-tv.github.io/OmniBoard-Views/#title-motion) |
| 电商广告 | [商品摄影棚](https://omniboard-tv.github.io/OmniBoard-Views/#product)　·　[口播提词器](https://omniboard-tv.github.io/OmniBoard-Views/#ugc)　·　[广告变体实验室](https://omniboard-tv.github.io/OmniBoard-Views/#campaign) |
| 影视短剧 | [分镜导演台](https://omniboard-tv.github.io/OmniBoard-Views/#storyboard)　·　[短剧编剧室](https://omniboard-tv.github.io/OmniBoard-Views/#series)　·　[场记与接戏](https://omniboard-tv.github.io/OmniBoard-Views/#continuity)　·　[机位走位图](https://omniboard-tv.github.io/OmniBoard-Views/#blocking)　·　[场景速记](https://omniboard-tv.github.io/OmniBoard-Views/#scene-notes) |
| 动画漫剧 | [角色设定集](https://omniboard-tv.github.io/OmniBoard-Views/#cast)　·　[漫画排版台](https://omniboard-tv.github.io/OmniBoard-Views/#comic) |
| 音乐视频 | [MV 节拍板](https://omniboard-tv.github.io/OmniBoard-Views/#mv) |
| 剪辑交付 | [字幕校对台](https://omniboard-tv.github.io/OmniBoard-Views/#subtitle)　·　[多画幅适配](https://omniboard-tv.github.io/OmniBoard-Views/#social)　·　[素材清点台](https://omniboard-tv.github.io/OmniBoard-Views/#assets)　·　[重拍区间表](https://omniboard-tv.github.io/OmniBoard-Views/#retake) |
| 知识内容 | [教学演示台](https://omniboard-tv.github.io/OmniBoard-Views/#lesson) |
| 游戏宣发 | [游戏预告剪辑台](https://omniboard-tv.github.io/OmniBoard-Views/#trailer) |

[场景设计说明](docs/scenes.md) · [开发接口](docs/sdk.md) · [最小示例](community/scene-notes/index.html)

## 1.3 版创作台

先选一组镜头，在「分镜导演台」里切到联系表调整顺序，再试着按帧调整片长。短剧的伏笔可以追到回收集，广告版本能并排比较，字幕可直接导入 SRT。点击「交付预览」核对要写进画布的内容。

- **桌面画布**　按 Ctrl+S 保存本项目草稿。写入前可以取消，确认后可定位到新节点。代码视频仍需在画布中生成或渲染。
- **单独打开 HTML**　按 Ctrl+S 下载 JSON 草稿，下次用同一视图的「打开草稿」继续。请在关闭页面之前保留文件。
- **回改**　用工具栏或 Ctrl+Z 撤销，Ctrl+Shift+Z 重做。文本框内保留系统原生撤销。点击预览区右上角的展开图标进入专注模式，Esc 退出。
- 支持参考图的视图可从本机选择 PNG、JPEG 或 WebP。图片只在当前预览中使用，不会上传或存入草稿。内置示意图用于预演，实际出片由画布节点完成。
- 新视图会展示可编辑的示例，点击「清空」可从头开始。已保存的草稿会优先恢复。已导入的视图不会自动覆盖。需要独立试用时请重新导入。要保留原项目标签，可先导出旧版备份，再在「管理源码」中选择「替换 HTML 文件」并核对后保存。替换会更新本机引用该视图的所有项目。

## 使用视图

1. 在社区按场景筛选，打开详情。官方视图可以在隔离的示例环境中试用，不会连接真实项目。
2. 桌面版 0.6.15 可从项目顶部「视图」下载文件或直接导入。每次打开或刷新社区，封面和大图随视图文件版本自动匹配。离线可导入 18 个随附的官方视图，社区投稿首次导入需要联网。首页或项目「视图」中可筛选「可更新」，查看新版并确认更新。已修改的副本会保留。需要回退时可在视图管理中恢复上一版。已有 HTML 时，在项目中点「＋」→「导入视图」。
3. 核对源码和权限后，信任并保存。视图里的草稿按项目和视图留在本机。写入节点会改变当前画布，请核对弹窗里的内容。

0.6.8 可手动导入 HTML 和写入成片脚本。带有新版社区接口的客户端还可以创建代码视频草稿，随后在原画布中执行生成和渲染。社区不提供模型、渲染算力、登录凭证或私人项目数据。

## 本地开发

使用 Node.js 24 和 npm。在仓库根目录运行以下命令。

```sh
npm ci
npm test
npm run preview
```

访问 http://127.0.0.1:4318/ 。浏览器回归测试可运行 `npx playwright install chromium` 和 `npm run test:browser`。已安装 Chrome 时可设置环境变量 `BROWSER_CHANNEL=chrome`。

## 构建与发布

`npm run build` 从 `views/index.ts` 和 `community/<id>/view.json` 生成目录，将每个官方视图及其依赖打包成独立 HTML。请通过修改源码和重建来更新目录。

- 预览图使用视图文件的 SHA-256 命名。在构建并审核代码后运行 `npm run capture:previews`，同时更新封面、大图和离线社区包。新投稿默认跳过，需逐份审阅，只有明确列入 `scripts/reviewed.mjs` 的版本才可加入自动截图和离线体验馆。
- 运行 `npm run review` 生成 `release/OmniBoard-Studio.html`，可断网搜索、切换和下载已审核的视图。切换保留当次页面内的编辑，关闭前请导出草稿。
- 运行 `npm run test:scenes` 做分场景操作和草稿往返验证，运行 `npm run test:review` 核对体验馆下载的内容。两者默认使用 Chrome。
- `dist/` 是可以直接托管的静态网站。目录使用 `catalog.json`，每个文件按内容哈希命名并以纯文本形式存储。下载时校验 SHA-256 和字节数并恢复 HTML 后缀。
- `release/OmniBoard-Views.html` 内嵌整个社区目录，可以离线打开、试用和下载。收藏仅保存在当前浏览器。
- GitHub Pages 使用 gh-pages 分支根目录。发布前运行测试，将 dist 目录的文件发布到该分支。保留仍被已发布目录引用的哈希包。官方内容可同步至对象存储，镜像文件字节应与目录完全一致。
- 投稿通过 Pull Request 审核。桌面端从 GitHub 获取审核通过的社区文件，按目录内的摘要校验后交给本地导入流程。「场景速记」是演示这个流程的教学示例。社区投稿不会自动获得官方身份，也不会在社区网站运行。正式发布前核实作者、许可、外部请求、权限和示例内容。

## 许可

社区网站、开发示例与官方视图源码采用 [MIT](LICENSE)。各社区视图以自己的许可声明为准。OmniBoard 桌面主程序、服务端和品牌资源不属于本仓库。
