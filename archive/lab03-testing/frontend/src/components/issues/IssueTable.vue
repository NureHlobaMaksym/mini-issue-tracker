<script lang="ts" src="./IssueTable.ts"></script>
<template>
  <div v-if="error" class="error-state" role="alert">
    <AppIcon name="TriangleAlert" :size="24" />
    <h3>Не вдалося завантажити заявки</h3>
    <p>{{ error }}</p>
    <AppButton variant="secondary" @click="initialize"
      >
Спробувати знову
</AppButton
    >
  </div>
  <div v-else-if="!loading && !items.length" class="empty-state">
    <div class="empty-illustration">
      <span></span><AppIcon name="Inbox" :size="36" /><i
        ><AppIcon name="Plus" :size="15"
      /></i>
    </div>
    <span class="eyebrow">ПРОСТІР ДЛЯ НОВИХ ІДЕЙ</span>
    <h3>
      {{
        filters.search || filters.status || filters.priority
          ? "Збігів поки немає"
          : "Великий результат починається з першої заявки"
      }}
    </h3>
    <p>
      {{
        filters.search || filters.status || filters.priority
          ? "Спробуйте змінити фільтри або пошуковий запит."
          : "Опишіть проблему, визначте пріоритет і допоможіть команді сфокусуватися на важливому."
      }}
    </p>
    <AppButton
      v-if="!filters.search && !filters.status && !filters.priority"
      icon="Plus"
      @click="create"
      >
Створити першу заявку
</AppButton
    >
  </div>
  <div v-else class="table-wrap">
    <table class="issue-table">
      <thead>
        <tr>
          <th>ID</th>
          <th>Назва заявки</th>
          <th>Статус</th>
          <th>Пріоритет</th>
          <th>Виконавець</th>
          <th>Створено</th>
          <th><span class="sr-only">Дії</span></th>
        </tr>
      </thead>
      <tbody>
        <IssueRow
          v-for="issue in items"
          :key="issue.id"
          :issue="issue"
          :users="users"
          @open="open"
        />
      </tbody>
    </table>
    <ScrollSentinel
      :loading="loading"
      :disabled="!!error"
      @reached="loadMore"
    />
  </div>
</template>
