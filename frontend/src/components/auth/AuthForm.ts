import { FIELD_LIMITS } from "../../constants/field-limits";
import { defineComponent, toRefs } from "vue";
import AppInput from "../ui/AppInput.vue";
import AppButton from "../ui/AppButton.vue";
import { useAuthContext } from "../../hooks/use-auth-context";
export default defineComponent({
  components: { AppInput, AppButton },
  setup() {
    return { ...toRefs(useAuthContext()), limits: FIELD_LIMITS };
  },
});
