<script lang="ts" src="./CloseIssueDialog.ts"></script>
<template>
  <ModalPanel
    :open="!!closingIssue"
    title="Закрити заявку?"
    size="compact"
    @close="cancelClose"
  >
    <div class="panel-body">
      <p class="delete-description">
        Цю дію неможливо скасувати. Після закриття заявку «{{
          closingIssue?.title
        }}» не можна буде повернути до іншого статусу.
      </p>
      <div v-if="closingError" class="inline-error" role="alert">
        {{ closingError }}
      </div>
      <div class="form-footer">
        <AppButton
          variant="secondary"
          :disabled="!!movingId"
          @click="cancelClose"
          >Скасувати</AppButton
        >
        <AppButton :busy="!!movingId" @click="confirmClose"
          >Підтвердити</AppButton
        >
      </div>
    </div>
  </ModalPanel>
</template>
