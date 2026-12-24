# Brasa

Sistema web para restaurantes: **sitio público con carta y reservas**, **panel del servicio** (salón, comandas, carta e insumos) y **agente de WhatsApp**.

**Estado:** prototipo visual terminado · sistema en diseño, todavía sin construir · **Actualizado:** 2026-12-24

![Portada de Brasa](docs/portada.jpg)

**Stack:** Next.js (App Router) · TypeScript · Tailwind · shadcn/ui · Supabase (PostgreSQL, RLS, Auth, Storage, Realtime, Edge Functions) · Vercel

## Documentación

- [Base de datos](docs/BASE-DE-DATOS.md): tablas, reglas, permisos y funciones
- [Decisiones](docs/DECISIONES.md): qué se propone, por qué y qué falta preguntar
- [Prototipo](docs/PROTOTIPO.md): cómo abrirlo, manual de uso y créditos

## Qué resuelve

Las reservas llegan por varios lados, la cocina recibe papeles y nadie sabe qué plato dejó de ser rentable.

**La regla que no se puede romper:** una mesa no se reserva dos veces en el mismo turno, y un plato agotado no se puede pedir.

## Pilares

1. **Tiempo real de verdad.** Salón y cocina ven lo mismo en el mismo segundo.
2. **La cocina sigue aunque falle internet.** Hace falta un plan sin conexión antes de reemplazar el papel.
3. **La receta manda.** De ella salen el costo, el descuento de insumos y el aviso de agotado.
4. **Listo para más de un cliente.** Toda tabla de negocio lleva `negocio_id`. Aunque se empiece con un solo restaurante, queda listo para vender el mismo sistema a otro.
5. **Nada se borra.** Los registros se desactivan o se anulan con motivo. La excepción es el derecho de eliminación de datos personales, que se anonimizan.

## Arquitectura

```mermaid
flowchart LR
  subgraph Personas
    P0["Comensal"]
    U0["Anfitrión"]
    U1["Mesero"]
    U2["Cocina"]
    U3["Gerencia"]
    W["Usuario de WhatsApp"]
  end
  subgraph Vercel["Vercel · Next.js"]
    SITIO["Sitio público<br/>Server Components"]
    PROXY["proxy.ts<br/>sesión y CSP"]
    PANEL["Panel privado<br/>TanStack Query"]
  end
  subgraph Supabase
    AUTH["Auth<br/>sesión y dos pasos"]
    DB[("PostgreSQL<br/>RLS, vistas web_*, funciones")]
    ST["Storage"]
    RTM["Realtime"]
    EFC["Edge Function<br/>solicitudes-web"]
    EFW["Edge Function<br/>whatsapp-webhook"]
    EFN["Edge Function<br/>enviar-avisos"]
    CRON["pg_cron"]
  end
  subgraph Terceros
    META["WhatsApp Cloud API"]
    RES["Resend"]
    TS["Turnstile"]
  end
  P0 --> SITIO
  U0 --> PROXY
  U1 --> PROXY
  U2 --> PROXY
  U3 --> PROXY
  W --> META --> EFW --> DB
  EFW --> META
  SITIO -->|solo vistas web_*| DB
  SITIO --> EFC --> DB
  EFC -->|verifica| TS
  PROXY --> PANEL
  PANEL --> AUTH
  PANEL -->|RLS y funciones| DB
  PANEL --> ST
  DB --> RTM --> PANEL
  CRON --> EFN
  DB --> EFN
  EFN --> META
  EFN --> RES
```

### Cómo se conecta cada pieza

| De | A | Por dónde | Protección |
|---|---|---|---|
| Sitio público | PostgreSQL | Vistas `web_*`, solo lectura | Sin costos ni datos personales |
| Sitio público | Edge Function `solicitudes-web` | Server Action: reservas, contactos y enlaces seguros | Turnstile, límite por IP y tokens que vencen |
| Panel | PostgreSQL | `supabase-js` con la sesión del usuario | RLS por negocio y por rol |
| Panel | Funciones SQL | `rpc()` | Validan rol, reglas y dejan auditoría |
| PostgreSQL | Panel | Realtime | Respeta las mismas políticas RLS |
| WhatsApp | Edge Function `whatsapp-webhook` | Webhook de Meta | Firma HMAC verificada |
| PostgreSQL | Edge Function `enviar-avisos` | Cola en tabla y `pg_cron` | Secreto en Vault; un aviso no se envía dos veces |
| GitHub | Vercel y Supabase | Integración continua | Migraciones versionadas; nada a mano en producción |

