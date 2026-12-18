<script lang="ts" src="./UserAvatar.ts"></script>
<template>
  <span
    class="avatar"
    :class="{ 'avatar--empty': !name }"
    :title="name || 'Не призначено'"
    >{{ initials }}</span
  >
</template>
