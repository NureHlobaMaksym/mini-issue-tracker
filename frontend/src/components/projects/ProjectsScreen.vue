<script lang="ts" src="./ProjectsScreen.ts"></script>
<template>
  <main class="projects-main">
    <div class="board-toolbar">
      <span class="active-view">Проєкти</span>
      <div class="board-filters">
        <AppInput
          v-model="model.search"
          icon="Search"
          placeholder="Пошук проєктів"
          aria-label="Пошук проєктів"
          :search-limit="limits.search"
          class="search-field"
        /><AppButton icon="Plus" @click="model.create">Новий проєкт</AppButton>
      </div>
    </div>
    <div v-if="model.error" class="inline-error" role="alert">
      {{ model.error
      }}<AppButton variant="text" @click="model.reload">Повторити</AppButton>
    </div>
    <section class="projects-card">
      <ProjectTable
        v-if="model.items.length"
        :items="model.items"
        :user-id="auth.session!.user.id"
        @open="application.open"
        @edit="model.edit"
        @remove="model.confirmRemove"
      />
      <p v-else-if="!model.loading && !model.error" class="projects-empty">
        {{ model.search ? "Проєктів не знайдено" : "Поки немає проєктів" }}
      </p>
      <ScrollSentinel
        :loading="model.loading"
        :disabled="!!model.error"
        @reached="model.loadMore"
      />
    </section>
    <ProjectForm :model="model" /><DeleteProjectDialog :model="model" />
  </main>
</template>
