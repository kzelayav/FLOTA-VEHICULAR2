-- ============================================================================
-- F2H MIGRATION: ADD MANTENIMIENTOS.INVOICE_NUMBER
-- ============================================================================
-- Migración aditiva e idempotente para almacenar el No. Factura / Comprobante
-- de mantenimientos preventivos y correctivos. No modifica datos existentes.
-- Ejecutar manualmente una vez en Supabase SQL Editor.
-- ============================================================================

alter table public.mantenimientos
  add column if not exists invoice_number text;

comment on column public.mantenimientos.invoice_number is
  'No. Factura / Comprobante; texto libre opcional que conserva ceros iniciales y caracteres alfanuméricos.';
