import { defineComponent, ref, watch, nextTick, onBeforeUnmount } from "vue";
import AppButton from "./AppButton.vue";
export default defineComponent({
  components: { AppButton },
  props: {
    open: Boolean,
    title: { type: String, default: "" },
    size: { type: String, default: "default" },
  },
  emits: ["close"],
  setup(props, { emit }) {
    const panel = ref<HTMLElement>();
    let previous: HTMLElement | null = null;
    const trap = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        emit("close");
        return;
      }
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
          if (!props.open) return;
          panel.value?.focus();
          panel.value?.addEventListener("keydown", trap);
        } else {
          panel.value?.removeEventListener("keydown", trap);
          await nextTick();
          const active = document.querySelector<HTMLElement>(
            ".modal-layer:not(.modal-leave-active) .modal-dialog",
          );
          document.body.style.overflow = active ? "hidden" : "";
          if (active) active.focus();
          else if (previous?.isConnected) previous.focus();
        }
      },
      { immediate: true },
    );
    onBeforeUnmount(() => {
      document.body.style.overflow = "";
      panel.value?.removeEventListener("keydown", trap);
    });
    return { panel };
  },
});
