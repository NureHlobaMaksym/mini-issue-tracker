<script lang="ts" src="./IssueBoard.ts"></script>
<template>
  <div class="issue-board">
    <BoardColumn
      v-for="column in columns"
      :key="column.status"
      :column="column"
      :users="users"
      :moving-id="movingId"
      @open="open"
      @move="moveIssue"
      @load="loadMore"
      @retry="reload"
    />
  </div>
</template>
