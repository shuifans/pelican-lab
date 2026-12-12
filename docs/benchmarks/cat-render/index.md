---
layout: page
sidebar: false
outline: false
readingProgress: false
title: 橘猫与毛线球 3D Render
description: 同一张参考图，看看不同模型如何用纯代码实时渲染并还原橘猫、毛线球、空间构图与复杂光影的 3D 场景。
---

<script setup>
import PelicanGallery from '../../.vitepress/theme/components/PelicanGallery.vue'
import catalog from '../../.vitepress/theme/cat-render-catalog.json'
</script>

<PelicanGallery :dataset="catalog" title="橘猫与毛线球 3D Render" eyebrow="BENCHMARK · CAT 3D RENDER" kind="webgl" cards="cover" />
