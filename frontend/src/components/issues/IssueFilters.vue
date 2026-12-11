<script lang="ts" src="./IssueFilters.ts"></script>
<template>
  <div class="board-toolbar">
    <div class="board-context">
      <AppButton
        variant="icon"
        icon="ArrowLeft"
        aria-label="До проєктів"
        @click="application.back"
      /><span class="active-view">{{ workspace.project.name }}</span>
    </div>
    <div class="board-filters">
      <AppSelect
        v-model="workspace.filters.priority"
        :options="priorityOptions"
        aria-label="Фільтр за пріоритетом"
      /><AppButton icon="Plus" @click="workspace.create">Нова заявка</AppButton>
    </div>
  </div>
</template>
