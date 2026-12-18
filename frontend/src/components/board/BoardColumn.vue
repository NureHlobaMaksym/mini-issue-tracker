<script lang="ts" src="./BoardColumn.ts"></script>
<template>
  <section
    class="board-column"
    :class="[
      'board-column--' + column.status,
      { 'board-column--over': hovering },
    ]"
    :aria-label="column.label"
    @dragover="enter"
    @dragleave="leave"
    @drop.prevent="drop"
  >
    <header class="column-header">
      <span class="column-dot"></span>
      <h2>{{ column.label }}</h2>
      <span v-if="count !== null" class="column-count">{{ column.total }}</span>
    </header>
    <AppInput
      v-model="column.search"
      icon="Search"
      placeholder="Пошук заявок"
      :aria-label="'Пошук: ' + column.label"
      :search-limit="limits.search"
      class="column-search"
    />
    <div class="column-scroll">
      <BoardCard
        v-for="issue in column.items"
        :key="issue.id"
        :issue="issue"
        :users="users"
        :busy="movingId === issue.id"
        @open="open"
        @move="move"
      />
      <p
        v-if="!column.items.length && !column.loading && !column.error"
        class="column-empty"
      >
        Немає заявок
      </p>
      <div v-if="column.error" class="inline-error" role="alert">
        {{ column.error
        }}<AppButton variant="text" @click="retry">Повторити</AppButton>
      </div>
      <ScrollSentinel
        :loading="column.loading"
        :disabled="!!column.error"
        @reached="load"
      />
    </div>
  </section>
</template>
