<script lang="ts" src="./IssueDetail.ts"></script>
<template>
  <ModalPanel
    :open="panelOpen && !editing && !confirmingDelete"
    :size="creating ? 'compact' : 'detail'"
    :title="
      creating
        ? 'Нова заявка'
        : selected
          ? '#' + selected.display_number
          : 'Завантаження'
    "
    @close="close"
  >
    <div v-if="opening" class="panel-loading">
      <AppIcon name="LoaderCircle" class="spinning" />
    </div>
    <div v-else-if="creating" class="panel-body"><IssueForm /></div>
    <div v-else-if="selected" class="panel-body issue-detail-body">
      <div class="detail-badges">
        <StatusBadge :status="selected.status" /><AppSelect
          v-model="detailPriority"
          variant="badge"
          :options="priorityOptions"
          aria-label="Пріоритет заявки"
          :disabled="saving"
        />
      </div>
      <div class="detail-text">
        <AppButton
          variant="icon"
          icon="Pencil"
          class="edit-pencil"
          aria-label="Редагувати назву й опис"
          @click="edit"
        />
        <h2 class="detail-title">{{ selected.title }}</h2>
        <div v-if="selected.description" class="detail-description">
          {{ selected.description }}
        </div>
      </div>
      <div class="detail-properties">
        <AppSelect
          v-model="detailAssignee"
          variant="assignee"
          :options="userOptions"
          aria-label="Виконавець заявки"
          :disabled="saving"
        /><span class="detail-created">{{
          format.dateTime(selected.created_at)
        }}</span
        ><AppButton
          variant="icon"
          icon="Trash2"
          aria-label="Видалити заявку"
          :disabled="saving"
          @click="confirmRemove"
        />
      </div>
      <div v-if="detailError" class="inline-error" role="alert">
        {{ detailError }}
      </div>
      <CommentThread />
    </div>
    <div v-else-if="detailError" class="panel-body inline-error" role="alert">
      {{ detailError }}
    </div>
  </ModalPanel>
  <EditIssueDialog />
  <DeleteIssueDialog />
</template>
