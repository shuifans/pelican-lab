# 追加鹈鹕作品

2D 页面入口为 `/benchmarks/pelican-2d/`（旧 `/playground/pelican/` 会跳转到 2D 并保留参数），清单在 `docs/.vitepress/theme/pelican-catalog.json`。

1. 准备原始 HTML，命名为 `pelican-bicycle-<完整模型名>-<reasoning effort>.html`。只从最后一个短横线拆分 effort，模型名可以包含 `-max`、`-flash` 等后缀。
2. 将本次新增文件放入独立目录，执行 `node scripts/import-pelicans.mjs /新增作品目录 batch-003 第三批`。批次 ID 使用未占用的英文小写与短横线；目录不要混入已收录文件。原文按字节存为 `.html.txt`，网页只在隔离的 iframe 中运行，不直接作为同源 HTML 执行。
3. 在浏览器中逐个查看原始作品，默认参考视口 1280 × 800。出现页面滚动或截断时提高视口高度，完整展示原始页面并记录尺寸；不要修改原 HTML。首批 `gpt6-sol / xhigh` 使用 1280 × 1000。
4. 截取真实画面，等比例输出宽度 960 px 的 WebP，写入清单中对应的 `thumbnailPath`。不能使用设计草案插画。填写该记录的 `previewViewport` 与 `capture`（浏览器、视口、日期、实际截图时机）。首批为 DOM 就绪后截图，动画相位不固定，不表示同步截帧。
5. 运行 `node scripts/check-pelicans.mjs`、`node --test tests/*.test.mjs`、`npm run docs:build`，并在带 `/pelican-lab/` base 的构建预览中验证筛选、播放与下载。
6. 按仓库发布约定，经 hkserver 中转 Git bundle 并推送 main。

导入不会覆盖已有 run。同一批次、同一文件的重复导入不产生新记录；新内容使用新哈希与记录 ID。其他批次出现完全相同的哈希会报错，先核对是否重复导入。生成时间、token、成本等不详时保持 null / 缺省；不要将文件修改时间当成测试时间。

当前题目使用提示词 v1：

> 创建一个HTML，内容是SVG绘制一个鹈鹕骑自行车的2D动画。

当前导入器只收录此 v1 题目。改变提示词时，先扩展题目版本与关联数据，不能直接改写现有提示词。

## 追加 3D 作品

3D 测试集页面为 `/benchmarks/pelican-3d/`，清单在 `docs/.vitepress/theme/pelican-3d-catalog.json`，提示词逐字保留。

1. 准备原始 HTML 与真实封面（WEBP，1280 × 800 视口截图），写一份 `manifest.json`：`batchId`、`label` 和 `items[].file / thumbnail / modelId / effort`。
2. 执行 `node scripts/import-pelicans-3d.mjs <manifest.json>`。原文按字节归档为 `.html.txt`，封面写入同一批次目录；相同哈希不会重复收录。
3. 作品引用 CDN 依赖时，另存预览副本 `<id>.preview.html.txt`：把锁定版本的依赖内联为单个内联 module 脚本，原始归档保持字节不变；清单记录 `previewArtifactPath` 与 `previewDependencies`。预览副本不得保留外链脚本、importmap 或字体外链。
4. 在带 CSP 的隔离预览中逐个确认首帧、运动与交互，再运行 `node scripts/check-pelicans.mjs`、`node --test tests/*.test.mjs` 与 `npm run docs:build`。

第二批于 2026-09-30 收录，真实参考视口均宽 1280 px：`gpt6.1-sol / medium` 高 840 px，`gpt6.1-sol / high、xhigh` 高 1000 px，`gpt6-astra / high` 高 1050 px。这些尺寸用于保留原始页面的完整画面。

第三批于 2026-10-07 收录 `gemini3.8-flash / high`，参考视口为 1280 × 1000。原作依赖在线 Tailwind 脚本，原始归档和下载保留该脚本；`previewArtifactPath` 指向仅以生成的静态 CSS 替换该依赖的预览副本，继续使用同一隔离策略。后续依赖外部样式的作品可沿用此方式，不能开放 iframe 网络权限或改写原始归档。

第四批于 2026-10-10 收录 `grok4.6 / xhigh` 与 `grok4.7 / xhigh`，参考视口均为 1280 × 800。两份原作没有外链脚本或样式，页面在该视口内完整展示，直接使用原始归档预览。

