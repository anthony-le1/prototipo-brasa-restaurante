-- Seed de DESARROLLO con datos ficticios. Nunca cargar datos reales aquí.
-- Se ejecuta con `npx supabase db reset`. Contraseña: Demo12345!

insert into negocios (id, nombre, slug, razon_social, ruc, color_primario, direccion, whatsapp, correo)
values (
  '11111111-1111-1111-1111-111111111111', 'Brasa Demo', 'brasa-demo', 'Brasa Demo S.A. (ficticio)', '1790000000001',
  '#D9A441',
  'Av. Ejemplo N10-20, Quito (ficticia)', '593990000000', 'contacto@brasa-demo.test'
);

insert into negocio_modulos (negocio_id, modulo_codigo)
select '11111111-1111-1111-1111-111111111111', codigo from modulos;

-- Usuario de gerencia: gerencia@brasa-demo.test
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change, email_change_token_new
) values (
  '00000000-0000-0000-0000-000000000000', '22222222-2222-2222-2222-222222222222',
  'authenticated', 'authenticated', 'gerencia@brasa-demo.test',
  crypt('Demo12345!', gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', ''
);
insert into auth.identities (
  id, user_id, provider_id, identity_data, provider, created_at, updated_at, last_sign_in_at
) values (
  gen_random_uuid(), '22222222-2222-2222-2222-222222222222', '22222222-2222-2222-2222-222222222222',
  '{"sub":"22222222-2222-2222-2222-222222222222","email":"gerencia@brasa-demo.test","email_verified":true}',
  'email', now(), now(), now()
);
insert into perfiles (id, negocio_id, nombre, rol) values ('22222222-2222-2222-2222-222222222222', '11111111-1111-1111-1111-111111111111', 'Gerencia Demo', 'gerencia');

-- Usuarios de demostración por rol (contraseña Demo12345!). La gerencia exige dos pasos; estos no.
do $$
declare
  v_neg uuid := '11111111-1111-1111-1111-111111111111';
  v_u record;
begin
  for v_u in select * from (values
    ('33333333-3333-3333-3333-333333333333'::uuid, 'anfitrion@brasa-demo.test', 'Anfitrión Demo', 'anfitrion'),
    ('44444444-4444-4444-4444-444444444444'::uuid, 'mesero@brasa-demo.test',    'Mesero Demo',    'mesero'),
    ('55555555-5555-5555-5555-555555555555'::uuid, 'cocina@brasa-demo.test',    'Cocina Demo',    'cocina')
  ) as t(id, correo, nombre, rol)
  loop
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change, email_change_token_new)
    values ('00000000-0000-0000-0000-000000000000', v_u.id, 'authenticated', 'authenticated', v_u.correo,
      crypt('Demo12345!', gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '');
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, created_at, updated_at, last_sign_in_at)
    values (gen_random_uuid(), v_u.id, v_u.id,
      json_build_object('sub', v_u.id, 'email', v_u.correo, 'email_verified', true)::jsonb,
      'email', now(), now(), now());
    insert into perfiles (id, negocio_id, nombre, rol) values (v_u.id, v_neg, v_u.nombre, v_u.rol);
  end loop;
end $$;

-- ============================================================
-- S2: carta y horario ficticios (los del prototipo)
-- ============================================================
insert into partidas (negocio_id, nombre)
select '11111111-1111-1111-1111-111111111111', n from unnest(array['Frío', 'Parrilla', 'Caliente', 'Pastelería']) n;

insert into categorias_carta (negocio_id, nombre, orden)
values ('11111111-1111-1111-1111-111111111111', 'Entradas', 1),
       ('11111111-1111-1111-1111-111111111111', 'Principales', 2),
       ('11111111-1111-1111-1111-111111111111', 'Postres', 3);

insert into platos (negocio_id, categoria_id, partida_id, nombre, descripcion, precio, alergenos, imagen, orden, disponible)
select '11111111-1111-1111-1111-111111111111', c.id, p.id, v.nombre, v.descripcion, v.precio, v.alergenos, v.imagen, v.orden, v.disponible
from (values
  ('Entradas',    'Frío',       'Ceviche de corvina',               'Pesca del día, leche de tigre de ají',                 16.00, array['pescado'],          '/img/c2.webp', 1, false),
  ('Entradas',    'Frío',       'Tartar de res, yema curada',       'Res madurada, alcaparras, pan de masa madre',          14.00, array['huevo','gluten'],   null,           2, true),
  ('Entradas',    'Frío',       'Burrata y tomate de árbol',        'Tomate asado, albahaca, aceite de oliva',              13.00, array['lacteos'],          null,           3, true),
  ('Principales', 'Parrilla',   'Lomo a la brasa, humo de laurel',  'Res madurada, puré de papa chaucha, jugo reducido',    24.00, array[]::text[],           '/img/c1.webp', 1, true),
  ('Principales', 'Parrilla',   'Pulpo al carbón',                  'Papas al romero, alioli de ajo negro',                 22.00, array['moluscos','huevo'], null,           2, true),
  ('Principales', 'Caliente',   'Risotto de hongos andinos',        'Parmesano de dieciocho meses',                         18.00, array['lacteos'],          null,           3, true),
  ('Postres',     'Pastelería', 'Chocolate de Vinces, sal de río',  'Cacao nacional 70%, crema agria, cacao nibs',          11.00, array['lacteos','huevo'],  '/img/c3.webp', 1, true),
  ('Postres',     'Pastelería', 'Higos con queso de hoja',          'Miel de panela y nueces',                               9.00, array['lacteos','frutos_secos'], null,     2, true)
) as v(categoria, partida, nombre, descripcion, precio, alergenos, imagen, orden, disponible)
join categorias_carta c on c.nombre = v.categoria
join partidas p on p.nombre = v.partida;

