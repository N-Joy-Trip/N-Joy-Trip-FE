<script setup lang="ts">
import photos from '../assets/demo-place-photos.jpg'

defineProps<{ index: number; label?: string }>()
</script>

<template>
  <span class="photo-frame" :role="label ? 'img' : undefined" :aria-label="label" :aria-hidden="label ? undefined : true">
    <span
      class="photo"
      :style="{
        backgroundImage: `url(${photos})`,
        backgroundPosition: `${(index % 2) * 100}% ${Math.floor(index / 2) * 100 / 3}%`,
      }"
    ></span>
  </span>
</template>

<style scoped>
.photo-frame {
  --photo-height: var(--place-photo-height, 7.25rem);
  position: relative;
  display: block;
  height: var(--photo-height);
  overflow: hidden;
  border-radius: 0.625rem;
  background: var(--surface-hover);
}

.photo {
  position: absolute;
  top: 50%;
  left: 50%;
  width: max(100%, calc(var(--photo-height) * 4 / 3));
  aspect-ratio: 4 / 3;
  transform: translate(-50%, -50%);
  background-size: 200% 400%;
  background-repeat: no-repeat;
}
</style>
