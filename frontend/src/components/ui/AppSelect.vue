<script lang="ts" src="./AppSelect.ts"></script>
<template>
  <div
    ref="root"
    class="field custom-select"
    :class="'custom-select--' + variant"
  >
    <label v-if="label" :for="id" class="field-label">{{ label }}</label>
    <AppButton
      :id="id"
      variant="secondary"
      class="select-trigger"
      v-bind="$attrs"
      :disabled="disabled"
      role="combobox"
      aria-haspopup="listbox"
      :aria-expanded="opened"
      :aria-controls="id + '-options'"
      @click="toggle"
      @keydown="keydown"
    >
      <UserAvatar
        v-if="selected?.avatarName"
        :name="selected.avatarName" /><AppIcon
        v-else-if="variant === 'assignee'"
        name="UserRound"
        :size="18" />
      <span class="select-label">{{
        selected?.label || "Оберіть"
      }}</span><AppIcon name="ChevronDown" :size="14"
    /></AppButton>
    <div
      v-if="opened"
      :id="id + '-options'"
      ref="popup"
      class="select-popup"
      :style="style"
      role="listbox"
      :aria-label="label || 'Варіанти'"
    >
      <AppButton
        v-for="(option, index) in options"
        :key="option.value"
        variant="text"
        class="select-option"
        :class="{ 'select-option--active': index === active }"
        role="option"
        :aria-selected="option.value === modelValue"
        tabindex="-1"
        @pointerdown.prevent
        @click="choose(option)"
        ><UserAvatar v-if="option.avatarName" :name="option.avatarName" /><span
          class="select-label"
          >{{ option.label }}</span
        ><AppIcon v-if="option.value === modelValue" name="Check" :size="16"
      /></AppButton>
    </div>
  </div>
</template>
