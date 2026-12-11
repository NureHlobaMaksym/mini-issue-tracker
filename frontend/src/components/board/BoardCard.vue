<script lang="ts" src="./BoardCard.ts"></script>
<template>
  <article
    class="board-card"
    :class="{ 'board-card--busy': busy }"
    :draggable="draggable"
    tabindex="0"
    :aria-label="issue.title + '. Відкрити заявку'"
    @click="open"
    @dragstart="dragStart"
    @keydown="keyboard"
  >
    <div class="card-meta">
      <span class="card-id">#{{ issue.display_number }}</span
      ><PriorityBadge :priority="issue.priority" /><AppIcon
        v-if="draggable"
        name="GripVertical"
        :size="15"
        class="drag-handle"
      />
    </div>
    <AppButton
      variant="text"
      class="card-title"
      :disabled="busy"
      :aria-label="issue.title + '. Відкрити заявку'"
      @click.stop="open"
      >{{ issue.title }}</AppButton
    >
    <p v-if="issue.description" class="card-description">
      {{ issue.description }}
    </p>
    <div class="card-footer">
      <span v-if="name" class="card-assignee"
        ><UserAvatar :name="name" /><span>{{ name }}</span></span
      ><span v-else class="muted">Не призначено</span
      ><AppIcon v-if="busy" name="LoaderCircle" class="spinning" :size="15" />
    </div>
  </article>
</template>
