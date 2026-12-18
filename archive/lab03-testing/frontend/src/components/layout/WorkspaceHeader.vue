<script lang="ts" src="./WorkspaceHeader.ts"></script>
<template>
  <header class="topbar">
    <div class="breadcrumb">
      <span class="breadcrumb-icon"
        ><AppIcon name="LayoutDashboard" :size="17" /></span
      ><span>Робочий простір</span><span class="breadcrumb-separator">/</span
      ><strong>Заявки</strong>
    </div>
    <div class="topbar-right">
      <span class="local-pill"><i></i> Локальний проєкт</span
      ><span class="topbar-divider"></span><UserAvatar name="Local Workspace" />
    </div>
  </header>
</template>
