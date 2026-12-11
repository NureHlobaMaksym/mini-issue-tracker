<script lang="ts" src="./ProjectTable.ts"></script>
<template>
  <div class="project-table-wrap">
    <table class="project-table">
      <thead>
        <tr>
          <th>Проєкт</th>
          <th>Опис</th>
          <th>Створено</th>
          <th><span class="sr-only">Дії</span></th>
        </tr>
      </thead>
      <tbody>
        <ProjectRow
          v-for="project in items"
          :key="project.id"
          :project="project"
          :user-id="userId"
          @open="$emit('open', $event)"
          @edit="$emit('edit', $event)"
          @remove="$emit('remove', $event)"
        />
      </tbody>
    </table>
  </div>
</template>
