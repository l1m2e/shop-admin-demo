<script setup lang="ts">
import type { IconComponent } from '@/components/icons'

defineProps<{
  /** Icon shown above the title. */
  icon: IconComponent
  title: string
  description?: string
}>()
</script>

<template>
  <div class="empty-state">
    <div class="empty-icon" aria-hidden="true">
      <component :is="icon" :size="20" />
    </div>
    <p class="empty-title">{{ title }}</p>
    <p v-if="description !== undefined && description !== ''" class="empty-description">{{ description }}</p>
    <slot />
  </div>
</template>
