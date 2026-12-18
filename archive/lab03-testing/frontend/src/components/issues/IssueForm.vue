<script lang="ts" src="./IssueForm.ts"></script>
<template>
  <form class="issue-form" @submit.prevent="workspace.save">
    <AppInput
      v-model="workspace.draft.title"
      label="Назва заявки"
      placeholder="Що потрібно покращити?"
      required
      :disabled="workspace.saving"
    />
    <p class="field-hint">Коротко й по суті. Від 3 до 120 символів.</p>
    <AppInput
      v-model="workspace.draft.description"
      label="Опис"
      multiline
      placeholder="Що сталося? Якого результату ви очікували?"
      :rows="6"
      :disabled="workspace.saving"
    />
    <p class="field-hint">
      Додайте деталі, що допоможуть відтворити проблему. До 2000 символів.
    </p>
    <div class="form-grid">
      <AppSelect
        v-model="workspace.draft.priority"
        label="Пріоритет"
        :options="priorityOptions"
        :disabled="workspace.saving"
      /><AppSelect
        v-if="!workspace.creating"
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
        >
Скасувати
</AppButton
      ><AppButton type="submit" icon="Check" :busy="workspace.saving">
{{
        workspace.creating ? "Створити заявку" : "Зберегти зміни"
      }}
</AppButton>
    </div>
  </form>
</template>
