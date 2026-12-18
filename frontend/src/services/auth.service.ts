import { FIELD_LIMITS } from "../constants/field-limits";
import { httpService } from "./http.service";
import type { Session } from "../interfaces/session.interface";
export const authService = {
  me: () => httpService.request<Session>("/auth/me"),
  login: (email: string, password: string) =>
    httpService.request<Session>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  register: (
    name: string,
    email: string,
    password: string,
    invite_token?: string,
  ) =>
    httpService.request<Session>("/auth/register", {
      method: "POST",
      body: JSON.stringify({
        name,
        email,
        password,
        ...(invite_token ? { invite_token } : {}),
      }),
    }),
  logout: () =>
    httpService.request("/auth/logout", { method: "POST", body: "{}" }),
  preview: (token: string) =>
    httpService.request<{
      project_name: string;
      expires_at: string;
    }>(`/invitations/${token}`),
  accept: (token: string) =>
    httpService.request<
      Session & {
        project_id: number;
      }
    >("/invitations/accept", {
      method: "POST",
      body: JSON.stringify({ token }),
    }),
  updateProfile: (name: string) =>
    httpService.request<Session>("/auth/profile", {
      method: "PATCH",
      body: JSON.stringify({ name }),
    }),
  invite: (projectId: number) =>
    httpService.request<{
      token: string;
      expires_at: string;
      fingerprint: string;
    }>(`/projects/${projectId}/invitations`, {
      method: "POST",
      body: "{}",
    }),
  invitationStatus: (id: number) =>
    httpService.request<{
      active: boolean;
      token?: string;
      expires_at?: string | null;
      fingerprint: string | null;
      reason: string | null;
    }>(`/projects/${id}/invitations/active`),
  validate: (
    form: {
      name: string;
      email: string;
      password: string;
    },
    register: boolean,
  ) => {
    if (register && form.name.trim().length < FIELD_LIMITS.name.min)
      return "Вкажіть ім’я.";
    if (register && [...form.name.trim()].length > FIELD_LIMITS.name.max)
      return `Ім’я має містити не більше ${FIELD_LIMITS.name.max} символів.`;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      return "Вкажіть коректну електронну адресу.";
    const length = [...form.password].length;
    if (length > FIELD_LIMITS.password.max)
      return `Пароль має містити не більше ${FIELD_LIMITS.password.max} символів.`;
    if (length < (register ? FIELD_LIMITS.password.min : 1))
      return register
        ? `Пароль має містити щонайменше ${FIELD_LIMITS.password.min} символів.`
        : "Введіть пароль.";
    return "";
  },
};
