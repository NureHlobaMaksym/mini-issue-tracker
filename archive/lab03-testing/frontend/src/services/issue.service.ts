import { httpService } from "./http.service";
import type { Issue } from "../interfaces/issue.interface";
import type { IssueDraft } from "../interfaces/issue-draft.interface";
import type { Page } from "../interfaces/page.interface";
import type { User } from "../interfaces/user.interface";
import { PAGE_SIZE } from "../constants/page-size";
import { STATUS_OPTIONS } from "../constants/status-options";
export const issueService = {
  list(
    offset: number,
    filters: { status: string; priority: string; search: string },
  ) {
    const query = new URLSearchParams({
      limit: String(PAGE_SIZE),
      offset: String(offset),
    });
    for (const [key, value] of Object.entries(filters))
      if (value) query.set(key, value);
    return httpService.request<Page<Issue>>(`/issues/page?${query}`);
  },
  get: (id: number) => httpService.request<Issue>(`/issues/${id}`),
  users: () => httpService.request<User[]>("/users"),
  statistics: () =>
    httpService.request<{
      total: number;
      open: number;
      in_progress: number;
      closed: number;
    }>("/issues/statistics"),
  create: (draft: IssueDraft) =>
    httpService.request<Issue>("/issues", {
      method: "POST",
      body: JSON.stringify({
        title: draft.title,
        description: draft.description,
        priority: draft.priority,
      }),
    }),
  changes(original: IssueDraft, draft: IssueDraft): Partial<IssueDraft> {
    const changes: Partial<IssueDraft> = {};
    const title = draft.title.trim();
    if (title !== original.title) changes.title = title;
    if (draft.description !== original.description)
      changes.description = draft.description;
    if (draft.priority !== original.priority) changes.priority = draft.priority;
    if (draft.assignee_id !== original.assignee_id)
      changes.assignee_id = draft.assignee_id;
    return changes;
  },
  update: (id: number, changes: Partial<IssueDraft>) =>
    httpService.request<Issue>(`/issues/${id}`, {
      method: "PATCH",
      body: JSON.stringify(changes),
    }),
  status: (id: number, status: Issue["status"]) =>
    httpService.request<Issue>(`/issues/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
  availableStatuses: (issue: Issue) =>
    STATUS_OPTIONS.filter(
      (s) =>
        s.value === issue.status ||
        issue.status === "OPEN" ||
        (issue.status === "IN_PROGRESS" && s.value === "CLOSED"),
    ),
  draft: (issue?: Issue): IssueDraft => ({
    title: issue?.title ?? "",
    description: issue?.description ?? "",
    priority: issue?.priority ?? "medium",
    assignee_id: issue?.assignee_id ?? null,
  }),
  validate: (draft: IssueDraft) => {
    if (
      [...draft.title.trim()].length < 3 ||
      [...draft.title.trim()].length > 120
    )
      return "Назва має містити від 3 до 120 символів.";
    if ([...draft.description].length > 2000)
      return "Опис має містити не більше 2000 символів.";
    return "";
  },
};
