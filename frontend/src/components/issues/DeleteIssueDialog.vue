<script lang="ts" src="./DeleteIssueDialog.ts"></script>
<template>
  <ModalPanel
    :open="confirmingDelete"
    title="Видалити заявку?"
    size="compact"
    @close="cancelRemove"
    ><div class="panel-body">
      <p class="delete-description">
        Заявку «{{ selected?.title }}» буде видалено.
      </p>
      <div v-if="detailError" class="inline-error" role="alert">
        {{ detailError }}
      </div>
      <div class="form-footer">
        <AppButton variant="secondary" :disabled="saving" @click="cancelRemove"
          >Скасувати</AppButton
        ><AppButton variant="danger" :busy="saving" @click="remove"
          >Видалити</AppButton
        >
      </div>
    </div></ModalPanel
  >
</template>
