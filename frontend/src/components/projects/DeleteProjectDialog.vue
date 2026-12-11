<script lang="ts" src="./DeleteProjectDialog.ts"></script>
<template>
  <ModalPanel
    :open="!!model.removing"
    title="Видалити проєкт?"
    size="compact"
    @close="model.close"
    ><div class="panel-body">
      <p class="delete-description">
        Проєкт «{{ model.removing?.name }}» та його задачі більше не будуть
        доступні.
      </p>
      <div v-if="model.formError" class="inline-error" role="alert">
        {{ model.formError }}
      </div>
      <div class="form-footer">
        <AppButton
          variant="secondary"
          :disabled="model.saving"
          @click="model.close"
          >Скасувати</AppButton
        ><AppButton variant="danger" :busy="model.saving" @click="model.remove"
          >Видалити</AppButton
        >
      </div>
    </div></ModalPanel
  >
</template>
