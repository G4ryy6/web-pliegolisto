// PliegoListo: animaciones y envío del formulario (FormSubmit, sin servidor propio)
const DESTINO = 'hola@pliegolisto.es';

document.getElementById('year').textContent = new Date().getFullYear();

// Aparecer al hacer scroll
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
}, { threshold: 0.12 });
document.querySelectorAll('.reveal').forEach((el) => io.observe(el));

// Los botones de precios eligen la opción del formulario
document.querySelectorAll('[data-plan]').forEach((a) => a.addEventListener('click', () => {
  const sel = document.getElementById('interes');
  const map = { 'Alertas': 'Plan Alertas', 'Pro': 'Plan Pro', 'Oferta preparada': 'Oferta preparada' };
  sel.value = map[a.dataset.plan] || 'Informe gratis';
}));

// Código de la carta por URL: pliegolisto.es/?c=B12345678
const codigo = new URLSearchParams(location.search).get('c');
if (codigo) document.getElementById('codigo').value = codigo.slice(0, 20);

const form = document.getElementById('form');
const msg = document.getElementById('msg');
const show = (type, text) => { msg.className = 'msg ' + type; msg.textContent = text; };

form.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  if (!form.checkValidity()) {
    show('err', document.getElementById('acepto').checked
      ? 'Revisa los campos: empresa, correo y actividad son obligatorios.'
      : 'Para enviarlo tienes que aceptar la política de privacidad.');
    return;
  }
  const btn = form.querySelector('button[type=submit]');
  btn.disabled = true; btn.textContent = 'Enviando...';
  const data = Object.fromEntries(new FormData(form));
  data._subject = `Nueva solicitud web: ${data.Empresa} (${data['Interés']})`;
  data._template = 'table';
  data._captcha = 'false';
  data._replyto = data.email;
  try {
    const r = await fetch(`https://formsubmit.co/ajax/${DESTINO}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(data),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || String(j.success) === 'false') throw new Error(j.message || r.status);
    form.reset();
    show('ok', '¡Recibido! Te escribimos en menos de 24 horas laborables.');
  } catch (e) {
    show('err', `No se ha podido enviar. Escríbenos a ${DESTINO} y te respondemos igual.`);
  } finally {
    btn.disabled = false; btn.textContent = 'Quiero mi informe gratis';
  }
});
