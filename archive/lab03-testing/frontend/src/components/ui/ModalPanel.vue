<script lang="ts" src="./ModalPanel.ts"></script>
<template>
  <Teleport to="body"
    >
<Transition name="panel"
      >
<div v-if="open" class="modal-layer">
        <div class="modal-backdrop" @click="$emit('close')"></div>
        <section
          ref="panel"
          class="detail-panel"
          role="dialog"
          aria-modal="true"
          :aria-label="title"
          tabindex="-1"
        >
          <div class="panel-top">
            <span class="eyebrow">{{ title }}</span
            ><AppButton
              variant="icon"
              icon="X"
              aria-label="Закрити панель"
              @click="$emit('close')"
            />
          </div>
          <slot />
        </section>
</div>
</Transition
  >
</Teleport>
</template>
