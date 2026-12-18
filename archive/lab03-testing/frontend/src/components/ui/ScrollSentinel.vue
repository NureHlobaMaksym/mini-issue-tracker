<script lang="ts" src="./ScrollSentinel.ts"></script>
<template>
  <div ref="target" class="scroll-sentinel" role="status">
    <AppIcon v-if="loading" name="LoaderCircle" class="spinning" /><span
      v-if="loading"
      class="sr-only"
      >Завантаження</span
    >
  </div>
</template>
