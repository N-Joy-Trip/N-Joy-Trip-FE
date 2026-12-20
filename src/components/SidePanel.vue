<script setup lang="ts">
import { useId, useTemplateRef } from 'vue'

defineProps<{
  title: string
  closeLabel: string
  inset?: boolean
  fixedHeader?: boolean
  hideClose?: boolean
}>()

const emit = defineEmits<{ close: [] }>()
const titleId = useId()
const panel = useTemplateRef('panel')
</script>

<template>
  <aside
    ref="panel"
    class="side-panel"
    :class="{ 'side-panel--inset': inset, 'side-panel--fixed-header': fixedHeader }"
    :aria-labelledby="titleId"
  >
    <slot name="top" />
    <header>
      <h2 :id="titleId">{{ title }}</h2>
      <div v-if="$slots.actions || !hideClose" class="panel-actions">
        <slot name="actions" />
        <button v-if="!hideClose" class="close-button" type="button" :aria-label="closeLabel" @click="emit('close')">
          <span aria-hidden="true">×</span>
        </button>
      </div>
    </header>
    <slot :scroll-container="fixedHeader ? null : panel" />
  </aside>
</template>

<style scoped>
.side-panel {
  width: var(--side-width);
  overflow: auto;
  border-right: 1px solid var(--border);
  background: var(--surface);
  box-shadow: var(--panel-shadow);
}

.side-panel--inset {
  margin-block: var(--panel-gap);
  border: 1px solid var(--border);
  border-radius: var(--radius-card);
}

.side-panel--fixed-header {
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.side-panel--fixed-header > header { flex: none; }

header {
  display: flex;
  flex-wrap: wrap-reverse;
  align-items: center;
  justify-content: space-between;
  gap: 0.25rem;
  padding: 0.75rem;
  border-bottom: 1px solid var(--border);
}

h2 {
  margin: 0;
  font-size: 1rem;
  overflow-wrap: anywhere;
}

.panel-actions { display: flex; align-items: center; gap: 0.375rem; }
</style>
