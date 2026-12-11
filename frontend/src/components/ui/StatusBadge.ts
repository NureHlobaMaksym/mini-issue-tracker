import { ISSUE_STATUS } from "../../constants/status-options";
import { defineComponent, computed } from "vue";
import AppIcon from "./AppIcon.vue";
import { STATUS_OPTIONS } from "../../constants/status-options";
export default defineComponent({
  components: { AppIcon },
  props: { status: { type: String, required: true } },
  setup(props) {
    return {
      label: computed(
        () =>
          STATUS_OPTIONS.find((s) => s.value === props.status)?.label ??
          props.status,
      ),
      icon: computed(() =>
        props.status === ISSUE_STATUS.CLOSED
          ? "CheckCheck"
          : props.status === ISSUE_STATUS.IN_PROGRESS
            ? "Clock3"
            : "Circle",
      ),
    };
  },
});
