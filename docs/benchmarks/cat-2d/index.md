---
layout: page
sidebar: false
outline: false
readingProgress: false
title: 橘猫玩毛线球 2D
description: 同一道题，看看不同模型如何用纯代码实时渲染一只橘猫追逐玩耍毛线球的 2D 动画。
---

<script setup>
import PelicanGallery from '../../.vitepress/theme/components/PelicanGallery.vue'
import catalog from '../../.vitepress/theme/cat-2d-catalog.json'
</script>

<PelicanGallery :dataset="catalog" title="橘猫玩毛线球 2D" eyebrow="BENCHMARK · CAT 2D" kind="html" />
