import { defineComponent } from "vue";
import ModalPanel from "../ui/ModalPanel.vue";
import AppButton from "../ui/AppButton.vue";
import AppIcon from "../ui/AppIcon.vue";
import AppInput from "../ui/AppInput.vue";
import { useApplicationContext } from "../../hooks/use-application-context";
import { FIELD_LIMITS } from "../../constants/field-limits";
export default defineComponent({
  components: { ModalPanel, AppButton, AppInput, AppIcon },
  setup() {
    return { application: useApplicationContext(), limits: FIELD_LIMITS };
  },
});
