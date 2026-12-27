<script setup lang="ts">
import type { IconComponent } from '@/components/icons'

defineProps<{
  /** Icon shown in the tinted square. */
  icon: IconComponent
  /** Small caption above the value. */
  label: string
  /** The big number, preformatted by the caller. */
  value: string
}>()
</script>

<template>
  <div class="stat-card">
    <div class="stat-icon" aria-hidden="true">
      <component :is="icon" :size="18" />
    </div>
    <span class="stat-label">{{ label }}</span>
    <span class="stat-value">{{ value }}</span>
  </div>
</template>

<style scoped>
.stat-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-2);
  padding: var(--space-5);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--surface);
  box-shadow: var(--shadow-xs);
  transition:
    border-color var(--transition),
    box-shadow var(--transition);
}

.stat-card:hover {
  border-color: var(--border-strong);
  box-shadow: var(--shadow-md);
}

.stat-icon {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  margin-bottom: var(--space-1);
  border-radius: var(--radius-md);
  background: var(--accent-tint);
  color: var(--accent);
}

.stat-label {
  font-size: var(--font-size-sm);
  color: var(--text-tertiary);
}

.stat-value {
  font-size: var(--font-size-num);
  font-weight: 600;
  line-height: 1.2;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
}
</style>
