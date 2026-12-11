import {
  defineComponent,
  computed,
  ref,
  useId,
  onMounted,
  onBeforeUnmount,
  nextTick,
  type PropType,
} from "vue";
import type { SelectOption } from "../../interfaces/select-option.interface";
import { DROPDOWN_SETTINGS as bounds } from "../../constants/dropdown-settings";
import AppIcon from "./AppIcon.vue";
import AppButton from "./AppButton.vue";
import UserAvatar from "./UserAvatar.vue";
export default defineComponent({
  components: { AppIcon, AppButton, UserAvatar },
  inheritAttrs: false,
  props: {
    modelValue: { type: String, default: "" },
    label: { type: String, default: "" },
    options: { type: Array as PropType<SelectOption[]>, required: true },
    disabled: Boolean,
    variant: { type: String, default: "default" },
  },
  emits: ["update:modelValue"],
  setup(props, { emit }) {
    const id = useId(),
      root = ref<HTMLElement>(),
      popup = ref<HTMLElement>(),
      opened = ref(false),
      active = ref(0),
      style = ref({});
    const selected = computed(() =>
      props.options.find((o) => o.value === props.modelValue),
    );
    function position() {
      const box = root.value?.getBoundingClientRect();
      if (!box) return;
      const below = window.innerHeight - box.bottom - bounds.viewportPadding;
      const height = Math.min(
        bounds.height,
        Math.max(below, box.top - bounds.viewportPadding),
      );
      style.value = {
        position: "fixed",
        left:
          Math.max(
            bounds.viewportPadding,
            Math.min(
              box.left,
              window.innerWidth -
                Math.max(box.width, bounds.minWidth) -
                bounds.viewportPadding,
            ),
          ) + "px",
        width: Math.max(box.width, bounds.minWidth) + "px",
        maxHeight: height + "px",
        ...(below >= height
          ? { top: box.bottom + bounds.gap + "px" }
          : { bottom: window.innerHeight - box.top + bounds.gap + "px" }),
      };
    }
    function close() {
      opened.value = false;
    }
    function choose(option: SelectOption) {
      emit("update:modelValue", option.value);
      close();
    }
    async function toggle() {
      if (props.disabled) return;
      opened.value = !opened.value;
      if (opened.value) {
        active.value = Math.max(
          0,
          props.options.findIndex((o) => o.value === props.modelValue),
        );
        position();
        await nextTick();
        popup.value?.children[active.value]?.scrollIntoView({
          block: "nearest",
        });
      }
    }
    async function keydown(event: KeyboardEvent) {
      if (event.key === "Escape" && opened.value) {
        event.stopPropagation();
        close();
        return;
      }
      if (event.key === "Tab") {
        close();
        return;
      }
      if (!["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) return;
      event.preventDefault();
      if (!opened.value) {
        await toggle();
        return;
      }
      if (event.key === "Enter" || event.key === " ") {
        const option = props.options[active.value];
        if (option) choose(option);
        return;
      }
      active.value =
        (active.value +
          (event.key === "ArrowDown" ? 1 : -1) +
          props.options.length) %
        props.options.length;
      await nextTick();
      popup.value?.children[active.value]?.scrollIntoView({ block: "nearest" });
    }
    function outside(event: PointerEvent) {
      if (
        !root.value?.contains(event.target as Node) &&
        !popup.value?.contains(event.target as Node)
      )
        close();
    }
    onMounted(() => {
      document.addEventListener("pointerdown", outside);
      window.addEventListener("resize", position);
      window.addEventListener("scroll", position, true);
    });
    onBeforeUnmount(() => {
      document.removeEventListener("pointerdown", outside);
      window.removeEventListener("resize", position);
      window.removeEventListener("scroll", position, true);
    });
    return {
      id,
      root,
      popup,
      opened,
      selected,
      active,
      style,
      toggle,
      choose,
      keydown,
    };
  },
});
