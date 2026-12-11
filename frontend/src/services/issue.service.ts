import { ISSUE_PRIORITY } from "../constants/priority-options";
import { FIELD_LIMITS } from "../constants/field-limits";
import { httpService } from "./http.service";
import type { Issue } from "../interfaces/issue.interface";
import type { IssueDraft } from "../interfaces/issue-draft.interface";
import type { Page } from "../interfaces/page.interface";
import type { User } from "../interfaces/user.interface";
import { PAGE_SIZE } from "../constants/page-size";
import { ISSUE_STATUS, STATUS_OPTIONS } from "../constants/status-options";
export const issueService = {
  list(
    projectId: number,
    offset: number,
    filters: {
      status: string;
      priority: string;
      search: string;
    },
  ) {
    const query = new URLSearchParams({
      limit: String(PAGE_SIZE),
      offset: String(offset),
    });
    for (const [key, value] of Object.entries(filters))
      if (value) query.set(key, value);
    return httpService.request<Page<Issue>>(
      `/projects/${projectId}/issues/page?${query}`,
    );
  },
  get: (id: number) => httpService.request<Issue>(`/issues/${id}`),
  users: (projectId: number) =>
    httpService.request<User[]>(`/projects/${projectId}/users`),
  create: (projectId: number, draft: IssueDraft) =>
    httpService.request<Issue>(`/projects/${projectId}/issues`, {
      method: "POST",
      body: JSON.stringify({
        title: draft.title,
        description: draft.description,
        priority: draft.priority,
        assignee_id: draft.assignee_id,
      }),
    }),
  update: (id: number, draft: IssueDraft) =>
    httpService.request<Issue>(`/issues/${id}`, {
      method: "PATCH",
      body: JSON.stringify(draft),
    }),
  status: (id: number, status: Issue["status"]) =>
    httpService.request<Issue>(`/issues/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
  availableStatuses: (issue: Issue) =>
    issue.status === ISSUE_STATUS.CLOSED
      ? STATUS_OPTIONS.filter((option) => option.value === ISSUE_STATUS.CLOSED)
      : STATUS_OPTIONS,
  patch: (id: number, changes: Partial<IssueDraft>) =>
    httpService.request<Issue>(`/issues/${id}`, {
      method: "PATCH",
      body: JSON.stringify(changes),
    }),
  remove: (id: number) =>
    httpService.request(`/issues/${id}`, { method: "DELETE" }),
  draft: (issue?: Issue): IssueDraft => ({
    title: issue?.title ?? "",
    description: issue?.description ?? "",
    priority: issue?.priority ?? ISSUE_PRIORITY.MEDIUM,
    assignee_id: issue?.assignee_id ?? null,
  }),
  validate: (draft: IssueDraft) => {
    if (
      [...draft.title.trim()].length < FIELD_LIMITS.issueTitle.min ||
      [...draft.title.trim()].length > FIELD_LIMITS.issueTitle.max
    )
      return `Назва має містити від ${FIELD_LIMITS.issueTitle.min} до ${FIELD_LIMITS.issueTitle.max} символів.`;
    if ([...draft.description].length > FIELD_LIMITS.description)
      return `Опис має містити не більше ${FIELD_LIMITS.description} символів.`;
    return "";
  },
};
