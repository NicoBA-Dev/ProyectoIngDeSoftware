# CEAB S.R.L. – Sistema web e-commerce

Catálogo y gestión de pedidos para CEAB S.R.L. (Cochabamba): portal público para clientes y panel interno para Encargado de Ventas y Administrador.

## Stack
- Frontend: React + TypeScript + Vite + Tailwind CSS (`web/`), desplegado en Vercel.
- Backend/DB: Supabase (PostgreSQL, Auth, Storage, RLS) (`supabase/`).

## Puesta en marcha
1. Crear un proyecto en Supabase y ejecutar en el SQL Editor, en orden:
   `supabase/migrations/001_fase1_base.sql` y luego `supabase/seed_admin.sql`.
2. `cd web && cp .env.example .env` y completar `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY`.
3. `npm install && npm run dev`.

## Despliegue (Vercel)
Root Directory: `web` · Framework: Vite · Variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`.

## Fases
1. Autenticación, categorías, productos, catálogo público (en curso).
2. Carrito, pedidos, código de seguimiento, stock.
3. Reportes y alertas, gestión de usuarios.
