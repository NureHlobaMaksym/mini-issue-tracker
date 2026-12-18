<script lang="ts" src="./PriorityBadge.ts"></script>
<template>
  <span class="priority-badge" :class="'priority-badge--' + priority"
    ><AppIcon :name="icon" :size="14" />{{ label }}</span
  >
</template>
