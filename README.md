# pliegolisto.es

Web estática de PliegoListo, publicada con GitHub Pages desde la rama `main` (carpeta raíz).

- `index.html`: portada, precios, dudas y formulario de informe gratis.
- `aviso-legal.html`, `privacidad.html`, `condiciones.html`: textos legales (LSSI, RGPD y condiciones de contratación).
- `gracias.html`: página a la que vuelve el cliente tras pagar en Stripe (ponla como página de confirmación de los enlaces de pago: `https://pliegolisto.es/gracias.html`).
- Cobro: pega los enlaces de pago de Stripe en `PAGOS` y el del portal de clientes en `PORTAL`, al principio de `assets/main.js`. Mientras estén vacíos, los botones de precios llevan al formulario.
- `assets/`: estilos, script del formulario, logo y fuente Inter (licencia OFL, alojada aquí para no cargar nada de terceros).
- El formulario se envía con [Web3Forms](https://web3forms.com) a `hola@pliegolisto.es` (sin servidor propio). La clave va en `WEB3FORMS_KEY` de `assets/main.js`; el destino es el correo con el que se pidió la clave.
- Una carta puede enlazar `https://pliegolisto.es/?c=CODIGO` y el código se rellena solo.

Para verla en local: `python3 -m http.server` y abrir http://localhost:8000.

**Caché:** los enlaces a `styles.css`, `concursos.css` y `main.js` llevan `?v=AAAAMMDD`. Al cambiar alguno de esos archivos, sube ese número en todas las páginas y en `tools/concursos/generar.js`, para que los navegadores no sigan usando la versión vieja.
