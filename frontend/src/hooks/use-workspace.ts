import { ref, reactive, computed, onMounted, onBeforeUnmount } from "vue";
import { useIssueList } from "./use-issue-list";
import { useComments } from "./use-comments";
import { issueService } from "../services/issue.service";
import { formatService } from "../services/format.service";
import type { Issue } from "../interfaces/issue.interface";
export function useWorkspace() {
  const list = useIssueList(),
    selected = ref<Issue | null>(null),
    creating = ref(false),
    editing = ref(false),
    saving = ref(false),
    opening = ref(false),
    detailError = ref(""),
    notice = ref("");
  const draft = reactive(issueService.draft()),
    comments = useComments(selected);
  let selectionVersion = 0,
    noticeTimer: ReturnType<typeof setTimeout>;
  const panelOpen = computed(
    () =>
      creating.value ||
      selected.value !== null ||
      opening.value ||
      !!detailError.value,
  );
  const statuses = computed(() =>
    selected.value ? issueService.availableStatuses(selected.value) : [],
  );
  const userOptions = computed(() => [
    { value: "", label: "Не призначено" },
    ...list.users.value.map((u) => ({ value: String(u.id), label: u.name })),
  ]);
  const authorOptions = computed(() =>
    list.users.value.map((u) => ({ value: String(u.id), label: u.name })),
  );
  const assigneeName = computed(
    () =>
      list.users.value.find((user) => user.id === selected.value?.assignee_id)
        ?.name ?? "",
  );
  const cancelForm = () => (creating.value ? close() : cancelEdit());
  const selectedAssignee = computed({
    get: () => (draft.assignee_id === null ? "" : String(draft.assignee_id)),
    set: (value: string) => (draft.assignee_id = value ? Number(value) : null),
  });
  const commentAuthor = computed({
    get: () => String(comments.author.value),
    set: (value: string) => (comments.author.value = Number(value)),
  });
  function close() {
    if (saving.value) return;
    selectionVersion++;
    selected.value = null;
    creating.value = false;
    editing.value = false;
    opening.value = false;
    detailError.value = "";
  }
  function create() {
    close();
    Object.assign(draft, issueService.draft());
    creating.value = true;
  }
  async function open(issue: Issue) {
    if (saving.value) return;
    close();
    const current = ++selectionVersion;
    opening.value = true;
    try {
      const fresh = await issueService.get(issue.id);
      if (current === selectionVersion) {
        selected.value = fresh;
        Object.assign(draft, issueService.draft(fresh));
      }
    } catch (e) {
      if (current === selectionVersion)
        detailError.value = (e as Error).message;
    } finally {
      if (current === selectionVersion) opening.value = false;
    }
  }
  function edit() {
    if (!selected.value) return;
    Object.assign(draft, issueService.draft(selected.value));
    editing.value = true;
    detailError.value = "";
  }
  function cancelEdit() {
    editing.value = false;
    detailError.value = "";
  }
  function notify(message: string) {
    notice.value = message;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => (notice.value = ""), 3500);
  }
  async function save() {
    if (saving.value) return;
    detailError.value = issueService.validate(draft);
    if (detailError.value) return;
    saving.value = true;
    try {
      const issue = creating.value
        ? await issueService.create(draft)
        : await issueService.update(selected.value!.id, draft);
      selected.value = issue;
      creating.value = false;
      editing.value = false;
      notify("Заявку збережено");
      await list.refresh();
    } catch (e) {
      detailError.value = (e as Error).message;
    } finally {
      saving.value = false;
    }
  }
  async function changeStatus(value: string) {
    if (!selected.value || saving.value) return;
    saving.value = true;
    detailError.value = "";
    try {
      selected.value = await issueService.status(
        selected.value.id,
        value as Issue["status"],
      );
      notify("Статус оновлено");
      await list.refresh();
    } catch (e) {
      detailError.value = (e as Error).message;
    } finally {
      saving.value = false;
    }
  }
  const keydown = (event: KeyboardEvent) => {
    if (event.key === "Escape") close();
  };
  watchPanel();
  function watchPanel() {
    /* The modal component owns focus; this listener also dismisses failed detail loads. */ onMounted(
      () => window.addEventListener("keydown", keydown),
    );
    onBeforeUnmount(() => {
      window.removeEventListener("keydown", keydown);
      clearTimeout(noticeTimer);
    });
  }
  return {
    ...list,
    text: comments.text,
    sending: comments.sending,
    send: comments.send,
    commentLoadMore: comments.loadMore,
    commentReload: comments.reload,
    commentError: comments.error,
    commentLoading: comments.loading,
    comments: comments.comments,
    assigneeName,
    cancelForm,
    selected,
    creating,
    editing,
    saving,
    opening,
    detailError,
    notice,
    draft,
    panelOpen,
    statuses,
    userOptions,
    authorOptions,
    selectedAssignee,
    commentAuthor,
    close,
    create,
    open,
    edit,
    cancelEdit,
    save,
    changeStatus,
    format: formatService,
  };
}
