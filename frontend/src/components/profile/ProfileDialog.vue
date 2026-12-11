<script lang="ts" src="./ProfileDialog.ts"></script>
<template>
  <ModalPanel
    :open="application.profileOpened"
    title="Профіль"
    size="compact"
    @close="application.closeProfile"
    ><form class="panel-body profile-form" @submit.prevent="save">
      <AppInput
        v-model="name"
        label="Ім’я"
        autocomplete="name"
        :maxlength="limits.name.max"
        required
        :disabled="saving"
      /><AppInput
        :model-value="auth.session?.user.email || ''"
        label="Електронна адреса"
        type="email"
        readonly
        :maxlength="limits.email"
      />
      <div v-if="error || auth.error" class="inline-error" role="alert">
        {{ error || auth.error }}
      </div>
      <div class="form-footer profile-actions">
        <AppButton
          variant="danger"
          icon="LogOut"
          :busy="auth.busy"
          :disabled="saving"
          @click="auth.logout"
          >Вийти</AppButton
        ><AppButton type="submit" :busy="saving">Зберегти</AppButton>
      </div>
    </form></ModalPanel
  >
</template>