第五批于 2026-10-17 收录 `deepseek-v4.1-flash-1017 / max`，参考视口为 1280 × 800。原作没有外链脚本或样式，页面在该视口内完整展示，直接使用原始归档预览。

第六批于 2026-10-19 收录 `qaudex-fast-261019 / default`、`qaudex-efficient-261019 / default` 与 `qaudex-ultimate-261019 / xhigh`。fast 与 efficient 的参考视口为 1280 × 800，ultimate 为 1280 × 1029，以便页脚完整显示。三份原作没有外链脚本或样式，直接使用原始归档预览。`default` 不表示推理强度。三个模型标识的版本后缀补充年份前缀，由 `-1019` 改为 `-261019`，HTML 字节不变；`261019` 是 2026-10-19 的模型版本标识，不表示测试时间。`qaudex-fast-261019` 与 `qaudex-efficient-261019` 已于 2026-11-24 按要求撤回，仅保留 `qaudex-ultimate-261019`。

第七批于 2026-10-20 收录 `mimo-v2.6-pro / default`、`step5-preview / high` 与 `minimax-m3.1-flash / default`，参考视口均为 1280 × 800。三份原作没有外链脚本或样式，页面在该视口内完整展示，直接使用原始归档预览。`mimo-v2.6-pro` 与 `minimax-m3.1-flash` 的源文件名末段属于模型名，导入副本补上 `default`，HTML 字节不变。源文件 `pelican-bicycle-mimimax-m3.1-flash.html` 按模型名 `minimax-m3.1-flash` 收录。`default` 不表示推理强度。

第八批于 2026-10-24 收录 `deepseek-v4-pro-0813 / max`、`kimi-k2.8-preview / max` 与 `kimi-k3.1-pro / max`，参考视口均为 1280 × 800。三份原作没有外链脚本或样式，直接使用原始归档预览。

第九批于 2026-10-24 收录 `qaudex-cantus-261019 / xhigh` 与 `qaudex-sonus-261019 / xhigh`。`qaudex-cantus-261019` 的参考视口为 1280 × 800；`qaudex-sonus-261019` 为 1280 × 1068，用于完整展示包含页头、控制栏与页脚的整页内容。两份原作没有外链脚本或样式，直接使用原始归档预览。两个模型标识的版本后缀补充年份前缀，由 `-1019` 改为 `-261019`，HTML 字节不变；`261019` 是 2026-10-19 的模型版本标识，不表示测试时间。`qaudex-cantus-261019` 已于 2026-11-24 撤回：cantus 同模型只保留最新版本 `qaudex-cantus-261117`；`qaudex-sonus-261019` 保留。

第十批于 2026-10-27 收录 `gpt6.1-terra / max`，参考视口为 1280 × 889，用于完整展示页面自身的内容区域。原作没有外链脚本或样式，直接使用原始归档预览。

第十一批于 2026-11-02 收录 `claude-haiku5.5 / default`、`claude-opus5.5 / default` 与 `claude-sonnet5.5 / default`，参考视口均为 1280 × 800。三份原作没有外链脚本或样式，页面在该视口内完整展示，直接使用原始归档预览。源文件未带 effort 段，导入副本补上 `default`，HTML 字节不变。`default` 不表示推理强度。

第十二批于 2026-11-04 收录 `hy4 / high`，参考视口为 1280 × 800。原作没有外链脚本或样式，页面在该视口内完整展示，直接使用原始归档预览。

第十三批于 2026-11-05 收录 `qwenwork-pro-20261105 / default`、`qwenwork-ultra-20261105 / default`、`qwenwork-standard-20261105 / default` 与 `qwenwork-deepseek-v4.1-flash / default`。`qwenwork-ultra-20261105` 的参考视口为 1280 × 1042，用于完整展示包含页头、控制栏与页脚的整页内容；其余为 1280 × 800。四份原作没有外链脚本或样式，直接使用原始归档预览。源文件未带 effort 段，导入副本补上 `default`；除 `qwenwork-deepseek-v4.1-flash` 外的三个模型标识追加 `-20261105` 日期后缀，HTML 字节不变。`default` 不表示推理强度。该批全部 qwenwork 作品已于 2026-11-24 按要求移除，批次不再保留。

