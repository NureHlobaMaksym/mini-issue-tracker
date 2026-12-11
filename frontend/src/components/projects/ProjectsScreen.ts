import { defineComponent, reactive } from "vue";
import AppInput from "../ui/AppInput.vue";
import AppButton from "../ui/AppButton.vue";
import ScrollSentinel from "../ui/ScrollSentinel.vue";
import ProjectTable from "./ProjectTable.vue";
import ProjectForm from "./ProjectForm.vue";
import DeleteProjectDialog from "./DeleteProjectDialog.vue";
import { useProjects } from "../../hooks/use-projects";
import { useApplicationContext } from "../../hooks/use-application-context";
import { useAuthContext } from "../../hooks/use-auth-context";
import { FIELD_LIMITS } from "../../constants/field-limits";
export default defineComponent({
  components: {
    AppInput,
    AppButton,
    ScrollSentinel,
    ProjectTable,
    ProjectForm,
    DeleteProjectDialog,
  },
  setup() {
    return {
      model: reactive(useProjects()),
      application: useApplicationContext(),
      auth: useAuthContext(),
      limits: FIELD_LIMITS,
    };
  },
});
