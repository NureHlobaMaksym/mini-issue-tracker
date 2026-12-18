<script lang="ts" src="./CommentItem.ts"></script>
<template>
  <article class="comment-item">
    <UserAvatar :name="name" />
    <div class="comment-content">
      <header>
        <strong>{{ name }}</strong
        ><time :datetime="comment.created_at">{{ date }}</time>
      </header>
      <p>{{ comment.text }}</p>
    </div>
  </article>
</template>
