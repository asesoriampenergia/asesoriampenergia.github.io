# Plantilla del meme de los viernes: "pregunta imposible + corte a la publi + respuesta al final"

Aprobada por el usuario el 7/12/2026 (sustituye a la plantilla de la caída). Ejemplo terminado: ejemplo.mp4 (15,5 s, 1080×1920, sin audio).

Estructura (no cambiarla):
1. 0–6,8 s, la curiosidad: escena animada que plantea una pregunta imposible y deja al espectador esperando el desenlace (ejemplo: un rayo entra en un tubo que hace un círculo perfecto y termina en el enchufe de una casa). Texto blanco con borde negro arriba, en dos frases que cambian a mitad. Barra de progreso abajo que se va llenando. Cámara que se acerca poco a poco. SIN logo, SIN colores de marca, SIN nada que parezca anuncio.
2. Justo antes del desenlace (6,8 s): transición FLUIDA (nada de cortes secos): la escena se congela, se desenfoca y se oscurece en 0,5 s y sube desde abajo una tarjeta azul marino redondeada con la publi; al terminar, la tarjeta baja, el desenfoque desaparece y la escena continúa. Contenido de la tarjeta: logo en recuadro blanco, "Mientras llega…", "¿Sabes cuánto pagas de más de luz?", tarjeta de ahorro (rango "10 % – 50 % de ahorro en su factura · Resultados reales · según cada caso" para 2.0TD, o la cifra de un caso real documentado con su fecha) y "Ahora sí, vamos a verlo ↓".
3. 11,3–14,2 s, la respuesta: se vuelve a la escena y se resuelve la pregunta con un remate que enlace con la factura ("¡Se te enciende la casa!… y la factura también, si no la revisas").
4. 14,0–15,5 s, cierre: un círculo verde claro se abre desde el enchufe y cubre la pantalla; luego aparecen logo, "Estudio de tu factura gratis", "Más de 30 comercializadoras · Toda España", botón "Mándanos tu factura por WhatsApp" y +34 611 82 96 61.

Cada semana se cambia la pregunta imposible y su escena (rayo en un tubo en bucle, bola por una rampa infinita, cable que da la vuelta al mundo, contador que gira sin parar, bombilla que nunca se apaga…). Si la respuesta es un dato (p. ej. cuánto tarda la luz en dar la vuelta a la Tierra), verifícalo hoy en una fuente fiable y cítalo en la entrega; si es humorística, que se note.
Nada de armas, violencia, personas reales, marcas ajenas ni plantillas de memes conocidos.

Render: render(t) dibuja el fotograma del segundo t; cap.js captura los fotogramas (30 fps) con Playwright y ffmpeg los une:
ffmpeg -framerate 30 -i f/%04d.jpg -c:v libx264 -preset veryfast -crf 20 -pix_fmt yuv420p -movflags +faststart salida.mp4
