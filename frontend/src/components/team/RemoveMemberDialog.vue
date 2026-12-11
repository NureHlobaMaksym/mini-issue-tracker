<script lang="ts" src="./RemoveMemberDialog.ts"></script>
<template>
  <ModalPanel
    :open="model.opened && !!model.pendingRemoval"
    title="Виключити учасника?"
    size="compact"
    @close="model.cancelRemoval"
  >
    <div class="panel-body">
      <p class="delete-description">
        Учасник «{{ model.pendingRemoval?.name }}» втратить доступ до проєкту.
        Його заявки залишаться без виконавця.
      </p>
      <div v-if="model.removalError" class="inline-error" role="alert">
        {{ model.removalError }}
      </div>
      <div class="form-footer">
        <AppButton
          variant="secondary"
          :disabled="!!model.removing"
          @click="model.cancelRemoval"
          >Скасувати</AppButton
        >
        <AppButton variant="danger" :busy="!!model.removing" @click="model.kick"
          >Виключити</AppButton
        >
      </div>
    </div>
  </ModalPanel>
</template>
