import { SCROLL_SETTINGS } from "../../constants/scroll-settings";
import {
  defineComponent,
  onMounted,
  onBeforeUnmount,
  ref,
  watch,
  nextTick,
} from "vue";
import AppIcon from "./AppIcon.vue";
export default defineComponent({
  components: { AppIcon },
  props: { loading: Boolean, disabled: Boolean },
  emits: ["reached"],
  setup(props, { emit }) {
    const target = ref<HTMLElement>();
    let observer: IntersectionObserver;
    let visible = false;
    const check = () => {
      const rectangle = target.value?.getBoundingClientRect();
      const nearViewport =
        rectangle &&
        rectangle.top <=
          window.innerHeight + SCROLL_SETTINGS.prefetchMarginPx &&
        rectangle.bottom >= -SCROLL_SETTINGS.prefetchMarginPx;
      if (visible && nearViewport && !props.loading && !props.disabled)
        emit("reached");
    };
    onMounted(() => {
      observer = new IntersectionObserver(
        (entries) => {
          visible = entries[0]?.isIntersecting ?? false;
          check();
        },
        { rootMargin: `${SCROLL_SETTINGS.prefetchMarginPx}px` },
      );
      if (target.value) observer.observe(target.value);
    });
    watch(
      () => [props.loading, props.disabled],
      async () => {
        await nextTick();
        check();
      },
    );
    onBeforeUnmount(() => observer?.disconnect());
    return { target };
  },
});
