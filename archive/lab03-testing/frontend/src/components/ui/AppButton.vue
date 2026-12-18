<script lang="ts" src="./AppButton.ts"></script>
<template>
  <button
    :type="type"
    class="button"
    :class="['button--' + variant, { 'button--busy': busy }]"
    :disabled="disabled || busy"
    :aria-busy="busy"
  >
    <AppIcon
      v-if="busy || icon"
      :name="busy ? 'LoaderCircle' : icon"
      :class="{ spinning: busy }"
      :size="16"
    /><slot />
  </button>
</template>
