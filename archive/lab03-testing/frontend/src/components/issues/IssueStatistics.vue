<script lang="ts" src="./IssueStatistics.ts"></script>
<template>
  <section class="statistics" aria-label="Огляд заявок">
    <article class="stat-card">
      <div class="stat-heading">
        Усі заявки<span class="stat-icon stat-icon--purple"
          ><AppIcon name="Inbox" :size="18"
        /></span>
      </div>
      <div class="stat-value">
        {{ statistics.total }}<span>у просторі</span>
      </div>
      <div class="stat-caption">Усе важливе в одному місці</div>
    </article>
    <article class="stat-card">
      <div class="stat-heading">
        Відкрито<span class="stat-icon stat-icon--blue"
          ><AppIcon name="Circle" :size="18"
        /></span>
      </div>
      <div class="stat-value">
        {{ statistics.open }}<span>очікують на старт</span>
      </div>
      <div class="stat-caption">
        <i class="dot dot--blue"></i> Нові можливості для покращень
      </div>
    </article>
    <article class="stat-card">
      <div class="stat-heading">
        У роботі<span class="stat-icon stat-icon--amber"
          ><AppIcon name="Clock3" :size="18"
        /></span>
      </div>
      <div class="stat-value">
        {{ statistics.in_progress }}<span>у фокусі команди</span>
      </div>
      <div class="stat-caption">
        <i class="dot dot--amber"></i> Рухаємося до результату
      </div>
    </article>
    <article class="stat-card">
      <div class="stat-heading">
        Закрито<span class="stat-icon stat-icon--green"
          ><AppIcon name="CheckCheck" :size="18"
        /></span>
      </div>
      <div class="stat-value">{{ statistics.closed }}<span>готово</span></div>
      <div class="stat-caption">
        <i class="dot dot--green"></i> Ще на крок ближче до мети
      </div>
    </article>
  </section>
</template>
