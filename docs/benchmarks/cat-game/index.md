---
layout: page
sidebar: false
outline: false
readingProgress: false
title: 橘猫与毛线球 Mini-Game
description: 同一道题，看看不同模型如何用纯代码实时生成画面与音效，制作一款以橘猫与毛线球为主题的可玩迷你游戏。
---

<script setup>
import PelicanGallery from '../../.vitepress/theme/components/PelicanGallery.vue'
import catalog from '../../.vitepress/theme/cat-game-catalog.json'
</script>

<PelicanGallery :dataset="catalog" title="橘猫与毛线球 Mini-Game" eyebrow="BENCHMARK · CAT MINI-GAME" kind="html" cards="cover" audio />
