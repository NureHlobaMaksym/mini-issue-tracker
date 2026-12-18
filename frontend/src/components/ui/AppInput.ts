import { defineComponent, useId, useAttrs } from "vue";
import AppIcon from "./AppIcon.vue";
export default defineComponent({
  components: { AppIcon },
  inheritAttrs: false,
  props: {
    modelValue: { type: String, default: "" },
    label: { type: String, default: "" },
    icon: { type: String, default: "" },
    multiline: Boolean,
    searchLimit: { type: Number, default: 0 },
  },
  emits: ["update:modelValue"],
  setup(props, { emit }) {
    const attrs = useAttrs();
    const inputAttrs = () =>
      Object.fromEntries(
        Object.entries(attrs).filter(([key]) => key !== "class"),
      );
    return {
      inputAttrs,
      id: useId(),
      update: (event: Event) => {
        const input = event.target as HTMLInputElement;
        if (props.searchLimit && input.value.length > props.searchLimit) {
          input.value = [...input.value].slice(0, props.searchLimit).join("");
        }
        emit("update:modelValue", input.value);
      },
    };
  },
});
