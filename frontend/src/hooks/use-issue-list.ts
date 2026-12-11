import { APPLICATION_EVENTS } from "../constants/application-events";
import { PAGE_SIZE } from "../constants/page-size";
import { UI_TIMING } from "../constants/ui-timing";
import { reactive, ref, onMounted, onBeforeUnmount, watch } from "vue";
import type { Issue } from "../interfaces/issue.interface";
import type { User } from "../interfaces/user.interface";
import type { BoardColumn } from "../interfaces/board-column.interface";
import { issueService } from "../services/issue.service";
import { STATUS_OPTIONS } from "../constants/status-options";
export function useIssueList(projectId: number) {
  const users = ref<User[]>([]),
    error = ref(""),
    filters = reactive({ priority: "" });
  const columns = reactive<BoardColumn[]>(
    STATUS_OPTIONS.map((status) => ({
      status: status.value as Issue["status"],
      label: status.label,
      search: "",
      items: [],
      total: Infinity,
      loading: false,
      error: "",
    })),
  );
  const versions = new Map<string, number>(),
    timers = new Map<string, ReturnType<typeof setTimeout>>();
  let disposed = false,
    poll: ReturnType<typeof setInterval>;
  const generation = (column: BoardColumn) => versions.get(column.status) ?? 0;
  const query = (column: BoardColumn) => ({
    priority: filters.priority,
    status: column.status,
    search: column.search,
  });
  async function loadMore(status: Issue["status"]) {
    const column = columns.find((c) => c.status === status)!;
    if (column.loading || column.error || column.items.length >= column.total)
      return;
    const current = generation(column);
    column.loading = true;
    try {
      const page = await issueService.list(
        projectId,
        column.items.length,
        query(column),
      );
      if (!disposed && current === generation(column)) {
        column.items.push(...page.items);
        column.total = page.total;
      }
    } catch (e) {
      if (!disposed && current === generation(column))
        column.error = (e as Error).message;
    } finally {
      if (!disposed && current === generation(column)) column.loading = false;
    }
  }
  async function reloadColumn(column: BoardColumn) {
    versions.set(column.status, generation(column) + 1);
    column.items = [];
    column.total = Infinity;
    column.error = "";
    column.loading = false;
    await loadMore(column.status);
  }
  async function reload() {
    error.value = "";
    await Promise.all(columns.map(reloadColumn));
  }
  async function refresh() {
    await Promise.all(
      columns.map(async (column) => {
        if (column.loading || timers.has(column.status)) return;
        const current = generation(column),
          desired = Math.max(column.items.length, PAGE_SIZE),
          items: Issue[] = [];
        column.loading = true;
        let total = Infinity;
        try {
          while (items.length < desired && items.length < total) {
            const page = await issueService.list(
              projectId,
              items.length,
              query(column),
            );
            if (disposed || current !== generation(column)) return;
            items.push(...page.items);
            total = page.total;
            if (!page.items.length) break;
          }
          if (!disposed && current === generation(column)) {
            column.items = items;
            column.total = total;
            column.error = "";
          }
        } catch (e) {
          if (!disposed && current === generation(column))
            column.error = (e as Error).message;
        } finally {
          if (!disposed && current === generation(column))
            column.loading = false;
        }
      }),
    );
  }
  async function initialize() {
    await Promise.all([
      reload(),
      issueService
        .users(projectId)
        .then((value) => {
          if (!disposed) users.value = value;
        })
        .catch((e) => {
          if (!disposed) error.value = e.message;
        }),
    ]);
  }
  watch(
    () => filters.priority,
    () => void reload(),
  );
  for (const column of columns)
    watch(
      () => column.search,
      () => {
        clearTimeout(timers.get(column.status));
        versions.set(column.status, generation(column) + 1);
        column.loading = false;
        timers.set(
          column.status,
          setTimeout(() => {
            timers.delete(column.status);
            void reloadColumn(column);
          }, UI_TIMING.searchDebounceMs),
        );
      },
    );
  onMounted(() => {
    window.addEventListener(APPLICATION_EVENTS.membersChanged, initialize);
    void initialize();
    poll = setInterval(() => {
      if (!document.hidden)
        void Promise.all([
          refresh(),
          issueService
            .users(projectId)
            .then((value) => {
              if (!disposed) users.value = value;
            })
            .catch(() => {}),
        ]);
    }, UI_TIMING.refreshIntervalMs);
  });
  onBeforeUnmount(() => {
    disposed = true;
    window.removeEventListener(APPLICATION_EVENTS.membersChanged, initialize);
    for (const timer of timers.values()) clearTimeout(timer);
    clearInterval(poll);
  });
  return {
    columns,
    users,
    error,
    filters,
    loadMore,
    reload,
    refresh,
    initialize,
  };
}
