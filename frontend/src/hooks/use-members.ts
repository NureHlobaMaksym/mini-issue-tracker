import { APPLICATION_EVENTS } from "../constants/application-events";
import { ref, watch, onBeforeUnmount, type Ref } from "vue";
import type { Project } from "../interfaces/project.interface";
import type { User } from "../interfaces/user.interface";
import { projectService } from "../services/project.service";
import { UI_TIMING } from "../constants/ui-timing";
export function useMembers(project: Ref<Project | null>) {
  const opened = ref(false),
    items = ref<User[]>([]),
    search = ref(""),
    loading = ref(false),
    error = ref(""),
    removing = ref(0),
    pendingRemoval = ref<User | null>(null),
    removalError = ref("");
  let total = Infinity,
    version = 0,
    timer: ReturnType<typeof setTimeout>;
  async function loadMore() {
    if (
      !project.value ||
      loading.value ||
      items.value.length >= total ||
      error.value
    )
      return;
    const current = version;
    loading.value = true;
    try {
      const page = await projectService.members(
        project.value.id,
        items.value.length,
        search.value,
      );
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
  function open() {
    search.value = "";
    pendingRemoval.value = null;
    removalError.value = "";
    opened.value = true;
    void reload();
  }
  function close() {
    if (removing.value) return;
    opened.value = false;
    pendingRemoval.value = null;
    removalError.value = "";
    version++;
  }
  function confirmRemoval(user: User) {
    if (removing.value || user.id === project.value?.owner_id) return;
    pendingRemoval.value = user;
    removalError.value = "";
  }
  function cancelRemoval() {
    if (removing.value) return;
    pendingRemoval.value = null;
    removalError.value = "";
  }
  async function kick() {
    if (!project.value || removing.value || !pendingRemoval.value) return;
    const id = pendingRemoval.value.id;
    removing.value = id;
    try {
      await projectService.kick(project.value.id, id);
      pendingRemoval.value = null;
      removalError.value = "";
      window.dispatchEvent(new Event(APPLICATION_EVENTS.membersChanged));
      await reload();
    } catch (e) {
      removalError.value = (e as Error).message;
    } finally {
      removing.value = 0;
    }
  }
  watch(search, () => {
    clearTimeout(timer);
    timer = setTimeout(() => void reload(), UI_TIMING.searchDebounceMs);
  });
  watch(() => project.value?.id, close);
  onBeforeUnmount(() => {
    version++;
    clearTimeout(timer);
  });
  return {
    opened,
    items,
    search,
    loading,
    error,
    removing,
    pendingRemoval,
    removalError,
    confirmRemoval,
    cancelRemoval,
    open,
    close,
    loadMore,
    reload,
    kick,
  };
}
