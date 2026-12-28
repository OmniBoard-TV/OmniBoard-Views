# 分享一个视图

想先讨论创作场景或展示成果，可以在 [Discussions](https://github.com/OmniBoard-TV/OmniBoard-Views/discussions) 发帖。遇到视图问题，请用[反馈表单](https://github.com/OmniBoard-TV/OmniBoard-Views/issues/new/choose)，附上视图版本和复现步骤，先移除私人素材和密钥。

1. 从桌面端导出单文件 HTML，或者复制 [场景速记](community/scene-notes/index.html) 开始开发。清理真实项目文字、密钥、账号、私有地址和个人笔记。
2. 在社区点「投稿视图」，选择文件，填写作者、唯一标识、分类、简介、标签与许可。页面只在本机解析标题，生成 `view.json`。原文件不会上传。
3. 创建 `community/<id>/`，放入 `index.html` 与 `view.json`，并附上适用的许可文本。格式可参考 [view.json 示例](community/scene-notes/view.json)。标识使用小写字母开头的 2 至 48 位小写字母、数字或连字符。
4. 运行 `npm ci`、`npm test`，然后在桌面项目中验证首次打开、空画布、草稿重开、拒绝写入和关闭后的行为。
5. 发起 Pull Request，附上无私密信息的截图、读写范围和验证结果。更新同一视图时沿用 ID，递增版本号，说明数据格式变化。

## 审核

- HTML 上限 2 MiB，包含完整的内联脚本和样式。使用 UTF-8，标题与名称完全一致。避免外部脚本、动态执行代码或请求网络。
- 支持 MIT、Apache-2.0 和 BSD-3-Clause。作者有权发布代码以及图标、样例和其他随附内容。不得冒充官方作者。
- 对项目数据使用 textContent 和 value。只有在用户明确操作后才发起写入。取消时保留原稿。
- 投稿文件仅从 community 目录收录。不得修改官方视图清单、构建脚本和工作流来提升自己视图的权限。
- 目录校验只能发现部分问题，维护者仍需人工阅读源码和许可。合并后会生成带哈希的新文件，旧副本保持原样。
