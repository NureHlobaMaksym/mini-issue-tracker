<script lang="ts" src="./AuthForm.ts"></script>
<template>
  <main class="auth-page">
    <section class="auth-card">
      <a class="auth-brand" href="/">Mini Issue Tracker</a>
      <div class="auth-tabs">
        <AppButton
          :variant="mode === 'login' ? 'tab-active' : 'tab'"
          :disabled="busy || mode === 'login'"
          @click="toggle"
          >Вхід</AppButton
        ><AppButton
          :variant="mode === 'register' ? 'tab-active' : 'tab'"
          :disabled="busy || mode === 'register'"
          @click="toggle"
          >Реєстрація</AppButton
        >
      </div>
      <p v-if="invitation" class="invitation-notice">
        Запрошення до «{{ invitation.project_name }}»
      </p>
      <div v-if="invitationError" class="inline-error" role="alert">
        {{ invitationError
        }}<AppButton variant="text" @click="clearInvitation"
          >Продовжити без запрошення</AppButton
        >
      </div>
      <form @submit.prevent="submit">
        <AppInput
          v-if="mode === 'register'"
          v-model="form.name"
          label="Ім’я"
          autocomplete="name"
          :maxlength="limits.name.max"
          required
          :disabled="busy"
        /><AppInput
          v-model="form.email"
          type="email"
          label="Електронна адреса"
          autocomplete="email"
          :maxlength="limits.email"
          required
          :disabled="busy"
        /><AppInput
          v-model="form.password"
          type="password"
          label="Пароль"
          :autocomplete="
            mode === 'register' ? 'new-password' : 'current-password'
          "
          :minlength="mode === 'register' ? limits.password.min : 1"
          :maxlength="limits.password.max"
          required
          :disabled="busy"
        />
        <p v-if="mode === 'register'" class="field-hint">
          Щонайменше {{ limits.password.min }} символів.
        </p>
        <div v-if="error" class="inline-error" role="alert">{{ error }}</div>
        <AppButton type="submit" :busy="busy" class="auth-submit">{{
          mode === "register" ? "Зареєструватися" : "Увійти"
        }}</AppButton>
      </form>
    </section>
  </main>
</template>
