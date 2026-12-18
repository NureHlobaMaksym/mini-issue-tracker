<script lang="ts" src="./IssueForm.ts"></script>
<template>
  <form class="issue-form" @submit.prevent="workspace.save">
    <AppInput
      v-model="workspace.draft.title"
      label="Назва"
      placeholder="Назва заявки"
      required
      :disabled="workspace.saving"
    /><AppInput
      v-model="workspace.draft.description"
      label="Опис"
      multiline
      :rows="4"
      :disabled="workspace.saving"
    />
    <div class="form-grid">
      <AppSelect
        v-model="workspace.draft.priority"
        label="Пріоритет"
        :options="priorityOptions"
        :disabled="workspace.saving"
      /><AppSelect
        v-model="workspace.selectedAssignee"
        label="Виконавець"
        :options="workspace.userOptions"
        :disabled="workspace.saving"
      />
    </div>
    <div v-if="workspace.detailError" class="inline-error" role="alert">
      {{ workspace.detailError }}
    </div>
    <div class="form-footer">
      <AppButton
        variant="secondary"
        :disabled="workspace.saving"
        @click="workspace.cancelForm"
        >Скасувати</AppButton
      ><AppButton type="submit" :busy="workspace.saving">{{
        workspace.creating ? "Створити" : "Зберегти"
      }}</AppButton>
    </div>
  </form>
</template>
