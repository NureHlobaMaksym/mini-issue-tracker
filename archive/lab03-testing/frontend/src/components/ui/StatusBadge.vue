<script lang="ts" src="./StatusBadge.ts"></script>
<template>
  <span class="status-badge" :class="'status-badge--' + status"
    ><AppIcon :name="icon" :size="13" />{{ label }}</span
  >
</template>