**Supabase Realtime** es parte central: `comandas`, `comanda_items` y `mesas` se transmiten a la pantalla de cocina y al plano. Si se corta la conexión, la pantalla avisa y vuelve a pedir el estado completo al reconectar.

### Flujo principal

```mermaid
sequenceDiagram
  actor A as Mesero
  participant N as Next.js
  participant B as PostgreSQL
  participant E as Supabase Realtime
  participant C as Pantalla de cocina
  A->>N: envía la comanda
  N->>N: valida los datos con Zod
  N->>B: enviar_comanda()
  B->>B: revisa permisos y reglas
  alt No cumple la regla
    B-->>N: error controlado
    N-->>A: explica qué pasó y ofrece otra opción
  else Todo correcto
    B-->>N: resultado
    Note over B: guarda y audita
    B->>E: comanda nueva
    E->>C: aparece en su partida
  end
  Note over A,C: cada partida ve sus platos · la comanda sale completa
```

## Tecnologías

| Necesidad | Herramienta | Por qué |
|---|---|---|
| Sitio y panel | Next.js + TypeScript | Un solo lenguaje, buen SEO y vista previa al compartir por WhatsApp |
| Estilos | Tailwind CSS + shadcn/ui | Los colores del prototipo pasan a variables del tema |
| Datos en el panel | supabase-js + TanStack Query | Caché, reintentos y estados de carga |
| Formularios | React Hook Form + Zod | La misma validación en el navegador y en el servidor |
| Base de datos | PostgreSQL en Supabase | Permisos por fila y restricciones que impiden cruces |
| Archivos | Supabase Storage | Buckets públicos y privados con enlaces temporales |
| Tareas | pg_cron + Edge Functions | Avisos y limpieza sin un servidor propio |
| Correo | Resend | Avisos y recuperación de contraseña |
| WhatsApp | WhatsApp Business Cloud API | Canal oficial; menú y palabras clave, sin IA al inicio |
| Pruebas | Node test, pgTAP y Playwright | Cálculos, permisos y flujos completos |

Se usan las mismas versiones mayores que GymOS para compartir código y no mantener dos formas de hacer lo mismo.

### Qué se reutiliza de GymOS

- Migración base: perfiles, permisos por rol, auditoría, consentimientos y límites de peticiones.
- `src/proxy.ts`: sesión, cabeceras y CSP con nonce.
- Acceso: bloqueo tras 3 intentos, dos pasos (TOTP) y recuperación de contraseña.
- Formulario de contacto con Turnstile y consentimiento.
- Agente de WhatsApp: `supabase/functions/_shared/agente.ts` y el webhook con firma verificada.
- Integración continua: lint, formato, tipos, build y auditoría de dependencias.

## Módulos

| Módulo | Qué hace | Fase |
|---|---|---|
| Reservas | Mesas, turnos, zonas y confirmación | MVP |
| Plano del salón | Libre, reservada, ocupada o cuenta pedida | MVP |
| Comandas y cocina | Pantalla por partida con cronómetro | MVP |
| Carta | Precios, alérgenos y platos agotados | MVP |
| Cuenta de la mesa | Total, forma de pago y cierre | MVP |
| Recetas e insumos | Costeo y descuento de stock | Fase 2 |
| Pedido con QR | La carta en la mesa | Fase 2 |
| Salón 3D | Elegir mesa viendo la vista | Futuro |

## Roles

| Rol | Alcance |
|---|---|
| **Comensal** | Ve la carta y reserva, sin cuenta. |
| **Anfitrión** | Reservas y plano del salón. |
| **Mesero** | Abre mesas, toma comandas y pide la cuenta. |
| **Cocina** | Ve y marca platos de su partida. No ve precios ni reservas. |
| **Gerencia** | Carta, costos, insumos, anulaciones, usuarios y reportes. |

## Modelo de datos

```mermaid
erDiagram
  negocios ||--o{ zonas : organiza
  zonas ||--|{ mesas : agrupa
  mesas ||--o{ reservas : recibe
  mesas ||--o{ servicios_mesa : abre
  reservas ||--o| servicios_mesa : ocupa
  servicios_mesa ||--o{ comandas : pide
  comandas ||--|{ comanda_items : detalla
  platos ||--o{ comanda_items : elige
  partidas ||--o{ platos : prepara
  categorias_carta ||--o{ platos : ordena
  servicios_mesa ||--o{ pagos_mesa : cobra
  platos ||--o{ recetas : usa
  insumos ||--o{ recetas : compone
  insumos ||--o{ movimientos_insumo : descuenta
```

