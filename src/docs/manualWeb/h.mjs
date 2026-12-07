// Helpers de contenido del Manual Web (estructura pensada para RAG:
// cada sección se nombra a sí misma y es autoexplicativa).
export const S = (title, ...blocks) => ({ h1: title, blocks })
export const P = (text) => ({ t: 'p', text })
export const UL = (items) => ({ t: 'ul', items })
export const OL = (items) => ({ t: 'ol', items })
export const H = (text) => ({ t: 'h2', text })
export const H3 = (text) => ({ t: 'h3', text })
export const T = (head, rows, widths) => ({ t: 'table', head, rows, widths })
export const EJ = (text) => ({ t: 'ejemplo', text })
export const NOTA = (text) => ({ t: 'nota', text })
export const ADVERTENCIA = (text) => ({ t: 'aviso', text })
