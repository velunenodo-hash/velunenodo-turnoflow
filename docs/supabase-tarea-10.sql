-- Tarea 10. Aplicado por Claude el 29/11/2026 (migración funcion_taken_slots_horarios_ocupados).
-- Horarios ocupados de un profesional en una fecha. Devuelve SOLO hora y duración (nunca nombres
-- ni teléfonos), así sigue funcionando cuando se active la seguridad (RLS) con la tarea 11.
create or replace function public.taken_slots(p_business bigint, p_staff bigint, p_date text)
returns table (slot_time text, duration bigint)
language sql stable security definer set search_path = public
as $$
  select a.time, coalesce(s.duration, 60)::bigint
  from public.appointments a
  left join public.services s on s.id = a.service_id
  where a.business_id = p_business
    and a.staff_id = p_staff
    and a.date = p_date
    and a.status <> 'cancelled';
$$;

grant execute on function public.taken_slots(bigint, bigint, text) to anon, authenticated;

-- PENDIENTE (se aplica DESPUÉS de mergear la tarea 10, cuando todo el código ya manda business_id):
-- alter table public.services     alter column business_id drop default;
-- alter table public.staff        alter column business_id drop default;
-- alter table public.appointments alter column business_id drop default;
