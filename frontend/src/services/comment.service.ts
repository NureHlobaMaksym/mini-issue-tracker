import { FIELD_LIMITS } from "../constants/field-limits";
import { httpService } from "./http.service";
import type { Comment } from "../interfaces/comment.interface";
import type { Page } from "../interfaces/page.interface";
import { PAGE_SIZE } from "../constants/page-size";
export const commentService = {
  list: (id: number, offset: number) =>
    httpService.request<Page<Comment>>(
      `/issues/${id}/comments/page?limit=${PAGE_SIZE}&offset=${offset}`,
    ),
  create: (id: number, author_id: number, text: string) =>
    httpService.request<Comment>(`/issues/${id}/comments`, {
      method: "POST",
      body: JSON.stringify({ author_id, text }),
    }),
  validate: (text: string) =>
    !text.trim()
      ? "Напишіть текст коментаря."
      : [...text].length > FIELD_LIMITS.comment
        ? `Коментар має містити не більше ${FIELD_LIMITS.comment} символів.`
        : "",
};
