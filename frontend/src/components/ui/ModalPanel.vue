<script lang="ts" src="./ModalPanel.ts"></script>
<template>
  <Teleport to="body"
    ><Transition name="modal"
      ><div v-if="open" class="modal-layer">
        <div class="modal-backdrop" @click="$emit('close')"></div>
        <section
          ref="panel"
          class="modal-dialog"
          :class="'modal-dialog--' + size"
          role="dialog"
          aria-modal="true"
          :aria-label="title"
          tabindex="-1"
        >
          <div class="panel-top">
            <h2 class="modal-title">{{ title }}</h2>
            <AppButton
              variant="icon"
              icon="X"
              aria-label="Закрити"
              @click="$emit('close')"
            />
          </div>
          <slot />
        </section></div></Transition
  ></Teleport>
</template>
