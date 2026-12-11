import { ref, watch, type Ref } from "vue";
import type { Issue } from "../interfaces/issue.interface";
import type { Comment } from "../interfaces/comment.interface";
import { commentService } from "../services/comment.service";
export function useComments(issue: Ref<Issue | null>, userId: number) {
  const comments = ref<Comment[]>([]),
    loading = ref(false),
    error = ref(""),
    sending = ref(false),
    text = ref(""),
    author = ref(userId);
  let total = 0,
    version = 0;
  async function loadMore() {
    if (
      !issue.value ||
      loading.value ||
      error.value ||
      comments.value.length >= total
    )
      return;
    const current = version,
      id = issue.value.id;
    loading.value = true;
    try {
      const page = await commentService.list(id, comments.value.length);
      if (current === version) {
        comments.value.push(...page.items);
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
    comments.value = [];
    total = Infinity;
    loading.value = false;
    error.value = "";
    await loadMore();
  }
  async function send() {
    if (!issue.value || sending.value) return;
    error.value = commentService.validate(text.value);
    if (error.value) return;
    const current = version,
      id = issue.value.id,
      body = text.value;
    sending.value = true;
    try {
      const created = await commentService.create(id, author.value, body);
      if (current === version) {
        text.value = "";
        if (comments.value.length >= total) {
          comments.value.push(created);
          total++;
        } else await reload();
      }
    } catch (e) {
      if (current === version) error.value = (e as Error).message;
    } finally {
      sending.value = false;
    }
  }
  watch(
    () => issue.value?.id,
    () => {
      text.value = "";
      error.value = "";
      void reload();
    },
  );
  return {
    comments,
    loading,
    error,
    sending,
    text,
    author,
    loadMore,
    reload,
    send,
  };
}