第十四批于 2026-11-08 收录 `qoduck / xhigh`，参考视口为 1280 × 800。原作没有外链脚本或样式，页面在该视口内完整展示，直接使用原始归档预览。

第十五批于 2026-11-17 收录 `qwen4-max / high` 与 `qwen4-max / xhigh`。`qwen4-max-high` 的参考视口为 1280 × 1298，用于完整展示页头、场景、骑行控制台与页脚；`qwen4-max-xhigh` 为 1280 × 898，整页在视口内展示，右侧控制台按原作自身设计在面板内滚动。两份原作没有外链脚本或样式，直接使用原始归档预览。

第十六批于 2026-11-17 收录 `qwen4-max / low`，参考视口为 1280 × 865，用于完整展示场景、数据条与右侧控制面板。原作没有外链脚本或样式，直接使用原始归档预览。

第十七批于 2026-11-17 收录 `qaudex-cantus-261117 / xhigh`，参考视口为 1280 × 800。原作没有外链脚本或样式，页面在该视口内完整展示，直接使用原始归档预览。模型标识原记为 `cantus-1117`，版本后缀补充年份前缀后为 `-261117`，HTML 字节不变；`261117` 是 2026-11-17 的模型版本标识，不表示测试时间。

第十八批于 2026-11-18 收录 `gpt6.2-astra` 与 `gpt6.2-sol` 的 `low / medium / high / xhigh` 共 8 个作品。`gpt6.2-astra-low` 的参考视口为 1280 × 841，`gpt6.2-astra-medium` 与 `gpt6.2-sol-high` 为 1280 × 868，`gpt6.2-sol-xhigh` 为 1280 × 813，其余四个为 1280 × 800。八份原作没有外链脚本或样式，页面在对应视口内完整展示，直接使用原始归档预览。

第十九批于 2026-11-18 收录 `hy4-flash / high`，参考视口为 1280 × 800。原作没有外链脚本或样式，页面在该视口内完整展示，直接使用原始归档预览。

第二十批于 2026-11-23 收录 `gemini4-argon / high`、`gemini4-hydrogen / xhigh` 与 `gemini4-neon / xhigh`。`gemini4-hydrogen-xhigh` 的参考视口为 1280 × 807，用于完整展示页面底部的控制栏；其余两份为 1280 × 800。三份原作没有外链脚本或样式，直接使用原始归档预览。

第二十一批于 2026-11-24 收录 `glm-5.4 / max` 与 `qaudex-hungerg / max`。`qaudex-hungerg-max` 的参考视口为 1280 × 884，用于完整展示页面底部的控制栏；`glm-5.4-max` 为 1280 × 800。两份原作没有外链脚本或样式，直接使用原始归档预览。源文件名 `pelican-bicycle-qaudex-HungerG-max.html` 的模型标识按小写规范统一为 `qaudex-hungerg`，HTML 字节不变。`qaudex-hungerg-max` 已于 2026-11-24 按要求撤回（qaudex 仅保留 ultimate、sonus 与 cantus）。

第二十二批于 2026-11-24 收录 `gemini4-carbon / high`，参考视口为 1280 × 800。原作没有外链脚本或样式，页面在该视口内完整展示，直接使用原始归档预览。

第二十三批于 2026-12-01 收录 `step5 / max`，参考视口为 1280 × 800。原作没有外链脚本或样式，页面在该视口内完整展示，直接使用原始归档预览。

第二十四批于 2026-12-03 收录 `minimax-m4 / max`，参考视口为 1280 × 800。原作没有外链脚本或样式，页面在该视口内完整展示，直接使用原始归档预览。

第二十五批于 2026-12-12 收录 `gpt6.3-astra / xhigh`，参考视口为 1280 × 800。原作没有外链脚本或样式，页面在该视口内完整展示，直接使用原始归档预览。

第二十六批于 2026-12-15 收录 `deepseek-v4.1-flash-1214 / max`，参考视口为 1280 × 800。原作没有外链脚本或样式，页面在该视口内完整展示，直接使用原始归档预览。

