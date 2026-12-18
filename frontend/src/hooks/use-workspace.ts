import { ISSUE_STATUS } from "../constants/status-options";
import type { SelectOption } from "../interfaces/select-option.interface";
import { ISSUE_PRIORITY } from "../constants/priority-options";
import {
  ref,
  reactive,
  computed,
  onMounted,
  onBeforeUnmount,
  watch,
} from "vue";
import type { Project } from "../interfaces/project.interface";
import { PRIORITY_OPTIONS } from "../constants/priority-options";
import { FIELD_LIMITS } from "../constants/field-limits";
import { UI_TIMING } from "../constants/ui-timing";
import type { BoardMove } from "../interfaces/board-move.interface";
import { useIssueList } from "./use-issue-list";
import { useComments } from "./use-comments";
import { issueService } from "../services/issue.service";
import { formatService } from "../services/format.service";
import type { Issue } from "../interfaces/issue.interface";
export function useWorkspace(userId: number, project: Project) {
  const list = useIssueList(project.id),
    selected = ref<Issue | null>(null),
    creating = ref(false),
    editStart = ref<Pick<Issue, "title" | "description"> | null>(null),
    editing = computed(() => editStart.value !== null),
    saving = ref(false),
    opening = ref(false),
    detailError = ref(""),
    notice = ref(""),
    confirmingDelete = ref(false);
  const draft = reactive(issueService.draft()),
    comments = useComments(selected, userId);
  const movingId = ref(0),
    closingIssue = ref<Issue | null>(null),
    closingError = ref("");
  let selectionVersion = 0,
    noticeTimer: ReturnType<typeof setTimeout>;
  const panelOpen = computed(
    () =>
      creating.value ||
      selected.value !== null ||
      opening.value ||
      !!detailError.value,
  );
  const userOptions = computed<SelectOption[]>(() => [
    { value: "", label: "Не призначено" },
    ...list.users.value.map((u) => ({
      value: String(u.id),
      label: u.name,
      avatarName: u.name,
    })),
  ]);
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
  function close() {
    if (saving.value) return;
    selectionVersion++;
    selected.value = null;
    creating.value = false;
    editStart.value = null;
    confirmingDelete.value = false;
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
    editStart.value = { title: draft.title, description: draft.description };
    detailError.value = "";
  }
  function cancelEdit() {
    if (saving.value) return;
    if (editStart.value) Object.assign(draft, editStart.value);
    editStart.value = null;
    detailError.value = "";
  }
  function notify(message: string) {
    notice.value = message;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(
      () => (notice.value = ""),
      UI_TIMING.noticeDurationMs,
    );
  }
  async function save() {
    if (saving.value) return;
    detailError.value = issueService.validate(draft);
    if (detailError.value) return;
    const changes: Partial<Pick<Issue, "title" | "description">> = {};
    if (!creating.value) {
      const original = editStart.value;
      if (!original || !selected.value) return;
      const title = draft.title.trim();
      if (title !== original.title) changes.title = title;
      if (draft.description !== original.description)
        changes.description = draft.description;
      if (Object.keys(changes).length === 0) return cancelEdit();
    }
    saving.value = true;
    try {
      const wasCreating = creating.value;
      const issue = creating.value
        ? await issueService.create(project.id, draft)
        : await issueService.patch(selected.value!.id, changes);
      selected.value = wasCreating ? null : issue;
      creating.value = false;
      if (!wasCreating) Object.assign(draft, issueService.draft(issue));
      editStart.value = null;
      notify("Заявку збережено");
      await list.refresh();
    } catch (e) {
      detailError.value = (e as Error).message;
    } finally {
      saving.value = false;
    }
  }
  async function moveIssue(move: BoardMove) {
    if (movingId.value || closingIssue.value) return;
    const issue = list.columns
      .flatMap((column) => column.items)
      .find((issue) => issue.id === move.id);
    if (!issue || issue.status === move.status) return;
    if (
      !issueService
        .availableStatuses(issue)
        .some((option) => option.value === move.status)
    ) {
      list.error.value = "Цей перехід статусу заборонений.";
      return;
    }
    if (move.status === ISSUE_STATUS.CLOSED) {
      closingIssue.value = issue;
      closingError.value = "";
      return;
    }
    await persistMove(move);
  }
  function cancelClose() {
    if (movingId.value) return;
    closingIssue.value = null;
    closingError.value = "";
  }
  async function confirmClose() {
    if (!closingIssue.value || movingId.value) return;
    if (
      await persistMove({
        id: closingIssue.value.id,
        status: ISSUE_STATUS.CLOSED,
      })
    ) {
      closingIssue.value = null;
      closingError.value = "";
    }
  }
  async function persistMove(move: BoardMove) {
    movingId.value = move.id;
    list.error.value = "";
    try {
      const updated = await issueService.status(move.id, move.status);
      if (selected.value?.id === updated.id) selected.value = updated;
      await list.refresh();
      return true;
    } catch (e) {
      list.error.value = (e as Error).message;
      if (closingIssue.value) closingError.value = list.error.value;
      await list.refresh();
      return false;
    } finally {
      movingId.value = 0;
    }
  }
  async function patch(changes: Parameters<typeof issueService.patch>[1]) {
    if (!selected.value || saving.value) return;
    saving.value = true;
    detailError.value = "";
    try {
      selected.value = await issueService.patch(selected.value.id, changes);
      await list.refresh();
    } catch (e) {
      detailError.value = (e as Error).message;
    } finally {
      saving.value = false;
    }
  }
  const detailAssignee = computed({
    get: () =>
      selected.value?.assignee_id ? String(selected.value.assignee_id) : "",
    set: (value: string) =>
      void patch({ assignee_id: value ? Number(value) : null }),
  });
  const detailPriority = computed({
    get: () => selected.value?.priority ?? ISSUE_PRIORITY.MEDIUM,
    set: (value: string) =>
      void patch({ priority: value as Issue["priority"] }),
  });
  function confirmRemove() {
    confirmingDelete.value = true;
    detailError.value = "";
  }
  function cancelRemove() {
    if (!saving.value) {
      confirmingDelete.value = false;
      detailError.value = "";
    }
  }
  async function remove() {
    if (!selected.value || saving.value) return;
    saving.value = true;
    try {
      await issueService.remove(selected.value.id);
      saving.value = false;
      close();
      await list.refresh();
    } catch (e) {
      detailError.value = (e as Error).message;
    } finally {
      saving.value = false;
    }
  }
  function commentKeydown(event: KeyboardEvent) {
    if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      void comments.send();
    }
  }
  watch(list.users, (users) => {
    if (
      selected.value?.assignee_id &&
      !users.some((user) => user.id === selected.value?.assignee_id)
    )
      selected.value = { ...selected.value, assignee_id: null };
  });
  const keydown = (event: KeyboardEvent) => {
    if (
      event.key === "Escape" &&
      !(event.target as HTMLElement)?.closest(".custom-select")
    )
      close();
  };
  watchPanel();
  function watchPanel() {
    onMounted(() => window.addEventListener("keydown", keydown));
    onBeforeUnmount(() => {
      window.removeEventListener("keydown", keydown);
      clearTimeout(noticeTimer);
    });
  }
  return {
    ...list,
    limits: FIELD_LIMITS,
    priorityOptions: PRIORITY_OPTIONS,
    detailAssignee,
    detailPriority,
    confirmingDelete,
    confirmRemove,
    cancelRemove,
    remove,
    commentKeydown,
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
    userOptions,
    selectedAssignee,
    close,
    create,
    open,
    edit,
    cancelEdit,
    save,
    moveIssue,
    movingId,
    closingIssue,
    closingError,
    cancelClose,
    confirmClose,
    project,
    format: formatService,
  };
}
