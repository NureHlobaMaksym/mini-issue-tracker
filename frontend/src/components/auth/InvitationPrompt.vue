<script lang="ts" src="./InvitationPrompt.ts"></script>
<template>
  <ModalPanel
    :open="!!token && !!session && (!!invitation || !!invitationError)"
    title="Запрошення"
    @close="clearInvitation"
    ><div class="panel-body">
      <p v-if="invitation">Приєднатися до «{{ invitation.project_name }}»?</p>
      <div v-if="invitationError" class="inline-error" role="alert">
        {{ invitationError }}
      </div>
      <div class="form-footer">
        <AppButton variant="secondary" :disabled="busy" @click="clearInvitation"
          >Скасувати</AppButton
        ><AppButton
          v-if="invitation && !invitationError"
          :busy="busy"
          @click="accept"
          >Приєднатися</AppButton
        >
      </div>
    </div></ModalPanel
  >
</template>
