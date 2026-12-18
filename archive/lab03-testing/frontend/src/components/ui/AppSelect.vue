<script lang="ts" src="./AppSelect.ts"></script>
<template>
  <div class="field">
    <label v-if="label" :for="id" class="field-label">{{ label }}</label>
    <div class="select-wrap">
      <select :id="id" :value="modelValue" v-bind="$attrs" @change="update">
        <option
          v-for="option in options"
          :key="option.value"
          :value="option.value"
        >
          {{ option.label }}
        </option>
</select
      ><AppIcon name="ChevronDown" :size="14" />
    </div>
  </div>
</template>
