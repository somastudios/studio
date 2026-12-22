// La cuenta de los plazos, sin nada más: la usan el CRM, la segunda visita y la página de la propuesta.

export const MESES = { mensual: 1, semestral: 6, anual: 12 }

/** Precio de una propuesta a cierto plazo: { mensual, total, ahorro, meses }. */
export function precioPlazo(p, meses) {
  const base = Number(p?.precio_mensual) || 0
  const desc = meses === 6 ? Number(p?.desc_6) || 0 : meses === 12 ? Number(p?.desc_12) || 0 : 0
  const total = Math.round(base * meses * (1 - desc / 100))
  return { meses, mensual: meses ? Math.round(total / meses) : 0, total, ahorro: base * meses - total, desc }
}
