---
layout: page
sidebar: false
outline: false
readingProgress: false
title: 橘猫与毛线球 Music Toy
description: 同一道题，看看不同模型如何用纯代码实时渲染画面并合成声音，制作一个橘猫与毛线球主题的音乐互动玩具。
---

<script setup>
import PelicanGallery from '../../.vitepress/theme/components/PelicanGallery.vue'
import catalog from '../../.vitepress/theme/cat-music-catalog.json'
</script>

<PelicanGallery :dataset="catalog" title="橘猫与毛线球 Music Toy" eyebrow="BENCHMARK · CAT MUSIC TOY" kind="html" cards="cover" audio />
