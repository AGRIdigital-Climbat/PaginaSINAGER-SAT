<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import BusquedaTab from '../components/motoria/BusquedaTab.vue'
import DocumentosTab from '../components/motoria/DocumentosTab.vue'
import CalidadesTab from '../components/motoria/CalidadesTab.vue'
import TiposTab from '../components/motoria/TiposTab.vue'
import LlmModoTab from '../components/motoria/LlmModoTab.vue'
import ProveedoresTab from '../components/motoria/ProveedoresTab.vue'
import UsoTab from '../components/motoria/UsoTab.vue'
import ConfirmDialog from '../components/motoria/ConfirmDialog.vue'
import DocDetailModal from '../components/motoria/DocDetailModal.vue'
import DocEditModal from '../components/motoria/DocEditModal.vue'
import TipoModal from '../components/motoria/TipoModal.vue'
import PdfPreviewModal from '../components/motoria/PdfPreviewModal.vue'
import DocChatModal from '../components/motoria/DocChatModal.vue'
import { useModals } from '../composables/useModals'

const route = useRoute()
const auth = useAuthStore()
const { pdfState, closePdf, docChatState, closeDocChat } = useModals()

const TAB_MAP: Record<string, any> = {
  buscar: BusquedaTab,
  biblioteca: DocumentosTab,
  calidad: CalidadesTab,
  tipos: TiposTab,
  llm: LlmModoTab,
  proveedores: ProveedoresTab,
  uso: UsoTab
}

const currentTab = computed(() => {
  const sub = route.params.tab as string
  const esSuperadmin = auth.idRol === 1 || auth.idRol === 18
  if (sub === 'tipos' && !esSuperadmin) return DocumentosTab
  if (sub === 'llm' && !esSuperadmin) return DocumentosTab
  if (sub === 'proveedores' && !esSuperadmin) return DocumentosTab
  if (sub === 'uso' && !esSuperadmin) return DocumentosTab
  return TAB_MAP[sub] || BusquedaTab
})
</script>

<template>
  <div class="mi-pane">
    <component :is="currentTab" />
    <ConfirmDialog />
    <DocDetailModal />
    <DocEditModal />
    <TipoModal />
    <PdfPreviewModal
      :show="pdfState.show"
      :doc="pdfState.doc"
      :url="pdfState.url"
      @close="closePdf"
    />
    <DocChatModal
      :show="docChatState.show"
      :doc="docChatState.doc"
      :url="docChatState.url"
      @close="closeDocChat"
    />
  </div>
</template>

<style scoped>
.mi-pane {
  display: flex;
  flex-direction: column;
  width: 100%;
  padding-bottom: 40px;
}
</style>
