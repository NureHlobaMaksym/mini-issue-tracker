import { ref, reactive, onMounted, onBeforeUnmount, watch } from "vue";
import type { Project } from "../interfaces/project.interface";
import { projectService } from "../services/project.service";
import { UI_TIMING } from "../constants/ui-timing";
export function useProjects() {
  const items = ref<Project[]>([]),
    search = ref(""),
    loading = ref(false),
    error = ref(""),
    opened = ref(false),
    editing = ref<Project | null>(null),
    removing = ref<Project | null>(null),
    saving = ref(false),
    formError = ref("");
  const draft = reactive({ name: "", description: "" });
  let total = Infinity,
    version = 0,
    timer: ReturnType<typeof setTimeout>;
  async function loadMore() {
    if (loading.value || error.value || items.value.length >= total) return;
    const current = version;
    loading.value = true;
    try {
      const page = await projectService.list(items.value.length, search.value);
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
    error.value = "";
    loading.value = false;
    await loadMore();
  }
  function create() {
    editing.value = null;
    draft.name = "";
    draft.description = "";
    formError.value = "";
    opened.value = true;
  }
  function edit(project: Project) {
    editing.value = project;
    draft.name = project.name;
    draft.description = project.description;
    formError.value = "";
    opened.value = true;
  }
  function close() {
    if (saving.value) return;
    opened.value = false;
    removing.value = null;
    formError.value = "";
  }
  function confirmRemove(project: Project) {
    removing.value = project;
    formError.value = "";
  }
  async function save() {
    if (saving.value) return;
    formError.value = projectService.validate(draft);
    if (formError.value) return;
    saving.value = true;
    try {
      if (editing.value) await projectService.update(editing.value.id, draft);
      else await projectService.create(draft);
      opened.value = false;
      await reload();
    } catch (e) {
      formError.value = (e as Error).message;
    } finally {
      saving.value = false;
    }
  }
  async function remove() {
    if (!removing.value || saving.value) return;
    saving.value = true;
    try {
      await projectService.remove(removing.value.id);
      removing.value = null;
      await reload();
    } catch (e) {
      formError.value = (e as Error).message;
    } finally {
      saving.value = false;
    }
  }
  watch(search, () => {
    clearTimeout(timer);
    timer = setTimeout(() => void reload(), UI_TIMING.searchDebounceMs);
  });
  onMounted(reload);
  onBeforeUnmount(() => {
    version++;
    clearTimeout(timer);
  });
  return {
    items,
    search,
    loading,
    error,
    opened,
    editing,
    removing,
    saving,
    formError,
    draft,
    loadMore,
    reload,
    create,
    edit,
    close,
    confirmRemove,
    save,
    remove,
  };
}
