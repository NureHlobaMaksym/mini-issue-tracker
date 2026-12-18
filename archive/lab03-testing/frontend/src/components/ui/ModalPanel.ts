import { defineComponent, ref, watch, nextTick, onBeforeUnmount } from "vue";
import AppButton from "./AppButton.vue";
export default defineComponent({
  components: { AppButton },
  props: { open: Boolean, title: { type: String, default: "" } },
  emits: ["close"],
  setup(props) {
    const panel = ref<HTMLElement>();
    let previous: HTMLElement | null = null;
    const trap = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      const elements = panel.value?.querySelectorAll<HTMLElement>(
        'button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), a[href], [tabindex="0"]',
      );
      if (!elements?.length) return;
      const first = elements[0],
        last = elements[elements.length - 1];
      if (
        event.shiftKey &&
        (document.activeElement === first ||
          document.activeElement === panel.value)
      ) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    watch(
      () => props.open,
      async (open) => {
        if (open) {
          previous = document.activeElement as HTMLElement;
          document.body.style.overflow = "hidden";
          await nextTick();
          panel.value?.focus();
          panel.value?.addEventListener("keydown", trap);
        } else {
          document.body.style.overflow = "";
          previous?.focus();
        }
      },
    );
    onBeforeUnmount(() => {
      document.body.style.overflow = "";
      panel.value?.removeEventListener("keydown", trap);
    });
    return { panel };
  },
});
