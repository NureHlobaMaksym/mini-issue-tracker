import { defineComponent } from "vue";
import ModalPanel from "../ui/ModalPanel.vue";
import AppButton from "../ui/AppButton.vue";
import { useApplicationContext } from "../../hooks/use-application-context";
export default defineComponent({
  components: { ModalPanel, AppButton },
  setup() {
    return { model: useApplicationContext().members };
  },
});
