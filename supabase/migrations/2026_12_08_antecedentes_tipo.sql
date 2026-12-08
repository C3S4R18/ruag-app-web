-- Qué documento se subió en url_antecedentes, para mostrarlo con su nombre:
--   'cul'          Certificado Único Laboral (Certijoven / Certiadulto)
--   'antecedentes' Certificado de antecedentes policiales / penales / judiciales
-- Lo detecta la IA de /api/extract-doc-dates al leer las fechas. Null = aún no leído.
alter table public.fichas
  add column if not exists antecedentes_tipo text
  check (antecedentes_tipo in ('cul', 'antecedentes'));
