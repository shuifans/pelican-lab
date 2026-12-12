---
layout: page
sidebar: false
outline: false
readingProgress: false
title: 橘猫与毛线球 Toybox
description: 同一道题，看看不同模型如何用纯代码实时渲染并模拟物理效果，制作一个橘猫与毛线球主题的互动小玩具。
---

<script setup>
import PelicanGallery from '../../.vitepress/theme/components/PelicanGallery.vue'
import catalog from '../../.vitepress/theme/cat-toybox-catalog.json'
</script>

<PelicanGallery :dataset="catalog" title="橘猫与毛线球 Toybox" eyebrow="BENCHMARK · CAT TOYBOX" kind="html" cards="cover" />
