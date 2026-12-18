<script lang="ts" src="./IssueDetail.ts"></script>
<template>
  <ModalPanel
    :open="panelOpen"
    :title="
      creating
        ? 'Нова заявка'
        : selected
          ? 'ORB-' + selected.id
          : 'Завантаження заявки'
    "
    @close="close"
    >
<div v-if="opening" class="panel-loading">
      <AppIcon name="LoaderCircle" class="spinning" />
    </div>
    <div v-else-if="creating || editing" class="panel-body">
      <div class="panel-heading-icon"><AppIcon name="Pencil" :size="24" /></div>
      <h2>
        {{ creating ? "Нова ідея. Наступний крок." : "Редагування заявки" }}
      </h2>
      <p class="panel-subtitle">
        {{
          creating
            ? "Додайте контекст — команда подбає про решту."
            : "Уточніть деталі та відповідального за результат."
        }}
      </p>
      <IssueForm />
    </div>
    <div v-else-if="selected" class="panel-body">
      <div class="detail-badges">
        <StatusBadge :status="selected.status" /><PriorityBadge
          :priority="selected.priority"
        />
      </div>
      <h2 class="detail-title">{{ selected.title }}</h2>
      <p class="detail-created">
        Створено {{ format.dateTime(selected.created_at) }}
      </p>
      <div class="detail-description">
        {{ selected.description || "Опис ще не додано." }}
      </div>
      <div class="detail-properties">
        <div>
          <span class="field-label">Статус</span
          ><AppSelect
            :model-value="selected.status"
            :options="statuses"
            :disabled="saving || selected.status === 'CLOSED'"
            aria-label="Змінити статус заявки"
            @update:model-value="changeStatus"
          />
        </div>
        <div>
          <span class="field-label">Виконавець</span
          ><span class="assignee-detail"
            ><UserAvatar :name="assigneeName" />{{
              assigneeName || "Не призначено"
            }}</span
          >
        </div>
      </div>
      <AppButton
        v-if="selected.status !== 'CLOSED'"
        variant="secondary"
        icon="Pencil"
        :disabled="saving"
        @click="edit"
        >
Редагувати заявку
</AppButton
      >
      <p v-else class="closed-note">
        <AppIcon name="CheckCheck" :size="16" /> Заявку закрито. Обговорення
        залишається відкритим.
      </p>
      <div v-if="detailError" class="inline-error" role="alert">
        {{ detailError }}
      </div>
      <CommentThread />
    </div>
    <div v-else-if="detailError" class="panel-body inline-error" role="alert">
      {{ detailError }}
    </div>
</ModalPanel
  >
</template>
