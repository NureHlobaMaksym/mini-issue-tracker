import { defineComponent, computed, type PropType } from "vue";
import type { Issue } from "../../interfaces/issue.interface";
import type { User } from "../../interfaces/user.interface";
import StatusBadge from "../ui/StatusBadge.vue";
import PriorityBadge from "../ui/PriorityBadge.vue";
import UserAvatar from "../ui/UserAvatar.vue";
import AppButton from "../ui/AppButton.vue";
import AppIcon from "../ui/AppIcon.vue";
import { formatService } from "../../services/format.service";
export default defineComponent({
  components: { StatusBadge, PriorityBadge, UserAvatar, AppButton, AppIcon },
  props: {
    issue: { type: Object as PropType<Issue>, required: true },
    users: { type: Array as PropType<User[]>, required: true },
  },
  emits: ["open"],
  setup(props, { emit }) {
    return {
      assignee: computed(
        () => props.users.find((u) => u.id === props.issue.assignee_id)?.name,
      ),
      date: computed(() => formatService.date(props.issue.created_at)),
      open: () => emit("open", props.issue),
    };
  },
});
