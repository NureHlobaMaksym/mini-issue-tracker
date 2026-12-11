<script lang="ts" src="./EditIssueDialog.ts"></script>
<template>
  <ModalPanel
    :open="editing"
    title="Редагувати заявку"
    size="compact"
    @close="cancelEdit"
    ><form class="panel-body issue-form" @submit.prevent="save">
      <AppInput
        v-model="draft.title"
        label="Назва"
        :maxlength="limits.issueTitle.max"
        :minlength="limits.issueTitle.min"
        required
        :disabled="saving"
      /><AppInput
        v-model="draft.description"
        label="Опис"
        multiline
        :rows="5"
        :maxlength="limits.description"
        :disabled="saving"
      />
      <div v-if="detailError" class="inline-error" role="alert">
        {{ detailError }}
      </div>
      <div class="form-footer">
        <AppButton variant="secondary" :disabled="saving" @click="cancelEdit"
          >Скасувати</AppButton
        ><AppButton type="submit" :busy="saving">Зберегти</AppButton>
      </div>
    </form></ModalPanel
  >
</template>
