import { ISSUE_STATUS } from "../../constants/status-options";
import { BOARD_SETTINGS } from "../../constants/board-settings";
import { defineComponent, computed, type PropType } from "vue";
import type { Issue } from "../../interfaces/issue.interface";
import type { User } from "../../interfaces/user.interface";
import AppButton from "../ui/AppButton.vue";
import AppIcon from "../ui/AppIcon.vue";
import PriorityBadge from "../ui/PriorityBadge.vue";
import UserAvatar from "../ui/UserAvatar.vue";
import { issueService } from "../../services/issue.service";
export default defineComponent({
  components: { AppButton, AppIcon, PriorityBadge, UserAvatar },
  props: {
    issue: { type: Object as PropType<Issue>, required: true },
    users: { type: Array as PropType<User[]>, required: true },
    busy: Boolean,
  },
  emits: ["open", "move"],
  setup(props, { emit }) {
    const name = computed(
      () =>
        props.users.find((user) => user.id === props.issue.assignee_id)?.name ??
        "",
    );
    const draggable = computed(
      () => props.issue.status !== ISSUE_STATUS.CLOSED && !props.busy,
    );
    const dragStart = (event: DragEvent) => {
      if (!draggable.value) {
        event.preventDefault();
        return;
      }
      event.dataTransfer?.setData(
        BOARD_SETTINGS.dragMimeType,
        String(props.issue.id),
      );
      if (event.dataTransfer) event.dataTransfer.effectAllowed = "move";
    };
    const open = () => {
      if (!props.busy) emit("open", props.issue);
    };
    const keyboard = (event: KeyboardEvent) => {
      if (
        (event.key === "Enter" || event.key === " ") &&
        event.target === event.currentTarget
      ) {
        event.preventDefault();
        if (!props.busy) open();
        return;
      }
      if (
        !event.altKey ||
        !(BOARD_SETTINGS.moveKeys as readonly string[]).includes(event.key) ||
        props.busy
      )
        return;
      event.preventDefault();
      const statuses = [
        ISSUE_STATUS.OPEN,
        ISSUE_STATUS.IN_PROGRESS,
        ISSUE_STATUS.CLOSED,
      ];
      const index =
        statuses.indexOf(props.issue.status) +
        (event.key === BOARD_SETTINGS.moveForwardKey ? 1 : -1);
      const status = statuses[index];
      if (
        status &&
        issueService
          .availableStatuses(props.issue)
          .some((option) => option.value === status)
      )
        emit("move", { id: props.issue.id, status });
    };
    return { name, draggable, dragStart, open, keyboard };
  },
});
