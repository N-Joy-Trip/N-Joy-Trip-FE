<template>
  <main class="account-page">
    <div class="account-content">
      <slot />
    </div>
  </main>
</template>

<style scoped>
.account-page {
  position: absolute;
  inset: 0 0 0 var(--rail-width);
  overflow: auto;
  display: grid;
  padding: clamp(0.875rem, 4vw, 3rem);
  background: linear-gradient(110deg, #edf3f8, #f4f7ed);
}

.account-content {
  align-self: center;
  width: min(100%, 29rem);
  margin-inline: auto;
  padding: clamp(1.25rem, 4vw, 2.5rem);
  border: 1px solid var(--border);
  border-radius: 1.25rem;
  background: var(--surface);
  box-shadow: var(--panel-shadow);
}
</style>
