import type { User } from "../interfaces/user.interface";
import { httpService } from "./http.service";
import type { Project } from "../interfaces/project.interface";
import type { ProjectDraft } from "../interfaces/project-draft.interface";
import type { Page } from "../interfaces/page.interface";
import { PAGE_SIZE } from "../constants/page-size";
import { FIELD_LIMITS } from "../constants/field-limits";
export const projectService = {
  list: (offset: number, search: string) =>
    httpService.request<Page<Project>>(
      `/projects?${new URLSearchParams({ offset: String(offset), limit: String(PAGE_SIZE), ...(search ? { search } : {}) })}`,
    ),
  members: (id: number, offset: number, search: string) =>
    httpService.request<Page<User>>(
      `/projects/${id}/members?${new URLSearchParams({ limit: String(PAGE_SIZE), offset: String(offset), search })}`,
    ),
  kick: (id: number, userId: number) =>
    httpService.request(`/projects/${id}/members/${userId}`, {
      method: "DELETE",
    }),
  get: (id: number) => httpService.request<Project>(`/projects/${id}`),
  create: (draft: ProjectDraft) =>
    httpService.request<Project>("/projects", {
      method: "POST",
      body: JSON.stringify(draft),
    }),
  update: (id: number, draft: ProjectDraft) =>
    httpService.request<Project>(`/projects/${id}`, {
      method: "PATCH",
      body: JSON.stringify(draft),
    }),
  remove: (id: number) =>
    httpService.request(`/projects/${id}`, { method: "DELETE" }),
  validate: (draft: ProjectDraft) =>
    !draft.name.trim()
      ? "Вкажіть назву проєкту."
      : [...draft.name.trim()].length > FIELD_LIMITS.projectName.max
        ? "Назва проєкту задовга."
        : [...draft.description].length > FIELD_LIMITS.projectDescription
          ? "Опис проєкту задовгий."
          : "",
};
