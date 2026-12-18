import { defineComponent, computed } from "vue";
import AppIcon from "./AppIcon.vue";
import { PRIORITY_OPTIONS } from "../../constants/priority-options";
export default defineComponent({
  components: { AppIcon },
  props: { priority: { type: String, required: true } },
  setup(props) {
    return {
      label: computed(
        () =>
          PRIORITY_OPTIONS.find((s) => s.value === props.priority)?.label ??
          props.priority,
      ),
      icon: computed(() =>
        props.priority === "high"
          ? "ArrowUp"
          : props.priority === "low"
            ? "ArrowDown"
            : "Minus",
      ),
    };
  },
});
