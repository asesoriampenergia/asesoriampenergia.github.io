# Plantilla del meme de los viernes, formato B: "¿lo consigue? + caída + la marca lo imita"

Aprobada por el usuario el 7/12/2026. Ejemplo terminado: ejemplo.mp4 (15 s, 1080×1920, sin audio).

Estructura (no cambiarla):
1. 0–7 s, el gancho: parece un vídeo viral grabado con el móvil (punto rojo de grabación, temblor en el impacto). Pregunta de suspense en blanco con borde negro. SIN logo, SIN colores de marca, SIN nada que parezca anuncio.
2. 7–11,5 s, el giro: corte seco. Fondo azul marino con el logo en recuadro blanco; personaje con polo verde oscuro recostado en la misma postura, sonriente, enseñando una factura con la cifra de un caso real documentado ("−21 %"). Textos: "Él no lo consiguió…" y después la frase del caso. Nota pequeña abajo: "Caso real · tipo de cliente · mes año".
3. 11,5–15 s, el cierre: fondo verde claro, logo, "Estudio de tu factura gratis", "Más de 30 comercializadoras · Toda España", botón "Mándanos tu factura por WhatsApp" y +34 611 82 96 61.

Cada semana se cambia la escena del gancho (charco, escalón, bici, patinete, pelota…) y la pregunta. Si el usuario aporta un clip real de una caída con licencia comercial, sustituye la parte 1 por ese clip (recortado a 5–7 s) y mantén las partes 2 y 3.

Render: render(t) dibuja el fotograma del segundo t; cap.js captura 450 fotogramas (30 fps) con Playwright y ffmpeg los une:
ffmpeg -framerate 30 -i f/%04d.jpg -c:v libx264 -preset veryfast -crf 20 -pix_fmt yuv420p -movflags +faststart salida.mp4
