<script lang="ts" src="./ProjectRow.ts"></script>
<template>
  <tr class="project-row" tabindex="0" @click="open" @keydown.enter="keyboard">
    <td>
      <AppButton variant="text" class="project-name" @click.stop="open">{{
        project.name
      }}</AppButton>
    </td>
    <td class="project-description">{{ project.description || "—" }}</td>
    <td class="project-date">{{ date }}</td>
    <td class="project-row-actions">
      <template v-if="isOwner"
        ><AppButton
          variant="icon"
          icon="Pencil"
          :aria-label="'Редагувати проєкт ' + project.name"
          @click.stop="edit" /><AppButton
          variant="icon"
          icon="Trash2"
          :aria-label="'Видалити проєкт ' + project.name"
          @click.stop="remove"
      /></template>
    </td>
  </tr>
</template>
