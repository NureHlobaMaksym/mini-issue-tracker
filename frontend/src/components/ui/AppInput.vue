<script lang="ts" src="./AppInput.ts"></script>
<template>
  <div class="field" :class="$attrs.class">
    <label v-if="label" :for="id" class="field-label">{{ label }}</label>
    <div class="input-wrap" :class="{ 'input-wrap--icon': icon }">
      <AppIcon
        v-if="icon"
        :name="icon"
        class="input-icon"
        :size="17"
      /><textarea
        v-if="multiline"
        :id="id"
        :value="modelValue"
        v-bind="inputAttrs()"
        @input="update"
      /><input
        v-else
        :id="id"
        :value="modelValue"
        v-bind="inputAttrs()"
        @input="update"
      />
    </div>
  </div>
</template>
