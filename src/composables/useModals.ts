import { reactive } from 'vue'
import { motoriaApi } from '../api/motoria'

const state = reactive({
  docDetail: { show: false, doc: null as any, chunks: [] as any[], loading: false, error: '' },
  docEdit: { show: false, doc: null as any, saving: false, error: '', ok: '' },
  tipo: { show: false, tipo: null as any, saving: false, error: '', ok: '' },
  pdf: { show: false, doc: null as any, url: '' },
  docChat: { show: false, doc: null as any, url: '' }
})

export function useModals() {
  async function openDocDetail(docId: number) {
    const m = state.docDetail
    m.show = true
    m.loading = true
    m.error = ''
    m.doc = null
    m.chunks = []
    try {
      const [docRes, chunksRes] = await Promise.all([motoriaApi.documento(docId), motoriaApi.chunks(docId)])
      m.doc = await docRes.json()
      const chunksData = await chunksRes.json()
      m.chunks = chunksData.chunks || []
    } catch {
      m.error = 'Error al cargar el detalle del documento'
    } finally {
      m.loading = false
    }
  }

  function closeDocDetail() { state.docDetail.show = false }

  function openDocEdit(doc: any) {
    state.docEdit.show = true
    state.docEdit.doc = doc
    state.docEdit.error = ''
    state.docEdit.ok = ''
  }

  function closeDocEdit() { state.docEdit.show = false }

  function openTipoModal(tipo: any = null) {
    state.tipo.show = true
    state.tipo.tipo = tipo
    state.tipo.error = ''
    state.tipo.ok = ''
  }

  function closeTipoModal() { state.tipo.show = false }

  function openPdf(doc: any) {
    const url = motoriaApi.descargarDoc(doc.id) + '?inline=1'
    state.pdf.show = true
    state.pdf.doc = doc
    state.pdf.url = url
  }

  function closePdf() {
    state.pdf.show = false
    state.pdf.doc = null
    state.pdf.url = ''
  }

  function openDocChat(doc: any) {
    const url = motoriaApi.descargarDoc(doc.id) + '?inline=1'
    state.docChat.show = true
    state.docChat.doc = doc
    state.docChat.url = url
  }

  function closeDocChat() {
    state.docChat.show = false
    state.docChat.doc = null
    state.docChat.url = ''
  }

  return {
    state,
    openDocDetail, closeDocDetail,
    openDocEdit, closeDocEdit,
    openTipoModal, closeTipoModal,
    pdfState: state.pdf, openPdf, closePdf,
    docChatState: state.docChat, openDocChat, closeDocChat
  }
}
