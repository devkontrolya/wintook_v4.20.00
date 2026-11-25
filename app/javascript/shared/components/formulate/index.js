// Plugin con la misma forma de uso que vue-formulate 2:
//   app.use(Formulate, { rules, library, classes })
// Registra <FormulateForm>/<FormulateInput> (también formulate-form/-input).
import FormulateForm from './FormulateForm.vue';
import FormulateInput from './FormulateInput.vue';
import { configure } from './config';

export { FormulateForm, FormulateInput };

export default {
  install(app, options = {}) {
    configure(options);
    app.component('FormulateForm', FormulateForm);
    app.component('FormulateInput', FormulateInput);
  },
};
