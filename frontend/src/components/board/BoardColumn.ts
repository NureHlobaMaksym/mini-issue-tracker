import { BOARD_SETTINGS } from "../../constants/board-settings";
import { defineComponent, ref, computed, type PropType } from "vue";
import type { BoardColumn } from "../../interfaces/board-column.interface";
import type { Issue } from "../../interfaces/issue.interface";
import type { User } from "../../interfaces/user.interface";
import BoardCard from "./BoardCard.vue";
import ScrollSentinel from "../ui/ScrollSentinel.vue";
import AppButton from "../ui/AppButton.vue";
import AppInput from "../ui/AppInput.vue";
import { FIELD_LIMITS } from "../../constants/field-limits";
export default defineComponent({
  components: { BoardCard, ScrollSentinel, AppButton, AppInput },
  props: {
    column: { type: Object as PropType<BoardColumn>, required: true },
    users: { type: Array as PropType<User[]>, required: true },
    movingId: { type: Number, default: 0 },
  },
  emits: ["open", "move", "load", "retry"],
  setup(props, { emit }) {
    const hovering = ref(false);
    const drop = (event: DragEvent) => {
      hovering.value = false;
      const id = Number(
        event.dataTransfer?.getData(BOARD_SETTINGS.dragMimeType),
      );
      if (Number.isSafeInteger(id) && id > 0)
        emit("move", { id, status: props.column.status });
    };
    const enter = (event: DragEvent) => {
      if (event.dataTransfer?.types.includes(BOARD_SETTINGS.dragMimeType)) {
        event.preventDefault();
        hovering.value = true;
        if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
      }
    };
    const leave = (event: DragEvent) => {
      if (
        !(event.currentTarget as HTMLElement).contains(
          event.relatedTarget as Node,
        )
      )
        hovering.value = false;
    };
    return {
      limits: FIELD_LIMITS,
      count: computed(() =>
        Number.isFinite(props.column.total) ? props.column.total : null,
      ),
      hovering,
      drop,
      enter,
      leave,
      load: () => emit("load", props.column.status),
      retry: () => emit("retry"),
      open: (issue: Issue) => emit("open", issue),
      move: (value: unknown) => emit("move", value),
    };
  },
});
