<script lang="ts" src="./IssueFilters.ts"></script>
<template>
  <div class="list-heading">
    <div class="list-title">
      <span class="list-title-icon"><AppIcon name="Inbox" :size="17" /></span>
      <h2>Заявки команди</h2>
    </div>
    <span class="sort-label"
      ><AppIcon name="Clock3" :size="14" /> За часом створення</span
    >
  </div>
  <div class="filters">
    <AppInput
      v-model="workspace.filters.search"
      icon="Search"
      placeholder="Пошук за назвою, описом або #ID…"
      aria-label="Пошук заявок"
      class="search-field"
    />
    <div class="filter-selects">
      <AppSelect
        v-model="workspace.filters.status"
        :options="statusOptions"
        aria-label="Фільтр за статусом"
      /><AppSelect
        v-model="workspace.filters.priority"
        :options="priorityOptions"
        aria-label="Фільтр за пріоритетом"
      />
    </div>
  </div>
</template>
