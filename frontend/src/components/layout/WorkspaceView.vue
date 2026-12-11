<script lang="ts" src="./WorkspaceView.ts"></script>
<template>
  <main class="board-main">
    <IssueFilters />
    <div v-if="workspace.error" class="inline-error" role="alert">
      {{ workspace.error }}
    </div>
    <IssueBoard /><IssueDetail /><CloseIssueDialog /><Transition name="toast"
      ><div v-if="workspace.notice" class="toast" role="status">
        <AppIcon name="Check" :size="16" />{{ workspace.notice }}
      </div></Transition
    >
  </main>
</template>
