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
