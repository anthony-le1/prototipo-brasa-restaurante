# Agente de WhatsApp de prueba

Menú, reservas y palabras clave de Brasa, sin IA y sin instalar paquetes. Solo necesita **Node 22 o superior**.

> Para pruebas con datos ficticios. Las reservas viven en memoria y se borran al reiniciar.

## 1. Probar sin Meta

```bash
cd agente
npm run chat
npm test
```

`npm run chat` abre una conversación en la terminal. Puedes responder con el número de la opción.

## 2. Probar con WhatsApp real

No hace falta un chip: Meta da un **número de prueba** que hace de negocio, y tu WhatsApp hace de cliente.

**En Meta**

1. Entra a [Meta for Developers](https://developers.facebook.com/documentation/business-messaging/whatsapp/get-started) y crea una app con WhatsApp.
2. En **Configuración de la API**, genera el token y copia el **identificador del número de teléfono** (no es el teléfono).
3. En ese mismo lugar, agrega tu WhatsApp como destinatario. Se permiten hasta 5.
4. En **Configuración de la app > Básica**, copia la **clave secreta**.

**En tu computadora**

5. Copia `.env.example` como `.env` y complétalo. `VERIFY_TOKEN` lo inventas tú: usa una frase larga.
6. Enciende el agente:

```bash
npm run dev
```

7. En otra terminal, abre un túnel para que Meta llegue a tu equipo. Con [Cloudflare Tunnel](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/):

```bash
cloudflared tunnel --url http://localhost:3000
```

**De vuelta en Meta**

8. En la configuración del webhook, pega la dirección del túnel terminada en `/webhook` y tu `VERIFY_TOKEN`. Guarda.
9. Suscríbete al campo **messages**.
10. Desde tu WhatsApp, escribe «hola» al número de prueba.

La dirección del túnel cambia cada vez que lo abres: hay que actualizarla en Meta.

## Si algo falla

| Qué ves | Qué revisar |
|---|---|
| Meta no valida el webhook | El agente y el túnel están encendidos, la dirección termina en `/webhook` y el `VERIFY_TOKEN` es idéntico |
| `firma inválida` | `APP_SECRET` corresponde a otra app |
| `error 190` | El token venció. El temporal dura poco; genera otro |
| `error 131030` | Tu número no está en la lista de destinatarios |
| No llega nada | Falta suscribirse a **messages**, o Meta pide publicar la app para recibir mensajes reales |

## Qué hace

- Ofrece solo días abiertos, horas que no han pasado y zonas con cupo.
- Pide confirmación y vuelve a revisar el cupo antes de reservar.
- Si alguien menciona una alergia o pide una persona, avisa y **deja de responder** hasta que escriban `menú`.
- Entiende `cancelar`, `baja` y `alta`.
- Si completas `AVISO_NEGOCIO`, ese número recibe cada reserva. También debe estar en los destinatarios y haber escrito antes al número de prueba.

## Seguridad

- Verifica la firma de Meta antes de leer el mensaje.
- Ignora mensajes repetidos, de otros números y ráfagas de más de 20 por minuto.
- La consola no muestra teléfonos ni textos.
- Nunca subas `.env`. Si una clave se filtra, cámbiala en Meta ese mismo día.

## Usarlo en otro negocio

Copia la carpeta `agente/`, duplica `negocios/brasa.js` con otro nombre, cambia textos, horarios y cupos, y pon ese nombre en `NEGOCIO`. El resto del código no se toca.

| Archivo | Para qué |
|---|---|
| `negocios/brasa.js` | Lo propio del negocio |
| `src/agente.js` | Conversación; no depende de Meta |
| `src/reservas.js` | Cupos en memoria |
| `src/whatsapp.js` | Firma, lectura y envío |
| `src/servidor.js` | Webhook |
| `src/consola.js` | Chat en la terminal |

## Antes de usarlo con un cliente

- [ ] Guardar reservas y bajas en una base de datos.
- [ ] Token permanente de un usuario del sistema, no el temporal.
- [ ] Cuenta de Meta y número a nombre del negocio.
- [ ] Alojamiento estable en lugar del túnel.
- [ ] Revisar el nivel 2 en [Cumplimiento](../docs/CUMPLIMIENTO.md).
