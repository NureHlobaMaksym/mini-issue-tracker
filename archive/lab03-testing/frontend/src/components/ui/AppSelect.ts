import { defineComponent, useId, type PropType } from "vue";
import AppIcon from "./AppIcon.vue";
export default defineComponent({
  components: { AppIcon },
  inheritAttrs: false,
  props: {
    modelValue: { type: String, default: "" },
    label: { type: String, default: "" },
    options: {
      type: Array as PropType<{ value: string; label: string }[]>,
      required: true,
    },
  },
  emits: ["update:modelValue"],
  setup(_props, { emit }) {
    return {
      id: useId(),
      update: (event: Event) =>
        emit("update:modelValue", (event.target as HTMLSelectElement).value),
    };
  },
});
