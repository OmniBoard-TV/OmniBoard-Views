<div align="center">

<img src="site/mark.svg" width="58" alt="" />

# OmniBoard Views

**画布视图社区**　·　为 OmniBoard 桌面画布挑选、试用和分享创作工具

[浏览全部视图](https://omniboard-tv.github.io/OmniBoard-Views/#library)　 / 　[下载桌面版](https://omniboard-tv.github.io/OmniBoard-Views/#desktop)　 / 　[离线合集](https://github.com/OmniBoard-TV/OmniBoard-Views/releases/latest)　 / 　[投稿](CONTRIBUTING.md)　 / 　[反馈](https://github.com/OmniBoard-TV/OmniBoard-Views/issues)

</div>

[![打开画布视图社区，体验代码成片](docs/community.jpg)](https://omniboard-tv.github.io/OmniBoard-Views/#code-film)

| [**商品摄影棚**](https://omniboard-tv.github.io/OmniBoard-Views/#product) | [**分镜导演台**](https://omniboard-tv.github.io/OmniBoard-Views/#storyboard) | [**角色设定集**](https://omniboard-tv.github.io/OmniBoard-Views/#cast) |
| :---: | :---: | :---: |
| [![商品摄影棚](site/previews/eb8a07b8a15874e37ebb9c425ad043d0aa6b23e8210da3cbef0ccb0dfa78b7db-cover.jpg)](https://omniboard-tv.github.io/OmniBoard-Views/#product) | [![分镜导演台](site/previews/1408c448826fb8ce5d0e2749c8c1bab61890b3fe08a89da87b34dcdf325e1e45-cover.jpg)](https://omniboard-tv.github.io/OmniBoard-Views/#storyboard) | [![角色设定集](site/previews/aa753d26fd209c796c8ead6e9e1075d5eab0f11f43e06e6a406fec83a7a397be-cover.jpg)](https://omniboard-tv.github.io/OmniBoard-Views/#cast) |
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

## 1.2 版创作台

用「场记与接戏」并排或滑动比对同场镜头，直接在差异行里修改道具位置。点「漫画排版台」的对白按钮可单看构图，在「商品摄影棚」打开细节放大后可以移动查看材质。示例画面已随 HTML 打包。点击预览区右上角的展开图标进入专注模式，按 Esc 返回。下方「输出内容」可以核对即将写入画布的文本。

- 镜头和字幕支持播放及拖动进度，点时间轴上的片段即可切换编辑对象。
- 在多画幅适配中拖动取景框调整焦点，在机位走位图中拖动演员和机位标记。也可以直接修改坐标。
- 支持参考图的视图可从本机选择 PNG、JPEG 或 WebP。图片只在当前预览中使用，不会上传或存入草稿。内置示意图用于预演，实际出片由画布节点完成。
- 新视图会展示可编辑的示例，点击「清空」可从头开始。已保存的草稿会优先恢复。已导入的视图不会自动覆盖。需要独立试用时请重新导入。要保留原项目标签，可先导出旧版备份，再在「管理源码」中选择「替换 HTML 文件」并核对后保存。替换会更新本机引用该视图的所有项目。

## 使用视图

1. 在社区按场景筛选，打开详情。官方视图可以在隔离的示例环境中试用，不会连接真实项目。
2. 桌面版 0.6.13 可从项目顶部「视图」下载文件或直接导入。每次打开或刷新社区，封面和大图随视图文件版本自动匹配。离线可导入 18 个随附的官方视图，社区投稿首次导入需要联网。首页「视图」也可以管理本机视图。已有 HTML 时，在项目中点「＋」→「导入视图」。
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

- 预览图使用视图文件的 SHA-256 命名。只在审核代码后运行 `npm run capture:previews`，再执行 `npm run build`，检查新增截图。无对应截图的视图会显示默认封面。
- `dist/` 是可以直接托管的静态网站。目录使用 `catalog.json`，每个文件按内容哈希命名并以纯文本形式存储。下载时校验 SHA-256 和字节数并恢复 HTML 后缀。
- `release/OmniBoard-Views.html` 内嵌整个社区目录，可以离线打开、试用和下载。收藏仅保存在当前浏览器。
- GitHub Pages 使用 gh-pages 分支根目录。发布前运行测试，将 dist 目录的文件发布到该分支。保留仍被已发布目录引用的哈希包。官方内容可同步至对象存储，镜像文件字节应与目录完全一致。
- 投稿通过 Pull Request 审核。桌面端从 GitHub 获取审核通过的社区文件，按目录内的摘要校验后交给本地导入流程。「场景速记」是演示这个流程的教学示例。社区投稿不会自动获得官方身份，也不会在社区网站运行。正式发布前核实作者、许可、外部请求、权限和示例内容。

## 许可

社区网站、开发示例与官方视图源码采用 [MIT](LICENSE)。各社区视图以自己的许可声明为准。OmniBoard 桌面主程序、服务端和品牌资源不属于本仓库。