-- Martes a domingo; viernes y sábado hasta más tarde. Lunes cerrado.
insert into horario_atencion (negocio_id, dia_semana, abre, cierra)
select '11111111-1111-1111-1111-111111111111', d, '12:00', case when d in (5, 6) then '23:00'::time else '22:00'::time end
from generate_series(0, 6) d where d <> 1;

-- ============================================================
-- S3: salón, mesas y reservas ficticias de hoy
-- ============================================================
insert into zonas (negocio_id, nombre, orden)
values ('11111111-1111-1111-1111-111111111111', 'Salón', 1),
       ('11111111-1111-1111-1111-111111111111', 'Terraza', 2);

insert into mesas (negocio_id, zona_id, codigo, puestos, forma, pos_x, pos_y)
select '11111111-1111-1111-1111-111111111111', z.id, v.codigo, v.puestos, v.forma, v.x, v.y
from (values
  ('Salón',   'M1',  2, 'cuadrada', 12, 18), ('Salón', 'M2',  2, 'cuadrada', 12, 50), ('Salón', 'M3', 2, 'cuadrada', 12, 82),
  ('Salón',   'M4',  4, 'redonda',  38, 22), ('Salón', 'M5',  4, 'redonda',  38, 62),
  ('Salón',   'M6',  4, 'redonda',  62, 22), ('Salón', 'M7',  6, 'cuadrada', 62, 62),
  ('Salón',   'M8',  8, 'cuadrada', 86, 42),
  ('Terraza', 'T1',  2, 'redonda',  20, 30), ('Terraza', 'T2', 4, 'redonda', 50, 30),
  ('Terraza', 'T3',  4, 'redonda',  80, 30), ('Terraza', 'T4', 6, 'cuadrada', 50, 72)
) as v(zona, codigo, puestos, forma, x, y)
join zonas z on z.nombre = v.zona;

-- Reservas de hoy (hora de Quito) para que el panel tenga algo que mostrar
insert into reservas (negocio_id, mesa_id, nombre, celular, personas, periodo, estado, nota, origen)
select '11111111-1111-1111-1111-111111111111', m.id, v.nombre, v.celular, v.personas,
       tstzrange(((now() at time zone 'America/Guayaquil')::date + v.hora) at time zone 'America/Guayaquil',
                 ((now() at time zone 'America/Guayaquil')::date + v.hora + interval '105 minutes') at time zone 'America/Guayaquil', '[)'),
       v.estado, v.nota, 'panel'
from (values
  ('M4', 'Cliente de ejemplo 1', '593990000001', 4, time '20:00', 'confirmada', null),
  ('M1', 'Cliente de ejemplo 2', '593990000002', 2, time '20:15', 'confirmada', 'Sin gluten (ejemplo)'),
  ('M7', 'Cliente de ejemplo 3', '593990000003', 6, time '20:30', 'pendiente',  null),
  ('T2', 'Cliente de ejemplo 4', '593990000004', 3, time '21:00', 'pendiente',  null),
  ('M8', 'Cliente de ejemplo 5', '593990000005', 7, time '21:30', 'confirmada', 'Cumpleaños (ejemplo)')
) as v(mesa, nombre, celular, personas, hora, estado, nota)
join mesas m on m.codigo = v.mesa;

-- S5: insumos y recetas de ejemplo (cantidades y costos ficticios)
insert into insumos (negocio_id, nombre, unidad, costo_unitario, stock, stock_minimo)
select '11111111-1111-1111-1111-111111111111', v.nombre, v.unidad, v.costo, v.stock, v.minimo
from (values
  ('Lomo de res',        'g',  0.022000, 6000, 1000),
  ('Pulpo',              'g',  0.028000, 3000,  500),
  ('Hongos andinos',     'g',  0.012000, 2500,  500),
  ('Arroz arborio',      'g',  0.005000, 4000,  800),
  ('Res para tartar',    'g',  0.020000, 2000,  500),
  ('Burrata',            'u',  3.500000,   12,    4),
  ('Tomate de árbol',    'g',  0.004000, 3000,  500),
  ('Chocolate de Vinces','g',  0.018000, 2000,  300),
  ('Higos',              'u',  0.600000,   30,   10),
  ('Queso de hoja',      'g',  0.010000, 1500,  300)
) as v(nombre, unidad, costo, stock, minimo);

insert into recetas (negocio_id, plato_id, insumo_id, cantidad)
select '11111111-1111-1111-1111-111111111111', p.id, i.id, v.cantidad
from (values
  ('Lomo a la brasa, humo de laurel', 'Lomo de res', 220),
  ('Pulpo al carbón',                 'Pulpo', 180),
  ('Risotto de hongos andinos',       'Hongos andinos', 120),
  ('Risotto de hongos andinos',       'Arroz arborio', 90),
  ('Tartar de res, yema curada',      'Res para tartar', 130),
  ('Burrata y tomate de árbol',       'Burrata', 1),
  ('Burrata y tomate de árbol',       'Tomate de árbol', 80),
  ('Chocolate de Vinces, sal de río', 'Chocolate de Vinces', 90),
  ('Higos con queso de hoja',         'Higos', 3),
  ('Higos con queso de hoja',         'Queso de hoja', 60)
) as v(plato, insumo, cantidad)
join platos p on p.nombre = v.plato
join insumos i on i.nombre = v.insumo;
