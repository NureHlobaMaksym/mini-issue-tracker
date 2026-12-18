import { defineComponent, type PropType } from "vue";
import AppIcon from "./AppIcon.vue";
export default defineComponent({
  components: { AppIcon },
  props: {
    variant: { type: String, default: "primary" },
    icon: { type: String, default: "" },
    busy: Boolean,
    type: {
      type: String as PropType<"button" | "submit" | "reset">,
      default: "button",
    },
    disabled: Boolean,
  },
});
