import type { ClipboardEvent, KeyboardEvent } from 'react'

/**
 * Restringe lo que se puede escribir según el tipo de dato del campo.
 * Bloquea teclas y texto pegado inválidos; la validación con zod sigue siendo la que decide.
 */
const filtro = (permitido: RegExp) => ({
  onKeyDown: (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return
    if (!permitido.test(e.key)) e.preventDefault()
  },
  onPaste: (e: ClipboardEvent<HTMLInputElement>) => {
    const texto = e.clipboardData.getData('text')
    const limpio = [...texto].filter((c) => permitido.test(c)).join('')
    if (limpio !== texto) {
      e.preventDefault()
      document.execCommand('insertText', false, limpio)
    }
  },
})

export const soloDigitos = { ...filtro(/^\d$/), inputMode: 'numeric' as const }
export const soloLetras = filtro(/^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ' .-]$/)
export const codigoProducto = { ...filtro(/^[A-Za-z0-9-]$/), autoCapitalize: 'characters' as const }
export const enteroPositivo = { ...filtro(/^\d$/), inputMode: 'numeric' as const, onWheel: (e: React.WheelEvent<HTMLInputElement>) => e.currentTarget.blur() }
export const decimalPositivo = { ...filtro(/^[\d.]$/), inputMode: 'decimal' as const, onWheel: (e: React.WheelEvent<HTMLInputElement>) => e.currentTarget.blur() }
