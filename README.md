# Brasa

Sistema web para restaurantes: **sitio público con carta y reservas**, **panel del servicio** (salón, comandas, carta e insumos) y **agente de WhatsApp**.

**Estado:** S0 a S5 hechas, S6 y S7 parciales (cimientos, acceso, sitio con carta, reservas con plano, comandas y cocina, cuenta e insumos, avisos de reserva): Next.js y Supabase local, prototipo visual en `docs/prototipo/` y agente de WhatsApp de prueba en `agente/` · **Actualizado:** 2026-12-24

![Portada de Brasa](docs/portada.jpg)

**Stack:** Next.js (App Router) · TypeScript · Tailwind · shadcn/ui · Supabase (PostgreSQL, RLS, Auth, Storage, Realtime, Edge Functions) · Vercel

## Contenido

[Qué resuelve](#qué-resuelve) · [Pilares](#pilares) · [Diseño](#diseño) · [Arquitectura](#arquitectura) · [Tecnologías](#tecnologías) · [Módulos](#módulos) · [Roles](#roles) · [Modelo de datos](#modelo-de-datos) · [Seguridad](#seguridad-y-datos-personales) · [Costos](#ambientes-y-costos) · [Plan](#plan-de-construcción)

**En archivos aparte**

- [Base de datos](docs/BASE-DE-DATOS.md): tablas, reglas, permisos y funciones
- [Decisiones](docs/DECISIONES.md): qué se propone, por qué y qué falta preguntar
- [Seguridad](docs/SEGURIDAD.md): aislamiento, auditoría, respaldos e incidentes
- [Cumplimiento](docs/CUMPLIMIENTO.md): datos personales, obligaciones y lista previa a la primera venta
- [Manual de uso](docs/MANUAL.md): qué hace cada rol y cómo operar el sistema
- [IA](docs/IA.md): qué puede hacer un modelo, qué no y qué exige activarlo
- [Contrato, borrador](docs/legal/CONTRATO-BORRADOR.md): para revisar con un abogado
- [CLAUDE.md](CLAUDE.md): reglas para trabajar en este repositorio
- [Agente de WhatsApp](agente/README.md): versión de prueba que ya funciona, sin IA
- [Prototipo](docs/PROTOTIPO.md): cómo abrirlo, manual de uso y créditos

**Alcance sin definir.** Puede venderse como página web, como web con agente de WhatsApp o como sistema con panel. Este README describe el alcance completo; los [niveles](docs/CUMPLIMIENTO.md) indican qué cambia.

## Qué resuelve

Las reservas llegan por varios lados, la cocina recibe papeles y nadie sabe qué plato dejó de ser rentable.

**La regla que no se puede romper:** una mesa no se reserva dos veces en el mismo turno, y un plato agotado no se puede pedir.

## Pilares

1. **Tiempo real de verdad.** Salón y cocina ven lo mismo en el mismo segundo.
2. **La cocina sigue aunque falle internet.** Hace falta un plan sin conexión antes de reemplazar el papel.
3. **La receta manda.** De ella salen el costo, el descuento de insumos y el aviso de agotado.
4. **Listo para más de un cliente.** Toda tabla de negocio lleva `negocio_id`. Aunque se empiece con un solo restaurante, queda listo para vender el mismo sistema a otro.
5. **Nada se borra.** Los registros se desactivan o se anulan con motivo. La excepción es el derecho de eliminación de datos personales, que se anonimizan.

## Diseño

> El prototipo es la referencia visual. Esta sección describe cómo es hoy y se actualiza cuando algo cambie. Si no coinciden, manda lo que diga el [registro de cambios](#registro-de-cambios-de-diseño); si el cambio no está anotado, manda el prototipo.

![Animación de la portada de Brasa](docs/pantallas/animacion.gif)

El GIF va a 5 cuadros por segundo para que pese poco; en el prototipo el movimiento es fluido.

**Estilo:** Oscuro cinematográfico con dorado. Una sala a media luz. El dorado es la llama y se reserva para lo que se toca o se cobra.

**Frase de portada:** La mesa está **lista.**

### Color

![Paleta de Brasa](docs/pantallas/paleta.svg)

| Nombre | Valor | Dónde se usa |
|---|---|---|
| `fondo` | `#15100F` | Fondo general, vino casi negro |
| `superficie` | `#201618` | Secciones y tarjetas |
| `superficie-2` | `#2C1E1F` | Elemento activo o bajo el cursor |
| `tinta` | `#F6EDE2` | Texto |
| `tinta-suave` | `#BCA794` | Texto secundario |
| `línea` | `#3A2A28` | Separadores |
| `borde-control` | `#7A6155` | Bordes de campos y botones |
| `acento` | `#D9A441` | Dorado: botón principal, cifras y foco |
| `texto-en-acento` | `#1B1206` | Texto sobre el dorado |
| `acento-2` | `#C14B3C` | Rojo brasa: mesa ocupada y detalles |

Contraste calculado con la fórmula de WCAG 2.2:

| Uso | Colores | Contraste | Resultado |
|---|---|---|---|
| Texto | `#F6EDE2` sobre `#15100F` | 16,2:1 | Cumple para texto |
| Texto secundario | `#BCA794` sobre `#15100F` | 8,1:1 | Cumple para texto |
| Botón principal | `#1B1206` sobre `#D9A441` | 8,2:1 | Cumple para texto |
| Acento | `#D9A441` sobre `#15100F` | 8,3:1 | Cumple para texto |
| Acento 2 | `#C14B3C` sobre `#15100F` | 3,8:1 | Texto grande y detalles, no párrafos |
| Borde de control | `#7A6155` sobre `#15100F` | 3,2:1 | Cumple para controles |

### Tipografía

| Uso | Familia | Peso | Medida |
|---|---|---|---|
| Título de portada | Inter | 300, con la palabra clave en 700 | `clamp(2.6rem, 7.4vw, 6.3rem)`, interlineado 1.02, espaciado −0.035em |
| Títulos interiores y logotipo | Playfair Display | 400 y 500 | h1 `clamp(2.75rem, 6vw, 5rem)` · h2 `clamp(2rem, 4vw, 3.25rem)`, interlineado 1.1, espaciado −0.018em |
| Texto, tablas y formularios | Inter | 400 y 500 | `1.0625rem`, interlineado 1.7; tablas `0.9375rem` |

En el sistema se cargan con `next/font`, sin pedirlas a Google desde el navegador.

### Formas y espacios

| Elemento | Valor |
|---|---|
| Radio de botones, cajas y campos | 2 px |
| Radio en la portada | Tarjeta de 20 px |
| Botón de portada | Píldora, `999px` |
| Espacio entre secciones | `clamp(72px, 10vw, 180px)` |
| Retícula | 12 columnas, 24 px de separación |
| Menú | 76 px de alto; transparente sobre la foto y con fondo al bajar |
| Bordes | Líneas de 1 px; sin sombras dentro del sitio y del panel |
| Cortes de pantalla | 1180, 980, 860, 640 y 520 px |

### Portada

El chef termina un plato y la salsa cae de la cuchara. Título arriba a la izquierda. A la derecha, tarjeta de cristal **Mesa en el salón** con hora, personas y zona: cada fila cambia al tocarla.

Tarjeta de cristal: degradado blanco de 20 % a 5 % sobre `rgba(14, 10, 7, 0.38)`, desenfoque de 22 px con saturación 1.6, borde blanco al 30 % y sombra `0 26px 60px`. Mide 268 px de ancho. Solo se usa sobre fotos.

### Pantallas

**Sitio público**

| | |
|---|---|
| ![La carta de Brasa](docs/pantallas/02-carta.jpg)<br/>**La carta.** Pocos platos, con foto y precio | ![Recorrido de Brasa](docs/pantallas/03-recorrido.jpg)<br/>**Recorrido.** Una mesa se sirve plato por plato |
| ![Reserva de Brasa](docs/pantallas/04-reserva.jpg)<br/>**Reserva.** Personas, hora y datos en tres pasos |  |

**Panel de gestión**

| | |
|---|---|
| ![Servicio de hoy de Brasa](docs/pantallas/05-panel-dash.jpg)<br/>**Servicio de hoy.** Indicadores, mesas y alertas | ![Reservas de Brasa](docs/pantallas/06-panel-res.jpg)<br/>**Reservas.** Hora, mesa, estado y nota |
| ![Plano del salón de Brasa](docs/pantallas/07-panel-plano.jpg)<br/>**Plano del salón.** Cada mesa cambia de estado al tocarla | ![Comandas de Brasa](docs/pantallas/08-panel-kds.jpg)<br/>**Comandas.** Tiempo y platos por mesa |
| ![Carta y costeo de Brasa](docs/pantallas/09-panel-carta.jpg)<br/>**Carta y costeo.** Precio, costo y agotado | ![Insumos de Brasa](docs/pantallas/10-panel-inv.jpg)<br/>**Insumos.** Lote, nivel y proveedor |

El **recorrido** tiene cinco actos que avanzan con el desplazamiento: La reserva → Se sientan → La comanda → El fuego → La cuenta. Una cifra a la izquierda cambia con cada acto.

### Componentes

| Componente | Cómo es |
|---|---|
| **Menú** | Logotipo a la izquierda, enlaces al centro e interruptor **Sitio / Panel** a la derecha |
| **Botón principal y secundario** | Relleno sólido y solo borde; `0.875rem`, espaciado 0.08em, 16 × 32 px de relleno |
| **Indicador** | Rótulo pequeño en mayúsculas, cifra en Playfair Display y nota debajo; separados por líneas |
| **Tabla** | Encabezado de `0.625rem` en mayúsculas con espaciado 0.16em; filas con línea inferior |
| **Estado** | Glifo y texto juntos, nunca solo color |
| **Panel lateral** | Entra desde la derecha en 0,5 s, hasta 460 px de ancho, con acciones al pie |
| **Menú del panel** | Columna fija a la izquierda, agrupada por área y con contadores |
| **Fondo** | Dibujo lineal del rubro muy tenue detrás del contenido |
| **Plano del salón** | Mesas redondas y cuadradas; libre, reservada u ocupada, con glifo y color |
| **Tarjeta de comanda** | Mesa, minutos y platos por partida; el borde avisa si se retrasa |
| **Interruptor de agotado** | Quita el plato de la carta pública |

### Movimiento

| Qué se mueve | Cuándo | Cómo | Técnica |
|---|---|---|---|
| **Video de entrada** | Al abrir | Unos 3,8 s: ingredientes a la sartén, llamarada y plato; texto «Primero, el fuego.»; se puede saltar | MP4 y WebM · `js/entrada.js` |
| **Salsa** | Ciclo de 13 s | Cae durante 9,2 s, baña la comida y termina en gotas | Canvas y `img/salsa.webp` · `js/portada-animada.js` |
| **Vapor** | Siempre | Sube desde el plato | Canvas |
| **Cámara** | Al terminar la entrada | Se abre desde la cuchara en 3,4 s | CSS |
| **Título de portada** | Al cargar | Cada línea sube desde abajo en 1,05 s, con 0,16 s entre líneas | CSS |
| **Tarjeta o barra de portada** | Al cargar | Sube 22 px y aparece en 1 s, a los 1,25 s | CSS |
| **Foto de portada** | Al cargar | Acercamiento lento durante 22 s, una sola vez | CSS |
| **Títulos de sección** | Al llegar a ellos | Suben palabra por palabra, con 42 ms entre palabras | JS + CSS |
| **Recorrido** | Al desplazarse | La ilustración SVG avanza con el dedo o la rueda, sin tiempo fijo | JS + SVG |
| **Desplazamiento** | Siempre | Suave, con inercia | Lenis |
| **Botones y enlaces** | Al pasar el cursor | Cambio de fondo u opacidad en 0,3 s; el de portada sube 2 px | CSS |

- **Curva:** `cubic-bezier(.22, 1, .36, 1)`: arranca rápido y frena suave.
- **Movimiento reducido:** sin video de entrada; plato servido y sin movimiento.
- **Rendimiento:** la animación de la portada se detiene cuando sale de la pantalla.

### Agente de WhatsApp

| | |
|---|---|
| ![Brasa en celular](docs/pantallas/celular-portada.jpg) | ![Agente de WhatsApp de Brasa en celular](docs/pantallas/celular-whatsapp.jpg) |

- **Posición:** abajo a la derecha. No oscurece ni tapa la página; el mismo botón abre y cierra.
- **Botón:** círculo de 54 px, verde `#25D366`.
- **Ventana:** 304 × 448 px como máximo, radio de 18 px; en celular, 276 px de ancho.
- **Verde de WhatsApp** `#008069` en la cabecera y en los mensajes de la persona, con texto blanco.
- **Colores de la marca** en el resto: fondo `#1B1413`, texto `#F6EDE2`, mensajes del agente `#2C2120` y avisos urgentes `#A23C2F`.
- **Contenido:** menú con opciones y chat con respuestas por palabras clave.

### Celular y accesibilidad

- Se usa completo en celular: las columnas pasan a una y las tablas se desplazan dentro de su caja.
- Todo se maneja con teclado, con foco visible.
- Ningún estado depende solo del color: lleva texto o glifo.
- Las animaciones decorativas no se anuncian a los lectores de pantalla.

### Cómo pasa el diseño al sistema

Estos son los valores del prototipo con los nombres que usa shadcn/ui. Van en `src/app/globals.css`:

```css
:root {
  --background: #15100F;
  --foreground: #F6EDE2;
  --card: #15100F;
  --card-foreground: #F6EDE2;
  --popover: #15100F;
  --popover-foreground: #F6EDE2;
  --primary: #D9A441;
  --primary-foreground: #1B1206;
  --secondary: #201618;
  --secondary-foreground: #F6EDE2;
  --muted: #2C1E1F;
  --muted-foreground: #BCA794;
  --accent: #201618;
  --accent-foreground: #F6EDE2;
  --border: #3A2A28;
  --input: #7A6155;
  --ring: #D9A441;
  --radius: 2px;

  /* propios de la marca */
  --marca-acento-2: #C14B3C;
}
```

- Cada componente usa estas variables; ningún color se escribe suelto. Así, cambiar un tono es cambiar una línea.
- Las animaciones en Canvas o WebGL se reutilizan como componentes de cliente que cargan después del texto. Lenis se conserva para el desplazamiento suave.
- El panel no lleva animaciones de portada: ahí importa trabajar rápido.

### Qué se mantiene y qué puede cambiar

**Se mantiene**
- La palabra clave destacada del título y su entrada por líneas.
- Playfair Display para títulos interiores e Inter para lo demás.
- Radios de 2 px dentro del sitio y del panel; formas redondeadas solo en la portada y en WhatsApp.
- Mucho aire, líneas finas y sin sombras en tablas y cajas.
- El fuego de la entrada y la salsa que cae: son la firma de este diseño.
- Dorado solo en acciones y cifras; si está en todo, deja de guiar.

**Puede cambiar**
- Fotos, textos, precios y datos de ejemplo: hoy son ficticios.
- Nombre, logotipo y color de acento, cuando exista una marca real.
- Orden de las secciones y cantidad de módulos visibles, según lo que contrate el cliente.
- Las tablas en celular: pueden pasar a tarjetas si las pruebas con usuarios lo piden.

### Registro de cambios de diseño

Cada cambio se anota aquí, con su captura actualizada en `docs/pantallas/`.

| Fecha | Cambio | Motivo |
|---|---|---|
| 2026-12-24 | Se documenta el diseño del prototipo | Punto de partida |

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
| Estilos | Tailwind CSS + shadcn/ui | Los valores del [diseño](#cómo-pasa-el-diseño-al-sistema) pasan a variables del tema |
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

**Inteligencia artificial:** apagada por defecto. Se activa por escrito, después de evaluar riesgos.

El detalle está en [Seguridad](docs/SEGURIDAD.md), [Cumplimiento](docs/CUMPLIMIENTO.md) e [IA](docs/IA.md). Es una guía técnica, no asesoría legal.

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

**S0 empezó el 2026-12-24** por pedido de Anthony; el avance está en [Estado](docs/ESTADO.md). Las fases S1 en adelante esperan a que Anthony lo decida o un cliente confirme, y antes se revisan las preguntas de [Decisiones](docs/DECISIONES.md). Hasta entonces solo se usan datos ficticios.

**Fuera de la versión 1:** facturación electrónica, pagos en línea y aplicación móvil nativa.

## Ver el prototipo

```bash
cd docs/prototipo
python -m http.server 8000
```

Abre `http://localhost:8000`.

## Levantar el sistema en local

Necesita Node 24 y Docker Desktop abierto.

```bash
npm install
cp .env.example .env.local      # pega la anon key que muestra el paso siguiente
npx supabase start              # base local: API en :55221, Studio en :55223
npx supabase db reset           # migraciones y datos ficticios
npm run tipos:bd                # regenera src/types/database.ts
npm run dev                     # http://localhost:3003
npm run test:bd                 # pruebas de permisos y RLS
```

Cada prototipo usa puertos propios, así que pueden correr a la vez sin chocar con GymOS. El manual de uso está en [Prototipo](docs/PROTOTIPO.md).

---

Proyecto privado de Anthony L.
