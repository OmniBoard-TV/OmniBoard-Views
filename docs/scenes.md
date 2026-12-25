# 官方视图清单与场景调研

设计参考了 [OiiOii 创作场景](https://www.oiioii.ai/zh/use-cases)、[创作角色和内容类型](https://www.oiioii.ai/zh/about)、[LibTV 视频创作分类](https://www.libtv.com/lp/ai-video)和 [LibTV 功能更新](https://www.libtv.com/feature-updates)。以下为 OmniBoard 自行设计的工作台，写回的是脚本、结构化文本或代码视频草稿。素材生成、智能识别和渲染由相应宿主或其他工具完成。

## 从创作环节确定视图

- [OiiOii 商品工作流](https://www.oiioii.ai/zh/ai-product-video-generator)区分主体动作和摄影机动作，[UGC 工作流](https://www.oiioii.ai/zh/ai-ugc-video-generator)强调口播与实物演示的配合。因此将商品展示、口播排练、广告版本组合分开。
- [OiiOii 短剧](https://www.oiioii.ai/zh/ai-short-drama-generator)涉及跨集人物及场景的一致性。短剧编剧室处理悬念，角色设定集记录造型，场记与接戏负责连续性检查。
- [LibTV 功能记录](https://www.libtv.com/feature-updates)列出分镜、机位预演、创意片头和片段重拍。对应工具在本地提供时间码、平面走位、字效播放和重拍区间计算。
- [OiiOii 自媒体与讲解](https://www.oiioii.ai/zh/faceless-ai-video-generator)将讲解和可见的演示动作配对。教学演示台把每项讲解与演示、检查问题和时长放在同一条记录里。

## 首批 18 个视图

| 顺序 | 视图 | 实际可完成的工作 |
| --- | --- | --- |
| 01 | [代码成片](../views/code-film.ts) | 编排镜头、预演文案节奏、回到画布中的已有作品，授权创建代码视频草稿 |
| 02 | [商品摄影棚](../views/product.ts) | 对齐卖点、主体动作、机位和光线，标记遗漏并生成时间表 |
| 03 | [分镜导演台](../views/storyboard.ts) | 将分行文稿拆为镜头，按帧率生成入出帧号 |
| 04 | [短剧编剧室](../views/series.ts) | 串联冲突和反转，按集号检查悬念回收 |
| 05 | [口播提词器](../views/ugc.ts) | 依据字数、语速与停顿估时并播放台词 |
| 06 | [广告变体实验室](../views/campaign.ts) | 将去重的开场、演示和行动文案交叉组合，限制本批数量 |
| 07 | [角色设定集](../views/cast.ts) | 建人物档案，检查重名和缺失造型，汇编三视图说明 |
| 08 | [漫画排版台](../views/comic.ts) | 按页预览宽窄格，检查对白是否过长 |
| 09 | [场记与接戏](../views/continuity.ts) | 回看相同场景上次记录，逐项比对服化、光线与道具 |
| 10 | [MV 节拍板](../views/mv.ts) | 根据 BPM 和拍号换算段落时长，输出无声画面节奏表 |
| 11 | [字幕校对台](../views/subtitle.ts) | 批量偏移时间轴、检查重叠与阅读速度、导出双语 SRT 文本 |
| 12 | [教学演示台](../views/lesson.ts) | 把课程编排为带章节时间码、演示动作和验收问题的步骤 |
| 13 | [游戏预告剪辑台](../views/trailer.ts) | 计算选段净时长、裁切区间和目标片长差值 |
| 14 | [多画幅适配](../views/social.ts) | 由原片尺寸与焦点计算各平台裁切矩形，预览可保留区域 |
| 15 | [素材清点台](../views/assets.ts) | 读取画布节点清单，按类型筛选，统计入选与补拍缺口 |
| 16 | [片头字效台](../views/title-motion.ts) | 设置色彩、字距和时长，播放逐字、滑入或渐显效果 |
| 17 | [机位走位图](../views/blocking.ts) | 拖拽机位和演员，预览俯视图、视线及距离 |
| 18 | [重拍区间表](../views/retake.ts) | 校验毫秒入出点，合并交叠片段，计算替换总时长 |

## 需要额外宿主能力的方向

现有视图接口只提供节点摘要和文本。依赖视频帧、音轨或图像像素的自动抠图、逐帧识别、音轨分析、口型同步和可渲染的三维场景需要另行设计素材授权和执行接口。当前目录没有把这些能力列为已交付功能。
