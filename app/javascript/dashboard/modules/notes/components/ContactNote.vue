<!--
  ============================================================
  proyecto@contacts_notes
  ============================================================
  Archivo: ContactNote.vue
  Descripción: Componente de nota individual.
               Modificado: modo edición inline con WootMessageEditor,
               botón editar (ícono lápiz), métodos startEdit/cancelEdit/saveEdit.
  ============================================================
-->
<script>
import Thumbnail from 'dashboard/components/widgets/Thumbnail.vue';
import WootMessageEditor from 'dashboard/components/widgets/WootWriter/Editor.vue';
import { useMessageFormatter } from 'shared/composables/useMessageFormatter';
import { dynamicTime } from 'shared/helpers/timeHelper';

export default {
  emits: ['delete', 'edit'],
  components: {
    Thumbnail,
    WootMessageEditor,
  },
  props: {
    id: {
      type: Number,
      default: 0,
    },
    note: {
      type: String,
      default: '',
    },
    user: {
      type: Object,
      default: () => {},
    },
    createdAt: {
      type: Number,
      default: 0,
    },
  },
  setup() {
    const { formatMessage } = useMessageFormatter();
    return {
      formatMessage,
    };
  },
  data() {
    return {
      showDeleteModal: false,
      isEditing: false,
      editContent: '',
    };
  },
  computed: {
    readableTime() {
      return dynamicTime(this.createdAt);
    },
    noteAuthor() {
      return this.user || {};
    },
    noteAuthorName() {
      return this.noteAuthor.name || this.$t('APP_GLOBAL.DELETED_USER');
    },
  },

  methods: {
    startEdit() {
      this.editContent = this.note;
      this.isEditing = true;
    },
    cancelEdit() {
      this.isEditing = false;
      this.editContent = '';
    },
    saveEdit() {
      if (this.editContent.trim()) {
        this.$emit('edit', { noteId: this.id, content: this.editContent });
      }
      this.isEditing = false;
    },
    toggleDeleteModal() {
      this.showDeleteModal = !this.showDeleteModal;
    },
    onDelete() {
      this.$emit('delete', this.id);
    },
    confirmDeletion() {
      this.onDelete();
      this.closeDelete();
    },
    closeDelete() {
      this.showDeleteModal = false;
    },
  },
};
</script>

<template>
  <div
    class="flex flex-col flex-grow p-4 mb-2 overflow-hidden bg-white border border-solid rounded-md shadow-sm border-slate-75 dark:border-slate-700 dark:bg-slate-900 text-slate-700 dark:text-slate-100 note-wrap"
  >
    <div class="flex items-end justify-between gap-1 text-xs">
      <div class="flex items-center">
        <Thumbnail
          :title="noteAuthorName"
          :src="noteAuthor.thumbnail"
          :username="noteAuthorName"
          size="20px"
        />
        <div class="my-0 mx-1 p-0.5 flex flex-row gap-1">
          <span class="font-medium text-slate-800 dark:text-slate-100">
            {{ noteAuthorName }}
          </span>
          <span class="text-slate-700 dark:text-slate-100">
            {{ $t('NOTES.LIST.LABEL') }}
          </span>
          <span class="font-medium text-slate-700 dark:text-slate-100">
            {{ readableTime }}
          </span>
        </div>
      </div>
      <div class="flex invisible gap-1 actions">
        <woot-button
          v-if="!isEditing"
          v-tooltip="$t('NOTES.CONTENT_HEADER.EDIT')"
          variant="smooth"
          size="tiny"
          icon="edit"
          color-scheme="secondary"
          @click="startEdit"
        />
        <woot-button
          v-tooltip="$t('NOTES.CONTENT_HEADER.DELETE')"
          variant="smooth"
          size="tiny"
          icon="delete"
          color-scheme="secondary"
          @click="toggleDeleteModal"
        />
      </div>
      <woot-delete-modal
        v-if="showDeleteModal"
        v-model:show="showDeleteModal"
        :on-close="closeDelete"
        :on-confirm="confirmDeletion"
        :title="$t('DELETE_NOTE.CONFIRM.TITLE')"
        :message="$t('DELETE_NOTE.CONFIRM.MESSAGE')"
        :confirm-text="$t('DELETE_NOTE.CONFIRM.YES')"
        :reject-text="$t('DELETE_NOTE.CONFIRM.NO')"
      />
    </div>

    <div v-if="isEditing" class="mt-3">
      <WootMessageEditor
        v-model="editContent"
        class="input--note"
        :enable-suggestions="false"
      />
      <div class="flex justify-end gap-2 mt-2">
        <woot-button variant="clear" size="small" @click="cancelEdit">
          {{ $t('NOTES.EDIT.CANCEL') }}
        </woot-button>
        <woot-button size="small" color-scheme="primary" :is-disabled="!editContent.trim()" @click="saveEdit">
          {{ $t('NOTES.EDIT.SAVE') }}
        </woot-button>
      </div>
    </div>
    <p
      v-else
      v-dompurify-html="formatMessage(note || '')"
      class="mt-4 note__content"
    />
  </div>
</template>

<style lang="scss" scoped>
// For RTL direction view
.app-rtl--wrapper {
  .note__content {
    ::v-deep {
      p {
        unicode-bidi: plaintext;
      }
    }
  }
}

.note-wrap:hover {
  .actions {
    @apply visible;
  }
}
</style>
