<script setup lang="ts">
import { DialogContent, DialogDescription, DialogOverlay, DialogPortal, DialogRoot, DialogTitle } from 'reka-ui'

withDefaults(
  defineProps<{
    /** Shown in the dialog header. */
    title: string
    /** Secondary line under the title; omit when the dialog needs no explanation. */
    description?: string
    /** Preferred content width in px. */
    width?: number
  }>(),
  { description: '', width: 440 },
)

const open = defineModel<boolean>('open', { required: true })
</script>

<template>
  <DialogRoot v-model:open="open">
    <DialogPortal>
      <DialogOverlay class="dialog-overlay" />
      <DialogContent class="dialog-content" :style="{ '--dialog-width': `${width}px` }">
        <DialogTitle class="dialog-title">{{ title }}</DialogTitle>
        <DialogDescription v-if="description !== ''" class="dialog-description">{{ description }}</DialogDescription>
        <div class="dialog-body">
          <slot />
        </div>
        <footer v-if="$slots.footer" class="dialog-footer">
          <slot name="footer" />
        </footer>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>
