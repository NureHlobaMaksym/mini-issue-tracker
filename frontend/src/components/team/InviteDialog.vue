<script lang="ts" src="./InviteDialog.ts"></script>
<template>
  <ModalPanel
    :open="application.invite.opened"
    title="Запросити в проєкт"
    size="compact"
    @close="application.invite.close"
    ><div class="panel-body">
      <div v-if="application.invite.busy" class="panel-loading">
        Завантаження…
      </div>
      <template v-else
        ><div v-if="application.invite.valid" class="invite-link-row">
          <AppInput
            :model-value="application.invite.link"
            label="Посилання-запрошення"
            readonly
          /><AppButton
            variant="icon"
            :icon="application.invite.copied ? 'Check' : 'Copy'"
            :aria-label="
              application.invite.copied ? 'Скопійовано' : 'Скопіювати посилання'
            "
            @click="application.invite.copy"
          />
        </div>
        <div
          v-if="application.invite.valid"
          class="invitation-countdown"
          role="timer"
        >
          <AppIcon name="Clock3" :size="18" />
          <div>
            <span class="countdown-label">До завершення дії</span
            ><strong>{{ application.invite.remaining }}</strong>
          </div>
        </div>
        <div v-else class="invite-expired">
          <span v-if="application.invite.invalid" class="muted"
            >Попереднє посилання більше не діє</span
          ><AppButton icon="Plus" @click="application.invite.generate"
            >Створити посилання</AppButton
          >
        </div></template
      >
      <div v-if="application.invite.error" class="inline-error" role="alert">
        {{ application.invite.error }}
      </div>
    </div></ModalPanel
  >
</template>
