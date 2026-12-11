<script lang="ts" src="./WorkspaceHeader.ts"></script>
<template>
  <header class="workspace-header">
    <a class="brand" href="/">Mini Issue Tracker</a>
    <div class="header-actions">
      <AppButton
        v-if="application.project"
        variant="secondary"
        icon="Users"
        @click="application.members.open"
        >Учасники</AppButton
      >
      <AppButton
        v-if="application.project && application.canInvite"
        variant="secondary"
        icon="UserPlus"
        @click="application.invite.open"
        >Запросити</AppButton
      ><AppButton
        variant="avatar"
        icon="UserRound"
        aria-label="Профіль"
        title="Профіль"
        @click="application.showProfile"
      />
      <AppButton
        variant="icon"
        class="logout-action"
        icon="LogOut"
        aria-label="Вийти"
        :busy="auth.busy"
        @click="auth.logout"
      />
    </div>
  </header>
</template>
