---
title: 记录说明
sidebar: false
outline: false
description: Pelican Lab 如何记录测试集、模型、原始文件与 preview，以及这些结果能说明什么。
---

<script setup>
import BenchmarkLog from '../.vitepress/theme/components/BenchmarkLog.vue'
</script>

# 记录说明

> 本页说明测试集的收录与展示口径。目标是让每个作品可追溯、可下载、可复核，同时避免把趣味观察误读为模型综合能力排名。

## 测试集

橘猫与毛线球系列（核心 3 轨 + 扩展 4 轨）：

- [橘猫2D](/benchmarks/cat-2d/)：纯代码实时渲染橘猫追逐玩耍毛线球的 2D 动画。
- [橘猫3D](/benchmarks/cat-3d/)：纯代码实时渲染可交互的 3D 场景。
- [橘猫Motion](/benchmarks/cat-motion/)：30 秒创意短片，镜头节奏、背景音乐与音效都由代码合成。
- [橘猫Game](/benchmarks/cat-game/)：可玩迷你游戏，画面与音效由代码生成。
- [橘猫Toybox](/benchmarks/cat-toybox/)：物理互动玩具，可用鼠标逗猫、抛掷或拉扯毛线球。
- [橘猫MusicToy](/benchmarks/cat-music/)：音乐互动玩具，交互即演奏并驱动画面律动。
- [橘猫Render](/benchmarks/cat-render/)：看图复刻题，按同一张参考图用纯代码还原橘猫、毛线球、空间构图与复杂光影。

鹈鹕骑车系列：

- [鹈鹕骑车2D](/benchmarks/pelican-2d/)：同一条提示词，生成 SVG 鹈鹕骑车2D 动画。
- [鹈鹕骑车3D](/benchmarks/pelican-3d/)：当前已切换为 v2 一句话 Three.js 题目，已收录首批 2 部作品（`gemini4-helium`、`gemini4-neon`）；原 v1 共 17 批 23 部作品已归档至 `docs/.vitepress/theme/archive/pelican-3d-v1-catalog.json`。

每个测试集保存自己的提示词与版本。题目原文逐字保留，不替模型补充要求。

## 橘猫与毛线球系列规范

- 作品必须是不依赖外部资源的单文件 HTML：不引用 CDN、外链脚本、样式、字体，也不引用外部图片、音频或视频文件。
- 不限技术框架：SVG、Canvas、WebGL、Three.js 或自写渲染都可以，前提是画面由代码实时渲染。
- 声音同样由代码实时合成（如 Web Audio API），不使用预录音频。
- 不得使用 `<video>`、`<audio>` 标签，也不得内嵌 `data:video/`、`data:audio/` 或 `data:image/(png|jpeg|webp|gif|avif|bmp)` 位图；内联 SVG（`data:image/svg+xml`）属于模型自己写的代码，只做人工复核。
- 不得发起网络请求：不使用 `fetch`、`XMLHttpRequest`、`WebSocket`，也不加载 `http://` 或 `https://` 资源。
- One-Shot 与 Agentic 环境隔离：无论是一次性生成还是带工具的 Agentic 运行，都不得调用外部音视频生成、生图或素材下载工具，产物必须是模型自己写出的代码。
- 看图复刻赛道（3D Render）的参考图只作为模型输入：产物不得以任何编码形式内嵌参考图（data URI、Base64 像素数组都不行）；该赛道只有多模态模型参与，纯文本模型不参与、不记为失败。
- 入库静态体检：`scripts/check-cat-works.mjs` 在构建前扫描每份归档原文与预览副本，发现上述任一情况即拒绝入库；内联 SVG、超长 Base64、`atob(` 与单文件超过 300 KB 只给出警告，交人工复核。

## 记录什么

- 模型标识与 reasoning effort 档位，均按收录文件标注。
- 原始 HTML，按字节归档并提供 SHA-256 校验。
- 真实运行截图作为封面，不使用示意图冒充作品。
- 作品所属测试集、批次与收录日期。

## 不记录什么

- 不提供统一分数、排行榜或综合能力结论。
- 没有真实运行与收录的模型，不标记为已完成。
- 收录日期不冒充测试执行日期；`default` 等档位按产品记录保留，不表示推理强度。
- 不同模型同名 effort 档位，不代表相同计算预算。

## 原文、预览与下载

原始 HTML 保持字节不变。页面预览运行在隔离的 iframe 中，预览副本可以为离线化调整依赖，但原始下载始终指向归档原文。

预览 iframe 的 CSP 保持 `default-src 'none'` 与 `connect-src 'none'`，不放开 `media-src`：作品只能在页面内自行渲染与合成声音。

3D 作品在列表中只使用真实截图；详情页按需运行单个 WebGL 场景，关闭后卸载。预览受限时会明确提示，原文仍可下载；不会因为预览失败改写作品。

橘猫与毛线球系列除 2D 赛道外同样只显示真实截图，点击作品后在详情中运行，关闭即卸载。打开含音频赛道的作品时，站点背景音乐会自动暂停，关闭后恢复。

## 收录记录

