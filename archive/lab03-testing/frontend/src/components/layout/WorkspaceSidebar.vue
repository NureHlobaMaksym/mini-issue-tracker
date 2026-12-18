<script lang="ts" src="./WorkspaceSidebar.ts"></script>
<template>
  <aside class="sidebar">
    <a href="/" class="brand"
      ><span class="brand-mark"><AppIcon name="Orbit" :size="25" /></span
      >orbit<span class="brand-dot">.</span></a
    >
    <div class="workspace-switch">
      <span class="workspace-symbol">M</span>
      <div>
        <strong>Mini Issue Tracker</strong><span>Командний простір</span>
      </div>
      <AppIcon name="ChevronDown" :size="14" />
    </div>
    <div class="nav-label">РОБОЧИЙ ПРОСТІР</div>
    <nav>
      <AppButton variant="nav-active" icon="Inbox" @click="reset"
        >
Усі заявки<span class="nav-count">{{
          workspace.statistics.total
        }}</span>
</AppButton
      ><a
        class="nav-link"
        href="http://127.0.0.1:3100/docs"
        target="_blank"
        rel="noopener"
        ><AppIcon name="FileText" :size="17" />Документація API<AppIcon
          name="ArrowUpRight"
          :size="14"
      /></a>
    </nav>
    <div class="sidebar-note">
      <span class="note-orbit"><AppIcon name="Orbit" :size="24" /></span
      ><strong>Менше хаосу.<br />Більше результату.</strong>
      <p>Кожна проблема — це наступний крок до кращого продукту.</p>
      <span class="note-tag">ОДНА КОМАНДА · СПІЛЬНИЙ ФОКУС</span>
    </div>
    <div class="sidebar-footer">
      <UserAvatar name="Local Workspace" />
      <div>
        <strong>Локальний простір</strong><span><i></i> Готовий до роботи</span>
      </div>
    </div>
  </aside>
</template>
