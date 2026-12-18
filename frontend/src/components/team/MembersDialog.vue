<script lang="ts" src="./MembersDialog.ts"></script>
<template>
  <ModalPanel
    :open="model.opened && !model.pendingRemoval"
    title="Учасники"
    size="members"
    @close="model.close"
    ><div class="panel-body members-body">
      <AppInput
        v-model="model.search"
        icon="Search"
        placeholder="Пошук учасників"
        aria-label="Пошук учасників"
        :search-limit="limits.search"
      />
      <div class="members-list">
        <div v-for="user in model.items" :key="user.id" class="member-row">
          <UserAvatar :name="user.name" /><span class="member-name">{{
            user.name
          }}</span
          ><span v-if="user.id === application.project?.owner_id" class="muted"
            >Власник</span
          ><AppButton
            v-else-if="application.canInvite"
            variant="icon"
            class="kick-action"
            icon="UserMinus"
            :aria-label="'Вигнати ' + user.name"
            :title="'Вигнати ' + user.name"
            @click="model.confirmRemoval(user)"
          />
        </div>
        <div v-if="model.error" class="inline-error" role="alert">
          {{ model.error
          }}<AppButton variant="text" @click="model.reload"
            >Повторити</AppButton
          >
        </div>
        <ScrollSentinel
          :loading="model.loading"
          :disabled="!!model.error"
          @reached="model.loadMore"
        />
      </div></div
  ></ModalPanel>
  <RemoveMemberDialog />
</template>