3D 第二批于 2026-11-18 收录 `hy4-flash / high`、`hy4 / high`、`qwen4-max / high` 与 `qwen4-max / xhigh`，参考视口均为 1280 × 800。四份原作都从 CDN 加载 three.js：前三份为 0.160.0，`qwen4-max / xhigh` 为 0.161.0 并引用 Google Fonts。预览副本把锁定版本的内联实现写入 `<id>.preview.html.txt`，原始归档按字节保留。`qwen4-max / high` 已于 2026-11-23 按要求移除，仅保留 `qwen4-max / xhigh`。

3D 第三批于 2026-11-20 收录 `qaudex-cantus-261120 / xhigh`，参考视口为 1280 × 800。原作源文件名为 `pelican-bike-qaudex-cantus-261120.html`，不含 effort 段；清单按测试记录补全 `qaudex-cantus-261120 / xhigh`，HTML 字节不变。原作从 CDN 动态加载 three.js 0.160.0（jsDelivr，失败回退 unpkg），预览副本把锁定版本的内联实现写入 `<id>.preview.html.txt`，并在初始化时同步渲染一次首帧，保证隔离预览在没有动画帧回调的场景下也能显示画面；原始归档按字节保留。

3D 第四批于 2026-11-21 收录 `gemini4-argon / high`、`gemini4-hydrogen / xhigh` 与 `gemini4-neon / xhigh`，参考视口均为 1280 × 800。`gemini4-argon` 与 `gemini4-neon` 通过 importmap 从 jsDelivr 加载 three.js 0.160.0 / 0.170.0 与 OrbitControls addon，预览副本把锁定版本的 three.js 与 OrbitControls 打包为单条内联脚本；`gemini4-hydrogen` 通过 jsDelivr（失败回退 unpkg）动态加载 three.js 0.147.0 UMD 与 `examples/js` 版 OrbitControls，预览副本内联这两份锁定文件并替换引导加载段，同样不保留网络请求。三份原始归档均按字节保留；在隔离预览中确认了首帧、跨时刻运动与拖拽旋转交互。

3D 第五批于 2026-11-21 收录 agy 编排的 `gemini4-orchestrator`：Orchestrator Model 为 `gemini4-neon / xhigh`，Executor Model 为 `gemini4-hydrogen / xhigh`，按组合记为 `gemini4-orchestrator-neon-hydrogen / xhigh`，展示名 `gemini4-orchestrator [neon+hydrogen]`，参考视口为 1280 × 800。原作源文件名为 `pelican-bicycle-3d-gemini4-orchestrator-[neon+hydrogen]-xhigh.html`。原作通过 importmap 从 jsDelivr 加载 three.js 0.170.0、OrbitControls 与 RoomEnvironment addon，预览副本把锁定版本的 three.js 与两个 addon 打包为单条内联脚本，原始归档按字节保留；在隔离预览中确认了首帧、跨时刻运动与拖拽旋转交互。

3D 第六批于 2026-11-24 收录 `glm-5.4 / max` 与 `qaudex-hungerg / max`，参考视口均为 1280 × 800。`glm-5.4` 通过 importmap 从 unpkg 加载 three.js 0.160.0，`qaudex-hungerg` 通过 importmap 从 jsDelivr 加载 three.js 0.170.0，两者都使用 `three/addons` 版 OrbitControls；预览副本把锁定版本的 three.js 与 OrbitControls 打包为单条内联脚本并移除 importmap，原始归档按字节保留。源文件名 `pelican-bicycle-3d-qaudex-HungerG-max.html` 的模型标识按小写规范统一为 `qaudex-hungerg`，HTML 字节不变。在隔离预览中确认了首帧、动画与拖拽旋转交互。`qaudex-hungerg-max` 已于 2026-11-24 按要求撤回，本批仅保留 `glm-5.4-max`。

3D 第七批于 2026-11-24 收录 `gemini4-carbon / high`，参考视口为 1280 × 800。原作通过 importmap 从 jsDelivr 加载 three.js 0.170.0、OrbitControls 与 EffectComposer、RenderPass、UnrealBloomPass、OutputPass 四个后处理 addon；预览副本把锁定版本的 three.js 与全部 addon 打包为单条内联脚本并移除 importmap，原始归档按字节保留。在隔离预览中确认了首帧、动画与拖拽旋转交互。

3D 第八批于 2026-11-24 收录 `kimi-k3.1-pro / max`，参考视口为 1280 × 800。原作通过 importmap 从 jsDelivr 加载 three.js 0.170.0 与 `three/addons` 版 OrbitControls；预览副本把锁定版本的 three.js 与 OrbitControls 打包为单条内联脚本并移除 importmap，原始归档按字节保留。在隔离预览中确认了首帧、动画与拖拽旋转交互。

