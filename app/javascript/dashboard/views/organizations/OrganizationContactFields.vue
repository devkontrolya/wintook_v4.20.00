<!--
  Plan-Organizaciones O2 — «Organización» y «Contacto» juntos para los formularios que
  piden cliente. v-model = contacto; :organization.sync = organización.
  - Elegir organización → el contacto se busca solo entre los suyos (y si el elegido no
    es de ella, se quita).
  - Elegir primero el contacto → su organización se llena sola.
  La organización es opcional: sin ella, el servidor toma la del contacto.
-->
<script>
import OrganizationsAPI from 'dashboard/api/organizations';
import ContactPicker from 'dashboard/views/gestorTickets/ContactPicker.vue';
import OrganizationPicker from './OrganizationPicker.vue';

export default {
  name: 'OrganizationContactFields',
  components: { ContactPicker, OrganizationPicker },
  props: {
    modelValue: { type: Object, default: null },
    // Lado a lado (formularios compactos, p. ej. la captura rápida de tareas).
    horizontal: { type: Boolean, default: false },
    organization: { type: Object, default: null },
  },
  emits: ['update:modelValue', 'update:organization'],
  computed: {
    // v-model de Vue 3: la prop es modelValue; `value` la expone
    // con el nombre que usa el resto del componente.
    value() {
      return this.modelValue;
    },
    organizationId() {
      return (this.organization && this.organization.id) || null;
    },
  },
  methods: {
    chooseOrganization(organization) {
      this.$emit('update:organization', organization);
      const contact = this.value;
      if (
        organization &&
        contact &&
        contact.organization_id !== organization.id
      )
        this.$emit('update:modelValue', null);
    },
    async chooseContact(contact) {
      this.$emit('update:modelValue', contact);
      if (!contact || this.organization || !contact.organization_id) return;
      try {
        const { data } = await OrganizationsAPI.find(contact.organization_id);
        const { id, name, stage } = data.organization;
        this.$emit('update:organization', { id, name, stage });
      } catch {
        // Sin acceso a la organización: el servidor la toma del contacto igual.
      }
    },
  },
};
</script>

<template>
  <div
    :class="horizontal ? 'grid grid-cols-2 gap-3' : 'flex flex-col gap-3 mb-3'"
  >
    <div>
      <span class="text-sm font-medium text-slate-800 dark:text-slate-100">
        {{ $t('ORGANIZATIONS.PICKER.LABEL') }}
      </span>
      <OrganizationPicker
        :model-value="organization"
        @update:model-value="chooseOrganization"
      />
    </div>
    <div>
      <span class="text-sm font-medium text-slate-800 dark:text-slate-100">
        {{ $t('ORGANIZATIONS.PICKER.CONTACT') }}
      </span>
      <ContactPicker
        :model-value="value"
        :organization-id="organizationId"
        @update:model-value="chooseContact"
      />
    </div>
  </div>
</template>
