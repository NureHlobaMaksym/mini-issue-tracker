import { UI_TIMING } from "../constants/ui-timing";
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
  const loadMore = () => readPage(false);
  async function readPage(refresh: boolean) {
    if (
      !issue.value ||
      loading.value ||
      (!refresh && (error.value || comments.value.length >= total))
    )
      return;
    const current = version,
      id = issue.value.id;
    loading.value = true;
    try {
      // Comments are append-only. Read from the last confirmed offset, including
      // any replies posted by other members before our own POST completed.
      const wasAtEnd = comments.value.length === total;
      let target = 0;
      do {
        const page = await commentService.list(id, comments.value.length);
        if (current !== version) return;
        total = page.total;
        if (!page.items.length) break;
        comments.value.push(...page.items);
        if (refresh && wasAtEnd && !target) target = total;
      } while (comments.value.length < target);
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
      await commentService.create(id, author.value, body);
      if (current === version) {
        text.value = "";
        // Invalidate a read that may have started before this write.
        version++;
        loading.value = false;
        await readPage(true);
      }
    } catch (e) {
      if (current === version) error.value = (e as Error).message;
    } finally {
      sending.value = false;
    }
  }
  watch(
    () => issue.value?.id,
    (id, _old, onCleanup) => {
      text.value = "";
      void reload();
      if (!id) return;
      const timer = setInterval(() => {
        if (
          !document.hidden &&
          !sending.value &&
          comments.value.length === total
        )
          void readPage(true);
      }, UI_TIMING.refreshIntervalMs);
      onCleanup(() => {
        clearInterval(timer);
        version++;
      });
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
