<script setup lang="ts">
defineProps<{ label: string; controls: string }>()
const emit = defineEmits<{ resize: [height: number] }>()

let drag: { pointerId: number; startY: number; startHeight: number } | undefined

function startDrag(event: PointerEvent) {
  const handle = event.currentTarget as HTMLElement
  if (event.button !== 0 || !handle.parentElement) return
  drag = {
    pointerId: event.pointerId,
    startY: event.clientY,
    startHeight: handle.parentElement.getBoundingClientRect().height,
  }
  handle.setPointerCapture(event.pointerId)
}

function resize(event: PointerEvent) {
  if (drag?.pointerId === event.pointerId) {
    emit('resize', drag.startHeight + drag.startY - event.clientY)
  }
}

function stopDrag(event: PointerEvent) {
  if (drag?.pointerId === event.pointerId) drag = undefined
}

function resizeWithKeyboard(event: KeyboardEvent) {
  const handle = event.currentTarget as HTMLElement
  const current = handle.parentElement?.getBoundingClientRect().height
  if (current === undefined) return

  switch (event.key) {
    case 'ArrowUp': emit('resize', current + 32); break
    case 'ArrowDown': emit('resize', current - 32); break
    case 'Home': emit('resize', 0); break
    case 'End': emit('resize', window.innerHeight); break
    default: return
  }
  event.preventDefault()
}
</script>

<template>
  <div
    class="resize-handle"
    role="separator"
    tabindex="0"
    aria-orientation="horizontal"
    :aria-label="label"
    :aria-controls="controls"
    @pointerdown="startDrag"
    @pointermove="resize"
    @lostpointercapture="stopDrag"
    @keydown="resizeWithKeyboard"
  ></div>
</template>

<style scoped>
.resize-handle {
  display: grid;
  flex: none;
  height: 1.125rem;
  place-items: center;
  cursor: ns-resize;
  touch-action: none;
  user-select: none;
}
.resize-handle::after {
  width: 2.25rem;
  height: 0.25rem;
  border-radius: 1rem;
  background: var(--border-strong);
  content: '';
}
</style>
