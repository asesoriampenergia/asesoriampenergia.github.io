# Plantilla del meme de los viernes: "¿Qué pasa si…? → Prefiero no saberlo → factura"

Aprobada por el usuario el 7/12/2026 (sustituye a las plantillas anteriores). Ejemplo: ejemplo.mp4 (16,5 s, 1080×1920, sin audio).

Guion del usuario (estructura fija):
1. 0–6,5 s, el gancho: pregunta "¿Qué pasa si…?" en texto blanco con borde negro (ejemplo: "¿Qué pasa si cae un rayo en tu casa?"). Escena animada de tormenta con lluvia, relámpagos y un rayo que va bajando poco a poco hacia la casa, barra de progreso abajo y cámara que se acerca. Sin logo ni colores de marca.
2. 6,5–7,1 s: justo antes del impacto, la escena se congela, se desenfoca y se oscurece (sin cortes secos). La pregunta se desvanece.
3. 7,0–9,3 s: "Prefiero no saberlo…" grande en el centro.
4. 9,2–11,5 s: "Lo que sí sé es qué pasa si no reviso mi factura de luz a tiempo:" y, al final, una tarjeta verde que entra con un pequeño temblor: "Pago de más.", con billetes de euro que se escapan.
5. 11,5–12,1 s: un círculo verde se abre y llena la pantalla.
6. 12,1–16,5 s (más de 3 segundos, obligatorio): cierre en verde claro con el logo, "Estudio gratuito de tu factura", "Envíanosla por WhatsApp hoy", botón azul marino con el icono de chat y "+34 611 82 96 61" (latiendo suavemente) y "Más de 30 comercializadoras · Toda España".

Cada semana cambia solo la pregunta "¿Qué pasa si…?" y su escena (si te cae un rayo, si dejas la nevera abierta un año, si enchufas 100 aparatos a la vez, si tu contador gira al revés…), manteniendo "Prefiero no saberlo…", la frase de la factura y el cierre. Nada de armas, violencia, personas reales ni marcas ajenas.

Render: render(t) dibuja el fotograma del segundo t; cap.js captura 495 fotogramas (30 fps) con Playwright y ffmpeg los une:
ffmpeg -framerate 30 -i f/%04d.jpg -c:v libx264 -preset veryfast -crf 20 -pix_fmt yuv420p -movflags +faststart salida.mp4
