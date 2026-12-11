<script lang="ts" src="./CommentThread.ts"></script>
<template>
  <section class="comment-section">
    <h3>Коментарі</h3>
    <div class="comment-list">
      <CommentItem
        v-for="comment in comments"
        :key="comment.id"
        :comment="comment"
        :users="users"
      />
      <div v-if="commentError" class="inline-error" role="alert">
        {{ commentError
        }}<AppButton variant="text" @click="commentReload">Повторити</AppButton>
      </div>
      <ScrollSentinel
        :loading="commentLoading"
        :disabled="!!commentError"
        @reached="commentLoadMore"
      />
    </div>
    <form class="comment-form" @submit.prevent="send">
      <AppInput
        v-model="text"
        multiline
        label="Коментар"
        placeholder="Написати коментар"
        :maxlength="limits.comment"
        :rows="2"
        :disabled="sending"
        @keydown="commentKeydown"
      />
      <div class="comment-actions">
        <AppButton type="submit" icon="Send" :busy="sending"
          >Надіслати</AppButton
        >
      </div>
    </form>
  </section>
</template>