Las tablas comunes (perfiles, auditoría, consentimientos y conversaciones) y el detalle de campos están en [Base de datos](docs/BASE-DE-DATOS.md).

### Estados de `comandas`

```mermaid
stateDiagram-v2
  [*] --> enviada
  enviada --> en_preparacion
  en_preparacion --> lista : todos los platos listos
  lista --> servida
  enviada --> anulada : gerencia, con motivo
  servida --> [*]
```

## Seguridad y datos personales

**Acceso**
- Tres capas: `proxy.ts`, verificación en el servidor y RLS.
- Sin registro público: los usuarios entran por invitación. Bloqueo de 15 minutos tras 3 intentos y dos pasos para gerencia.
- Los secretos viven en Vercel y en Supabase, nunca en el repositorio ni en el navegador.

**Datos personales**
- Una alergia escrita en la reserva es **dato de salud**: se pide solo si hace falta y se borra al terminar el servicio.
- El agente **no confirma** que un plato sea seguro para una alergia: siempre deriva al equipo.
- Las anulaciones piden motivo y quedan en auditoría.
- Consentimiento separado por finalidad y sin marcar por defecto, según la Ley Orgánica de Protección de Datos Personales.

Esto es una guía técnica, no asesoría legal.

## Ambientes y costos

| Servicio | Al inicio | Con cliente |
|---|---|---|
| Vercel | Hobby, solo para demostraciones | Pro, porque Hobby no admite uso comercial |
| Supabase | Local con Docker; nube gratis para la demo | Pro, desde $25 al mes |
| Resend | Plan gratuito | Según volumen |
| WhatsApp | Número de prueba de Meta | Meta cobra por mensaje; lo paga el restaurante |
| Dominio | Subdominio de Vercel | A nombre del restaurante |

- **Supabase gratis permite 2 proyectos activos por cuenta y pausa los que pasan una semana sin uso.** Por eso se desarrolla en local y solo se sube a la nube el que se va a mostrar o vender. [Precios](https://supabase.com/pricing)
- **Desde el 1 de octubre de 2026, Meta también cobra las respuestas dentro de la ventana de 24 horas.** El agente debe responder en pocos mensajes y hay que incluir ese costo en la propuesta. [Precios de WhatsApp](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing)

Precios revisados el 2026-12-24; confírmalos antes de cotizar.

## Estructura prevista

```text
src/
  app/(sitio)/            Sitio público
  app/panel/(privado)/    Panel, una carpeta por módulo
  components/             Interfaz compartida
  lib/                    Validaciones, fechas, dinero y clientes de Supabase
  proxy.ts                Sesión y cabeceras
supabase/
  migrations/             Cambios de la base, versionados
  functions/              solicitudes-web · whatsapp-webhook · enviar-avisos
  tests/                  Pruebas de permisos y reglas
docs/                     Esta documentación
```

Hoy la raíz contiene el prototipo. En la S0 se mueve a `docs/prototipo/` y queda como guía visual, igual que en GymOS.

## Plan de construcción

| Fase | Entrega | Se da por terminada cuando |
|---|---|---|
| S0 · Cimientos | Next.js, Supabase local, migración base, CI y cabeceras de seguridad | El proyecto compila y las políticas RLS pasan sus pruebas |
| S1 · Acceso | Login, dos pasos, roles, invitación de usuarios y auditoría | Un rol sin permiso no entra ni por la API |
| S2 · Sitio y carta | Carta, precios, horario y platos agotados | Un plato agotado desaparece de la web |
| S3 · Reservas y salón | Turnos, plano y confirmación | La misma mesa no se reserva dos veces |
| S4 · Comandas y cocina | Pantalla por partida en vivo, prueba sin conexión | La comanda llega en menos de 1 segundo en la red local |
| S5 · Cuenta e insumos | Cobro, recetas y stock | El costo del plato sale de la receta |
| S6 · WhatsApp y avisos | Agente, confirmación y cancelación | Una cancelación libera la mesa |
| S7 · Cierre | Pruebas completas, OWASP ZAP, accesibilidad, respaldo y manuales | Restaurar un respaldo funciona |

Las fechas se definen cuando un cliente confirme. Hasta entonces solo se usan datos ficticios.

**Fuera de la versión 1:** facturación electrónica, pagos en línea y aplicación móvil nativa.

## Ver el prototipo

```bash
python -m http.server 8000
```

Abre `http://localhost:8000`. El manual de uso está en [Prototipo](docs/PROTOTIPO.md).

---

Proyecto privado de Anthony L.
