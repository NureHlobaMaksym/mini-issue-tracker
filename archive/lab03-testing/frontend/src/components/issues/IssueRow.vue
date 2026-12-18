<script lang="ts" src="./IssueRow.ts"></script>
<template>
  <tr>
    <td class="issue-id">ORB-{{ issue.id }}</td>
    <td class="issue-title-cell">
      <AppButton variant="text" @click="open">{{ issue.title }}</AppButton
      ><span v-if="issue.description" class="issue-preview">{{
        issue.description
      }}</span>
    </td>
    <td><StatusBadge :status="issue.status" /></td>
    <td><PriorityBadge :priority="issue.priority" /></td>
    <td>
      <span class="assignee-cell"
        ><UserAvatar :name="assignee" /><span>{{
          assignee || "Не призначено"
        }}</span></span
      >
    </td>
    <td class="date-cell">{{ date }}</td>
    <td>
      <AppButton
        variant="icon"
        icon="ArrowUpRight"
        :aria-label="'Відкрити заявку ' + issue.id"
        @click="open"
      />
    </td>
  </tr>
</template>
