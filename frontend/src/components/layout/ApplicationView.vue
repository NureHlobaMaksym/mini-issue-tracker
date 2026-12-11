<script lang="ts" src="./ApplicationView.ts"></script>
<template>
  <div class="application-shell">
    <WorkspaceHeader />
    <div v-if="error" class="application-error inline-error" role="alert">
      {{ error }}
    </div>
    <div v-if="opening" class="panel-loading" role="status">
      <AppIcon name="LoaderCircle" class="spinning" />
    </div>
    <WorkspaceView
      v-else-if="project"
      :key="project.id"
      :project="project"
    /><ProjectsScreen
      v-else
    /><ProfileDialog /><InviteDialog /><MembersDialog />
  </div>
</template>
