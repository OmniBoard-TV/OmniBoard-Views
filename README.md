# OmniBoard Views · 画布视图社区

[浏览并下载视图](https://aimerfeng.github.io/OmniBoard-Views/) · [离线包与官方合集](https://github.com/aimerfeng/OmniBoard-Views/releases/latest) · [提出需求或反馈问题](https://github.com/aimerfeng/OmniBoard-Views/issues)

为 OmniBoard 桌面画布分享独立的 HTML 视图。首发的「代码成片」把镜头、运动和时间编排成脚本，在支持的客户端里可创建代码视频草稿。

[官方视图和设计依据](docs/scenes.md) · [投稿指南](CONTRIBUTING.md) · [开发接口](docs/sdk.md) · [最小示例](community/scene-notes/index.html)

## 使用视图

1. 在社区按场景筛选，打开详情。官方视图可以在隔离的示例环境中试用，不会连接真实项目。
2. 下载 HTML 文件，打开 OmniBoard 桌面项目，点顶部「＋」→「导入视图」。有社区入口的客户端也可以直接从「视图社区」选择。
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

- `dist/` 是可以直接托管的静态网站。目录使用 `catalog.json`，每个文件按内容哈希命名并以纯文本形式存储。下载时校验 SHA-256 和字节数并恢复 HTML 后缀。
- `release/OmniBoard-Views.html` 内嵌整个社区目录，可以离线打开、试用和下载。收藏仅保存在当前浏览器。
- GitHub Pages 使用 gh-pages 分支根目录。发布前运行测试，将 dist 目录的文件发布到该分支。保留仍被已发布目录引用的哈希包。官方内容可同步至对象存储，镜像文件字节应与目录完全一致。
- 投稿通过 Pull Request 审核。桌面端从 GitHub 获取审核通过的社区文件，按目录内的摘要校验后交给本地导入流程。「场景速记」是演示这个流程的教学示例。社区投稿不会自动获得官方身份，也不会在社区网站运行。正式发布前核实作者、许可、外部请求、权限和示例内容。

## 许可

社区网站、开发示例与官方视图源码采用 [MIT](LICENSE)。各社区视图以自己的许可声明为准。OmniBoard 桌面主程序、服务端和品牌资源不属于本仓库。
