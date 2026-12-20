import { z } from 'zod'

const texto = (campo: string, min = 2, max = 120) =>
  z.string().trim().min(min, `${campo}: mínimo ${min} caracteres`).max(max, `${campo}: máximo ${max} caracteres`).transform((v) => v.replace(/\s{2,}/g, ' '))

// Celular boliviano: 8 dígitos que inician con 6 o 7
export const telefonoBO = z.string().trim().regex(/^[67]\d{7}$/, 'Ingresa un celular válido de 8 dígitos que empiece con 6 o 7')

export const loginSchema = z.object({
  correo: z.string().trim().email('Ingresa un correo válido'),
  contrasena: z.string().min(1, 'Ingresa tu contraseña'),
})

export const registroSchema = z
  .object({
    nombres: texto('Nombres', 2, 80),
    apellidos: texto('Apellidos', 2, 80),
    correo: z.string().trim().toLowerCase().email('Ingresa un correo válido'),
    telefono: telefonoBO,
    direccion: texto('Dirección', 5, 200),
    contrasena: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres').regex(/\d/, 'Debe incluir al menos un número'),
    confirmar: z.string(),
  })
  .refine((d) => d.contrasena === d.confirmar, { path: ['confirmar'], message: 'Las contraseñas no coinciden' })

export const categoriaSchema = z.object({
  nombre: texto('Nombre', 2, 60),
  descripcion: z.string().trim().max(300, 'Máximo 300 caracteres').optional(),
})

export const productoSchema = z.object({
  nombre: texto('Nombre', 2, 120),
  categoria_id: z.string().min(1, 'Selecciona una categoría'),
  presentacion: texto('Presentación', 1, 60),
  precio_unitario: z.coerce.number({ error: 'Ingresa un precio' }).min(0.1, 'El precio debe ser mayor a 0').max(99999, 'Precio demasiado alto'),
  descripcion: texto('Descripción', 5, 400),
  ingredientes: texto('Ingredientes', 3, 600),
  vida_util: texto('Vida útil', 1, 60),
  stock: z.coerce.number({ error: 'Ingresa el stock' }).int('Debe ser un número entero').min(0, 'No puede ser negativo').max(100000),
  stock_minimo: z.coerce.number({ error: 'Ingresa el stock mínimo' }).int('Debe ser un número entero').min(0, 'No puede ser negativo').max(100000),
  estado: z.boolean(),
  destacado: z.boolean(),
})

const clave = z.string().min(8, 'La contraseña debe tener al menos 8 caracteres').max(72, 'Máximo 72 caracteres').regex(/\d/, 'Debe incluir al menos un número')
const telefonoOpcional = z.string().trim().refine((v) => v === '' || /^[67]\d{7}$/.test(v), 'Celular inválido: 8 dígitos que empiecen con 6 o 7')

export const usuarioNuevoSchema = z.object({
  nombres: texto('Nombres', 2, 80),
  apellidos: texto('Apellidos', 2, 80),
  correo: z.string().trim().email('Ingresa un correo válido'),
  telefono: telefonoOpcional,
  rol: z.enum(['encargado', 'administrador'], { error: 'Selecciona un rol' }),
  contrasena: clave,
})

export const usuarioEditarSchema = z.object({
  nombres: texto('Nombres', 2, 80),
  apellidos: texto('Apellidos', 2, 80),
  telefono: telefonoOpcional,
  rol: z.enum(['cliente', 'encargado', 'administrador']),
  estado: z.boolean(),
})

export const claveNuevaSchema = z.object({ contrasena: clave })

export const pedidoSchema = z.object({
  nombre: texto('Nombre', 2, 120),
  telefono: telefonoBO,
  direccion: texto('Dirección', 5, 200),
  pago: z.enum(['efectivo', 'transferencia'], { error: 'Selecciona una modalidad de pago' }),
})
