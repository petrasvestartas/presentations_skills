<script setup>
// Progress spine: one bar per chapter, filled in the chapter colours up to `fill`.
import { chapters } from './courseData';
defineProps({ fill: { type: Number, default: 99 }, dark: Boolean });
</script>

<template>
  <div class="spine" :class="{ dark }" aria-hidden="true">
    <i v-for="(c, i) in chapters" :key="c.n" :style="i < fill ? { background: c.color } : null"></i>
  </div>
</template>
