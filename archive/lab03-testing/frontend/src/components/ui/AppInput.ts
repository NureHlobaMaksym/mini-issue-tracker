import { defineComponent, useId } from "vue";
import AppIcon from "./AppIcon.vue";
export default defineComponent({
  components: { AppIcon },
  inheritAttrs: false,
  props: {
    modelValue: { type: String, default: "" },
    label: { type: String, default: "" },
    icon: { type: String, default: "" },
    multiline: Boolean,
  },
  emits: ["update:modelValue"],
  setup(_props, { emit }) {
    return {
      id: useId(),
      update: (event: Event) =>
        emit("update:modelValue", (event.target as HTMLInputElement).value),
    };
  },
});
