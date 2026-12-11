<script lang="ts" src="./ProjectForm.ts"></script>
<template>
  <ModalPanel
    :open="model.opened"
    :title="model.editing ? 'Редагувати проєкт' : 'Новий проєкт'"
    size="compact"
    @close="model.close"
    ><form class="panel-body project-form" @submit.prevent="model.save">
      <AppInput
        v-model="model.draft.name"
        label="Назва"
        :maxlength="limits.projectName.max"
        required
        :disabled="model.saving"
      /><AppInput
        v-model="model.draft.description"
        label="Опис"
        multiline
        :rows="4"
        :maxlength="limits.projectDescription"
        :disabled="model.saving"
      />
      <div v-if="model.formError" class="inline-error" role="alert">
        {{ model.formError }}
      </div>
      <div class="form-footer">
        <AppButton
          variant="secondary"
          :disabled="model.saving"
          @click="model.close"
          >Скасувати</AppButton
        ><AppButton type="submit" :busy="model.saving">{{
          model.editing ? "Зберегти" : "Створити"
        }}</AppButton>
      </div>
    </form></ModalPanel
  >
</template>
