# pliegolisto.es

Web estática de PliegoListo, publicada con GitHub Pages desde la rama `main` (carpeta raíz).

- `index.html`: portada, precios, dudas y formulario de informe gratis.
- `aviso-legal.html`, `privacidad.html`: textos legales (LSSI y RGPD).
- `assets/`: estilos, script del formulario, logo y fuente Inter (licencia OFL, alojada aquí para no cargar nada de terceros).
- El formulario se envía con [FormSubmit](https://formsubmit.co) a `hola@pliegolisto.es` (sin servidor propio). Para cambiar el destino, edita `DESTINO` en `assets/main.js`.
- Una carta puede enlazar `https://pliegolisto.es/?c=CODIGO` y el código se rellena solo.

Para verla en local: `python3 -m http.server` y abrir http://localhost:8000.
