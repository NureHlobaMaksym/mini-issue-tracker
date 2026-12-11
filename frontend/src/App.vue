<script lang="ts" src="./App.ts"></script>
<template>
  <div v-if="checking" class="app-loading" role="status">
    <AppIcon name="LoaderCircle" class="spinning" /><span class="sr-only"
      >Завантаження</span
    >
  </div>
  <template v-else
    ><AuthForm v-if="!session" /><template v-else
      ><ApplicationView :key="accountKey" /><InvitationPrompt /></template
  ></template>
</template>