3D 第九批于 2026-12-01 收录 `step5 / max`，参考视口为 1280 × 800。原作通过 importmap 从 jsDelivr 加载 three.js 0.170.0 与 `three/addons` 版 OrbitControls；预览副本把锁定版本的 three.js 与 OrbitControls 打包为单条内联脚本并移除 importmap，原始归档按字节保留。在隔离预览中确认了首帧、动画与拖拽旋转交互。

3D 第十批于 2026-12-03 收录 `minimax-m4 / max`，参考视口为 1280 × 800。原作通过 importmap 从 jsDelivr 加载 three.js 0.160.0 与 `three/addons` 版 OrbitControls；预览副本把锁定版本的 three.js 与 OrbitControls 打包为单条内联脚本并移除 importmap，原始归档按字节保留。在隔离预览中确认了首帧、动画与拖拽旋转交互。

3D 第十一批于 2026-12-06 收录 `qaudex-ultimate-261206 / xhigh` 与 `deepseek-v4.1-flash-1017 / max`，参考视口均为 1280 × 800。两份原作通过 importmap 从 jsDelivr 加载 three.js（前者 0.170.0，后者 0.160.0）与 `three/addons` 版 OrbitControls；预览副本把锁定版本的 three.js 与 OrbitControls 打包为单条内联脚本并移除 importmap，原始归档按字节保留。在隔离预览中确认了首帧、动画与镜头交互。

3D 第十二批于 2026-12-11 收录 `mimo-v2.6-pro / high`，参考视口为 1280 × 800。原作源文件名为 `pelican-bicycle-3d-mimo-v2.6-pro.html`，末段属于模型名，不含 effort 段；清单按测试记录补全 effort 为 `high`（2026-12-12 更正，原误记为 `default`），HTML 字节不变。原作通过 importmap 从 jsDelivr 加载 three.js 0.164.1 与 `three/addons` 版 OrbitControls；预览副本把锁定版本的 three.js 与 OrbitControls 打包为单条内联脚本并移除 importmap，原始归档按字节保留。在隔离预览中确认了首帧、动画与拖拽旋转交互。

3D 第十三批于 2026-12-12 收录 `gpt6.3-astra / xhigh`，参考视口为 1280 × 800。原作完全自包含，没有外链脚本、样式或 importmap，直接使用原始归档预览；在隔离预览中确认了首帧、动画与拖拽旋转交互。

3D 第十四批于 2026-12-15 收录 `deepseek-v4.1-flash-1214 / max`，参考视口为 1280 × 800。原作通过 importmap 从 jsDelivr 加载 three.js 0.170.0 与 OrbitControls、RoundedBoxGeometry、EffectComposer、RenderPass、UnrealBloomPass、OutputPass addon；预览副本把锁定版本的 three.js 与全部 addon 打包为单条内联脚本并移除 importmap，原始归档按字节保留。在隔离预览中确认了首帧、动画与拖拽旋转交互。

第二十七批于 2026-12-19 收录 `gemini4-helium / xhigh`，参考视口为 1280 × 800。原作没有外链脚本或样式，页面在该视口内完整展示，直接使用原始归档预览。

3D 第十五批于 2026-12-19 收录 `gemini4-helium / xhigh`，参考视口为 1280 × 800。原作通过 importmap 从 jsDelivr 加载 three.js 0.170.0 与 `three/addons` 版 OrbitControls，在模块脚本内动态 import；预览副本把锁定版本的 three.js 与 OrbitControls 打包为单条内联脚本（挂到全局变量）并替换动态 import、移除 importmap，原始归档按字节保留。在隔离预览中确认了首帧、动画与拖拽旋转交互。

第二十八批于 2026-12-23 收录 `kimi-k3.2-flash / max`，参考视口为 1280 × 800。原作没有外链脚本或样式，页面在该视口内完整展示，直接使用原始归档预览。

