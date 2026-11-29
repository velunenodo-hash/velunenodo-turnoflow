-- Datos de los negocios, generado desde data/businesses.ts (no editar a mano).
-- Fuente de verdad: el sitio. Se aplica con el paso A del esquema ya aplicado.

-- 1. Glow: los profesionales 1 y 2 pasan a ser Sofía y Camila (los turnos viejos siguen apuntando a ellos).
update public.staff set name = 'Sofía',  start_hour = '09:00', end_hour = '18:00' where id = 1;
update public.staff set name = 'Camila', start_hour = '10:00', end_hour = '19:00' where id = 2;

-- 2. Servicios de todos los negocios (los servicios viejos 1 a 3 de Glow se conservan porque los usan los 8 turnos de junio).
insert into public.services (id, name, duration, price, business_id) values
  (101, 'Semipermanente', 60, 14000, 1),
  (102, 'Kapping de uñas', 60, 21000, 1),
  (103, 'Esculpidas N° 1', 120, 24000, 1),
  (104, 'Esculpidas N° 2', 120, 23000, 1),
  (105, 'Esculpidas N° 3', 120, 26000, 1),
  (201, 'Tecnológica 6D', 90, 27000, 1),
  (202, 'Pestañas FOXY', 90, 28000, 1),
  (203, 'Tecnológica 4D', 90, 25000, 1),
  (204, 'Pestañas clásicas', 120, 22000, 1),
  (205, 'Pestañas híbridas', 120, 23000, 1),
  (301, 'Lifting de pestañas + perfilado + laminado', 110, 33000, 1),
  (302, 'Perfilado + laminado + henna', 60, 22000, 1),
  (303, 'Lifting de pestañas', 65, 20000, 1),
  (304, 'Perfilado + henna', 50, 14000, 1),
  (401, 'Limpieza profunda con dermaplaning', 50, 25000, 1),
  (402, 'Limpieza facial premium', 60, 28000, 1),
  (403, 'Hidratación facial', 45, 22000, 1),
  (501, 'Belleza de pies completa', 60, 18000, 1),
  (502, 'Pedicuría + esmaltado', 75, 21000, 1),
  (2101, 'Manicura clásica', 45, 12000, 2),
  (2102, 'Esmaltado semipermanente', 60, 15000, 2),
  (2103, 'Nail art simple', 75, 17000, 2),
  (2104, 'Spa de manos', 50, 14000, 2),
  (2201, 'Pedicura clásica', 60, 16000, 2),
  (2202, 'Pedicura spa', 75, 19000, 2),
  (3101, 'Masaje descontracturante', 50, 21000, 3),
  (3102, 'Masaje relajante con aceites', 60, 23000, 3),
  (3103, 'Piedras calientes', 75, 27000, 3),
  (3201, 'Reflexología de pies', 40, 15000, 3),
  (3202, 'Masaje craneofacial', 30, 12000, 3),
  (4101, 'Piernas completas', 50, 28000, 4),
  (4102, 'Axilas', 20, 9000, 4),
  (4103, 'Bikini', 30, 14000, 4),
  (4201, 'Cera en piernas', 40, 12000, 4),
  (4202, 'Cera facial', 20, 6000, 4),
  (5101, 'Limpieza facial profunda', 60, 26000, 5),
  (5102, 'Hidratación con mascarilla', 45, 22000, 5),
  (5103, 'Peeling suave', 50, 24000, 5),
  (5201, 'Ritual relax', 90, 38000, 5),
  (5202, 'Exfoliación corporal', 50, 24000, 5)
on conflict (id) do update set name = excluded.name, duration = excluded.duration, price = excluded.price, business_id = excluded.business_id;

-- 3. Profesionales de los otros negocios.
insert into public.staff (id, name, start_hour, end_hour, business_id) values
  (201, 'Lucía', '09:00', '18:00', 2),
  (202, 'Marina', '11:00', '20:00', 2),
  (301, 'Diego', '10:00', '19:00', 3),
  (302, 'Ana', '12:00', '21:00', 3),
  (401, 'Julieta', '09:00', '17:00', 4),
  (402, 'Romina', '10:00', '19:00', 4),
  (501, 'Valeria', '10:00', '19:00', 5),
  (502, 'Paula', '11:00', '20:00', 5)
on conflict (id) do update set name = excluded.name, start_hour = excluded.start_hour, end_hour = excluded.end_hour, business_id = excluded.business_id;

-- 4. Un mismo profesional no puede tener dos turnos activos en el mismo día y horario.
create unique index if not exists appointments_no_double_booking
  on public.appointments (business_id, staff_id, date, time)
  where status <> 'cancelled';
