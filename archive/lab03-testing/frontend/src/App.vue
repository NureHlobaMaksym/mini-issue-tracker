<script lang="ts" src="./App.ts"></script>
<template>
  <div class="app-shell">
    <WorkspaceSidebar />
    <div class="main-shell">
      <WorkspaceHeader />
      <main class="workspace-main">
        <section class="page-heading">
          <div>
            <div class="eyebrow">
              <span class="tiny-line"></span> КОМАНДНИЙ ФОКУС
            </div>
            <h1>Великі ідеї. Чіткі задачі<span>.</span></h1>
            <p>Від першого «а що, якщо» до останнього «готово» — усе тут.</p>
          </div>
          <AppButton icon="Plus" @click="create">Нова заявка</AppButton>
        </section>
        <IssueStatistics />
        <section class="issues-card"><IssueFilters /><IssueTable /></section>
        <footer class="workspace-footer">
          <span
            ><AppIcon name="Orbit" :size="15" /> orbit · простір для руху
            вперед</span
          ><span>Mini Issue Tracker <i></i> Лабораторна робота №2</span>
        </footer>
      </main>
    </div>
    <IssueDetail /><Transition name="toast"
      >
<div v-if="notice" class="toast" role="status">
        <span><AppIcon name="Check" :size="16" /></span>{{ notice }}
      </div>
</Transition
    >
  </div>
</template>