3D 第十六批于 2026-12-23 收录 `kimi-k3.2-flash / max`，参考视口为 1280 × 800。原作通过 importmap 从 jsDelivr 加载 three.js 0.164.1 与 OrbitControls、RoundedBoxGeometry、BufferGeometryUtils、EffectComposer、RenderPass、UnrealBloomPass、OutputPass addon；预览副本把锁定版本的 three.js 与全部 addon 打包为单条内联脚本并移除 importmap，原始归档按字节保留。在隔离预览中确认了首帧、动画与拖拽旋转交互。

第二十九批于 2026-12-29 收录 `IV-I-flash-invite / xhigh`，参考视口为 1280 × 800。原件文件名中的模型段为 `qwen4.1-flash-invite`，收录时按指定名称 `IV-I-flash-invite` 登记，原件字节不变；原作没有外链脚本或样式，页面在该视口内完整展示，直接使用原始归档预览。

3D 第十七批于 2026-12-29 收录 `IV-I-flash-invite / xhigh`，参考视口为 1280 × 800。原件文件名中的模型段为 `qwen4.1-flash-invite`，收录时按指定名称 `IV-I-flash-invite` 登记，原件字节不变。原作通过 importmap 从 jsDelivr 加载 three.js 0.170.0 与 `three/addons` 版 OrbitControls；预览副本把锁定版本的 three.js 与 OrbitControls 打包为单条内联脚本并移除 importmap，原始归档按字节保留。在隔离预览中确认了首帧、动画与拖拽旋转交互。

2026-12-30 归档与整理：
- 鹈鹕 3D v1 全部 17 批 23 部作品归档至 `docs/.vitepress/theme/archive/pelican-3d-v1-catalog.json`；`pelican-3d-catalog.json` 切换为 `promptVersion: "v2"` 一句话 Three.js 题目并清空当前作品列表，首页封面留空。
- 非正规/预览模型名与重复低档位（含 `gpt6-sol / max`）共 23 条记录归档至 `docs/.vitepress/theme/archive/archived-results.json`，原始 HTML 与封面文件保留未删。
- 鹈鹕 2D 中 `claude-haiku5.5`、`claude-opus5.5`、`claude-sonnet5.5`、`mimo-v2.6-pro` 的 `reasoningEffort` 更正为 `high`，`minimax-m3.1-flash` 更正为 `max`（同步更新 `sourceFilename` 以通过一致性校验，归档 HTML 字节与哈希不变）。
- 橘猫系列中带日期的 DeepSeek Flash 型号统一为小写完整版本名：`deepseek-v4.1-flash-1017`、`deepseek-v4.1-flash-1214`。

3D v2 首批（`batch-v2-001`）于 2026-12-30 收录 `gemini4-helium / xhigh` 与 `gemini4-neon / xhigh`，参考视口均为 1280 × 800。两份原作均通过 importmap 从 jsDelivr 加载 three.js 0.170.0（`gemini4-helium` 动态 import `three` 与 `OrbitControls`；`gemini4-neon` 静态 import `three`、`OrbitControls` 与 `RoomEnvironment`）；预览副本复用已锁定的 three.js 0.170.0 + `OrbitControls` + `RoomEnvironment` 单条内联脚本并移除 importmap，原始归档按字节保留。在带 CSP 策略的 headless Chrome 中确认两份作品均无报错并截取 1280 × 800 真实画面，首页 `pelican-3d` 精选封面暂指向 `gemini4-neon / xhigh`。

2026-12-31 恢复与更名：鹈鹕 2D 原 `qaudex-cantus-261019 / xhigh`（`batch-009`，从提交 `1a1a755^` 恢复）与 `qaudex-cantus-261117 / xhigh`（`batch-017`，从 `archived-results.json` 恢复）分别更名为 `claude-fable-5.1`（发布日期 `2026-09-01`）与 `claude-fable-5.2`（发布日期 `2026-11-09`），同步更新 `sourceFilename` 与 `MODEL_RELEASE_DATES`，归档 HTML 字节与 SHA-256 保持不变。

第三十批于 2026-12-31 收录新版 `kimi-k3 / max`（源文件 `pelican-2d-kimi-k3-max.html`，导入副本按规范命名为 `pelican-bicycle-kimi-k3-max.html`，HTML 字节不变），参考视口为 1280 × 800，封面为等比缩放后的 960 × 600 WebP 真实运行截图；原 `batch-001` 的旧版 `kimi-k3 / max` 记录已归档至 `docs/.vitepress/theme/archive/archived-results.json`，原文件保留不删。
