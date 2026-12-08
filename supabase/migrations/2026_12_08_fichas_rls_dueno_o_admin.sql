-- Antes: cualquier usuario autenticado podía leer/editar/borrar cualquier ficha
-- (política "Acceso Total Fichas").
-- Ahora: el trabajador solo la suya; admin (profiles.role = 'admin') todas;
-- solo admin borra. Las rutas /api con service role no pasan por RLS.
drop policy if exists "Acceso Total Fichas" on public.fichas;

create policy "Fichas: ver la propia o admin" on public.fichas
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

create policy "Fichas: crear la propia o admin" on public.fichas
  for insert to authenticated
  with check (user_id = (select auth.uid()) or (select public.is_admin()));

create policy "Fichas: editar la propia o admin" on public.fichas
  for update to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()))
  with check (user_id = (select auth.uid()) or (select public.is_admin()));

create policy "Fichas: solo admin borra" on public.fichas
  for delete to authenticated
  using ((select public.is_admin()));
