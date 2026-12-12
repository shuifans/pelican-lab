---
layout: page
sidebar: false
outline: false
readingProgress: false
title: 橘猫玩毛线球 Motion
description: 同一道题，看看不同模型如何用纯代码实时渲染画面并合成声音，制作一部 30 秒的橘猫玩毛线球短片。
---

<script setup>
import PelicanGallery from '../../.vitepress/theme/components/PelicanGallery.vue'
import catalog from '../../.vitepress/theme/cat-motion-catalog.json'
</script>

<PelicanGallery :dataset="catalog" title="橘猫玩毛线球 Motion" eyebrow="BENCHMARK · CAT MOTION" kind="html" cards="cover" audio />
