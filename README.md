# Brasa · Restaurantes

Sitio y panel para un restaurante: carta, reserva de mesa, comandas de cocina y plano del salón.

![Portada de Brasa](docs/portada.jpg)

> Prototipo de demostración. La marca, las personas, los precios y las cifras son ficticios, y nada se guarda en un servidor.

## Cómo abrirlo

No necesita instalación ni compilación. Desde la carpeta del proyecto:

```bash
python -m http.server 8000
```

Luego abre `http://localhost:8000`. También funciona con la extensión Live Server de VS Code. Evita abrir `index.html` con doble clic: algunas animaciones necesitan un servidor para cargar las fotos.

## Manual de uso

- **Cambiar de vista:** botón **Sitio / Panel**, arriba a la derecha.
- **Agente de WhatsApp:** botón verde abajo a la derecha. Abre un menú y un chat con respuestas preparadas; también responde a palabras clave.
- **Animación:** Video de entrada de unos 4 segundos: ingredientes a la sartén, llamarada y plato listo.
- **Animación:** En la portada la salsa cae de la cuchara del chef, corre por el plato y sube vapor.
- **Movimiento reducido:** si el equipo tiene activada esa opción de accesibilidad, las animaciones se reducen o se omiten.

## Manual técnico

HTML, CSS y JavaScript sin framework, con [Lenis](https://github.com/darkroomengineering/lenis) para el desplazamiento suave. Las tipografías se cargan desde Google Fonts.

```text
index.html                 Estructura de la página
css/estilos.css            Estilos
js/agente-whatsapp.js      Menú y conversación de demostración del agente de WhatsApp
js/app.js                  Lógica del sitio y del panel, con los datos de ejemplo
js/entrada.js              Video o animación de entrada y botón para saltarla
js/movimiento.js           Efectos al desplazarse por la página
js/portada-animada.js      Animación de la portada
js/portada-opciones.js     Opciones que cambian en la tarjeta de la portada
img/                       Fotos y videos
docs/                      Capturas para este README
```

### Conectar el número de WhatsApp

Al final de `js/agente-whatsapp.js` está la configuración del negocio. Agrega `tel` con el código del país y sin el signo `+`:

```js
window.WA = agenteWA({ marca: 'Brasa', tel: '593XXXXXXXXX', /* … */ });
```

Mientras `tel` falte, el botón abre WhatsApp con el mensaje escrito y la persona elige el chat.

## Qué falta para usarlo con un cliente real

- Servidor y base de datos para guardar reservas, clientes y usuarios.
- Inicio de sesión y permisos para el panel, que hoy es visible para cualquiera.
- Conexión con la API de WhatsApp Business para que el agente responda de verdad.
- Política de privacidad conforme a la Ley Orgánica de Protección de Datos Personales de Ecuador.
- Fotos, precios, horarios y textos del negocio.

## Imágenes

Falta confirmar la licencia de las fotos. Los videos de entrada son un montaje de clips de Pexels. Confírmalas o reemplázalas antes de publicar el sitio.