首批橘猫与毛线球作品于 2026-12-12 收录，共 5 部：3D、Motion、Mini-Game、Music Toy 与 Toybox。运行环境是 Qoder CLI 的 DeepSeek-v4.1-Flash-1017（reasoning effort = max，context window = 1,000,000）。每条赛道在独立目录与独立会话中运行，提示词逐字传入，只开放文件读写工具，禁用网络、子代理与图像/视频生成工具；封面是 headless Chrome 的真实运行截图（1280 × 800）。

同日，2D 与 3D Render 两条赛道在同一环境下补跑，各收录 1 部 `DeepSeek-v4.1-Flash-1017 / max`，封面同样为 1280 × 800 真实运行截图。3D Render 作品按参考图复刻了金色时刻的橘猫与毛线球光影；2D 作品为可点击逗猫的 Canvas 动画，卡片直接运行，点击后在详情中放大。

第二批于 2026-12-12 收录，共 14 部：7 条赛道各 2 部，模型为 `gemini4-neon` 与 `gpt6.3-astra`（reasoning effort = xhigh），封面均为 1280 × 800 真实运行截图。其中 cat-render 的 `gpt6.3-astra` 作品内联了渲染引擎代码，单文件约 535 KB，经人工复核确认未内嵌参考图、位图或外部资源。

第三批于 2026-12-13 收录，7 条赛道各 1 部，模型为 `qwen4-max`（reasoning effort = xhigh），封面同样为 1280 × 800 真实运行截图。含音频赛道在点击开始或播放后截取；部分作品内嵌的 SVG data URI 经人工复核为模型自写矢量图标，不含位图。

第四批于 2026-12-14 收录，共 3 部：3D、3D Render 与 Toybox 各 1 部，模型为 `deepseek-flash-1214`（reasoning effort = max），封面均为 1280 × 800 真实运行截图。内嵌的 SVG data URI 经人工复核为模型自写矢量图标，不含位图。

第五批于 2026-12-19 收录 1 部 3D Render 作品，模型为 `gemini4-helium`（reasoning effort = xhigh），封面为 1280 × 800 真实运行截图。

第六批于 2026-12-23 收录 2 部 3D Render 作品，模型为 `kimi-k3.1-pro` 与 `kimi-k3.2-flash`（reasoning effort = max），封面均为 1280 × 800 真实运行截图。

第七批于 2026-12-29 收录 1 部 3D Render 作品，模型为 `IV-I-flash-invite`（reasoning effort = xhigh），封面为 1280 × 800 真实运行截图；2026-12-30 起已随非正规模型清理一并归档下线。

2026-12-30 调整与归档：
- 鹈鹕骑车3D v1（17 批 23 部作品）整体归档至 `docs/.vitepress/theme/archive/pelican-3d-v1-catalog.json`，题目切换为 v2 一句话 Three.js 提示词；同日收录 v2 首批 2 部作品：`gemini4-helium / xhigh` 与 `gemini4-neon / xhigh`，首页封面暂用 `gemini4-neon / xhigh`。
- 非正规/预览模型名（`iv-i-flash-invite`、`qaudex-*`、`qoduck`、`kimi-k2.8-preview`、`step5-preview`）及同模型重复低档位（`gpt6-sol` 仅保留 `xhigh`，其余多档模型保留最高档位）共 23 条记录归档至 `docs/.vitepress/theme/archive/archived-results.json`，原始 HTML 与封面文件保留不删。
- 鹈鹕 2D 中 `claude-haiku5.5`、`claude-opus5.5`、`claude-sonnet5.5` 与 `mimo-v2.6-pro` 的 reasoning effort 由 `default` 更正为 `high`，`minimax-m3.1-flash` 由 `default` 更正为 `max`。
- 橘猫系列中带日期的 DeepSeek Flash 标识统一为小写完整版本名：`deepseek-v4.1-flash-1017` 与 `deepseek-v4.1-flash-1214`。

2026-12-31 恢复与更名：
- 鹈鹕 2D 原 `qaudex-cantus-261019 / xhigh`（`batch-009`）与 `qaudex-cantus-261117 / xhigh`（`batch-017`）经确认分别对应 `claude-fable-5.1`（发布日期 `2026-09-01`）与 `claude-fable-5.2`（发布日期 `2026-11-09`），已恢复上线并更名，原始 HTML 字节与 SHA-256 保持不变。
- 鹈鹕 2D 第三十批（`batch-030`）收录新版 `kimi-k3 / max`（`pelican-2d-kimi-k3-max.html`），替换原 `batch-001` 的旧版 `kimi-k3 / max`（旧记录已归档至 `docs/.vitepress/theme/archive/archived-results.json`，原文件保留不删）。

<BenchmarkLog />

## 相关

- [Pelican Lab 首页](/)
- [橘猫2D](/benchmarks/cat-2d/) · [橘猫3D](/benchmarks/cat-3d/) · [橘猫Motion](/benchmarks/cat-motion/) · [橘猫Game](/benchmarks/cat-game/) · [橘猫Toybox](/benchmarks/cat-toybox/) · [橘猫MusicToy](/benchmarks/cat-music/) · [橘猫Render](/benchmarks/cat-render/)
- [鹈鹕骑车2D](/benchmarks/pelican-2d/) · [鹈鹕骑车3D](/benchmarks/pelican-3d/)
