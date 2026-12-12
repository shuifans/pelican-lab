---
layout: page
sidebar: false
outline: false
readingProgress: false
title: 橘猫玩毛线球 3D
description: 同一道题，看看不同模型如何用纯代码实时渲染一只橘猫追逐玩耍毛线球的可交互 3D 场景。
---

<script setup>
import PelicanGallery from '../../.vitepress/theme/components/PelicanGallery.vue'
import catalog from '../../.vitepress/theme/cat-3d-catalog.json'
</script>

<PelicanGallery :dataset="catalog" title="橘猫玩毛线球 3D" eyebrow="BENCHMARK · CAT 3D" kind="webgl" cards="cover" />
