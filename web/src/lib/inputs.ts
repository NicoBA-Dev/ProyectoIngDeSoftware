import type { ClipboardEvent, KeyboardEvent } from 'react'

type Campo = HTMLInputElement | HTMLTextAreaElement

/**
 * Restringe lo que se puede escribir según el tipo de dato del campo.
 * Bloquea teclas y texto pegado inválidos; la validación con zod sigue siendo la que decide.
 */
const filtro = (permitido: RegExp) => ({
  onKeyDown: (e: KeyboardEvent<Campo>) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return
    if (!permitido.test(e.key)) e.preventDefault()
  },
  onPaste: (e: ClipboardEvent<Campo>) => {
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

// Texto de nombres de cosas (categoría, producto): letras, números y signos básicos
export const nombreCosa = filtro(/^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9 .,()&/'-]$/)
// Texto libre (dirección, descripción…): sin caracteres de marcado ni de control
export const textoLibre = filtro(/^[^<>{}[\]\\|^~`$]$/)
// Correo: sin espacios
export const correo = { ...filtro(/^[^\s]$/), autoCapitalize: 'none' as const, spellCheck: false }
// Buscadores
export const buscador = filtro(/^[^<>{}[\]\\|^~`$]$/)
