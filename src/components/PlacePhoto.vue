<script setup lang="ts">
defineProps<{ label?: string; url?: string }>()
</script>

<template>
  <span class="photo-frame" :role="label ? 'img' : undefined" :aria-label="label" :aria-hidden="label ? undefined : true">
    <img v-if="url" :src="url" alt="" loading="lazy" />
  </span>
</template>

<style scoped>
.photo-frame {
  display: block;
  height: var(--place-photo-height, 7.25rem);
  overflow: hidden;
  border-radius: 0.625rem;
  background: var(--surface-hover);
}
.photo-frame img { display: block; width: 100%; height: 100%; object-fit: cover; }
</style>
