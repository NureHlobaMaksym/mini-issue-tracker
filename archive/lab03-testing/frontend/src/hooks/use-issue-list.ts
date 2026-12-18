import { reactive, ref, onMounted, onBeforeUnmount, watch } from "vue";
import type { Issue } from "../interfaces/issue.interface";
import type { User } from "../interfaces/user.interface";
import { issueService } from "../services/issue.service";
export function useIssueList() {
  const items = ref<Issue[]>([]),
    users = ref<User[]>([]),
    loading = ref(false),
    error = ref("");
  const filters = reactive({ status: "", priority: "", search: "" });
  const statistics = ref({ total: 0, open: 0, in_progress: 0, closed: 0 });
  let total = 0,
    version = 0,
    timer: ReturnType<typeof setTimeout>;
  async function loadMore() {
    if (loading.value || error.value || items.value.length >= total) return;
    const current = version;
    loading.value = true;
    try {
      const page = await issueService.list(items.value.length, { ...filters });
      if (current === version) {
        items.value.push(...page.items);
        total = page.total;
      }
    } catch (e) {
      if (current === version) error.value = (e as Error).message;
    } finally {
      if (current === version) loading.value = false;
    }
  }
  async function reload() {
    version++;
    items.value = [];
    total = Infinity;
    loading.value = false;
    error.value = "";
    await loadMore();
  }
  async function refresh() {
    await Promise.all([
      reload(),
      issueService
        .statistics()
        .then((s) => (statistics.value = s))
        .catch((e) => (error.value = e.message)),
    ]);
  }
  async function initialize() {
    await Promise.all([
      refresh(),
      issueService
        .users()
        .then((u) => (users.value = u))
        .catch((e) => (error.value = e.message)),
    ]);
  }
  watch(
    () => [filters.status, filters.priority],
    () => {
      clearTimeout(timer);
      void reload();
    },
  );
  watch(
    () => filters.search,
    () => {
      clearTimeout(timer);
      timer = setTimeout(() => void reload(), 300);
    },
  );
  onMounted(initialize);
  onBeforeUnmount(() => {
    clearTimeout(timer);
    version++;
  });
  return {
    items,
    users,
    loading,
    error,
    filters,
    statistics,
    loadMore,
    reload,
    refresh,
    initialize,
  };
}
