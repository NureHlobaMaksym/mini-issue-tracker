<script lang="ts" src="./CommentThread.ts"></script>
<template>
  <section class="comment-section">
    <h3><AppIcon name="MessageSquare" :size="17" /> Обговорення</h3>
    <p
      v-if="!comments.length && !commentLoading && !commentError"
      class="muted"
    >
      Поки без коментарів. Почніть обговорення.
    </p>
    <CommentItem
      v-for="comment in comments"
      :key="comment.id"
      :comment="comment"
      :users="users"
    />
    <div v-if="commentError" class="inline-error" role="alert">
      {{ commentError
      }}<AppButton variant="text" @click="commentReload"
        >
Повторити завантаження
</AppButton
      >
    </div>
    <ScrollSentinel
      :loading="commentLoading"
      :disabled="!!commentError"
      @reached="commentLoadMore"
    />
    <form class="comment-form" @submit.prevent="send">
      <AppInput
        v-model="text"
        multiline
        label="Ваш коментар"
        placeholder="Додайте контекст або поділіться оновленням…"
        :maxlength="2000"
        :disabled="sending"
      />
      <div class="comment-actions">
        <AppSelect
          v-model="commentAuthor"
          :options="authorOptions"
          aria-label="Автор коментаря"
          :disabled="sending"
        /><AppButton type="submit" icon="Send" :busy="sending"
          >
Надіслати
</AppButton
        >
      </div>
      <p class="field-hint">
        Тестовий довідник авторів. Вхід в обліковий запис не потрібен.
      </p>
    </form>
  </section>
</template>
