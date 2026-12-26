// PliegoListo: animaciones y envío del formulario (Web3Forms, sin servidor propio)
const DESTINO = 'hola@pliegolisto.es';
// Clave de Web3Forms (es pública por diseño: solo permite enviar a hola@pliegolisto.es).
const WEB3FORMS_KEY = '24df0461-f2f0-4568-a542-40cf03568664';

// Enlaces de pago de Stripe (Payment Links). Mientras estén vacíos, los botones
// llevan al formulario. Pega aquí los enlaces https://buy.stripe.com/... cuando existan.
const PAGOS = {
  alertas: 'https://buy.stripe.com/4gM9AUebN1I952k5Q50x200',
  pro: 'https://buy.stripe.com/cNi14o5Fh2MdeCU0vL0x201',
  // Subvenciones (19 €) y Pack Alertas + Subvenciones (39 €), en /subvenciones.html
  subvenciones: '',
  pack: '',
};
// Portal de clientes de Stripe (facturas, tarjeta y bajas): https://billing.stripe.com/p/login/...
const PORTAL = 'https://billing.stripe.com/p/login/4gM9AUebN1I952k5Q50x200';

document.getElementById('year').textContent = new Date().getFullYear();

// Aparecer al hacer scroll
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
}, { threshold: 0.12 });
document.querySelectorAll('.reveal').forEach((el) => io.observe(el));

// Los botones de precios eligen la opción del formulario
document.querySelectorAll('[data-plan]').forEach((a) => a.addEventListener('click', () => {
  const sel = document.getElementById('interes');
  const map = { 'Alertas': 'Plan Alertas', 'Pro': 'Plan Pro', 'Oferta preparada': 'Oferta preparada', 'Subvenciones': 'Plan Subvenciones', 'Pack': 'Pack Subvenciones + Concursos' };
  sel.value = map[a.dataset.plan] || sel.options[0].value;
}));

// Si hay enlace de pago, el botón del plan va directo a Stripe
document.querySelectorAll('[data-pago]').forEach((a) => {
  const url = PAGOS[a.dataset.pago];
  if (!url) return;
  const destino = new URL(url);
  const c = new URLSearchParams(location.search).get('c');
  if (c) destino.searchParams.set('client_reference_id', c.replace(/[^\w-]/g, '').slice(0, 200));
  a.href = destino.href;
  a.removeAttribute('data-plan');
});
document.querySelectorAll('[data-portal]').forEach((a) => {
  if (!PORTAL) return;
  a.href = PORTAL;
  a.hidden = false;
});

// Código de la carta por URL: pliegolisto.es/?c=B12345678
const codigo = new URLSearchParams(location.search).get('c');
if (codigo && document.getElementById('codigo')) document.getElementById('codigo').value = codigo.slice(0, 20);

const form = document.getElementById('form');
const msg = document.getElementById('msg');
const show = (type, text) => { msg.className = 'msg ' + type; msg.textContent = text; };

form.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  msg.className = 'msg'; msg.textContent = '';
  if (!form.checkValidity()) {
    show('err', document.getElementById('acepto').checked
      ? (form.dataset.error || 'Revisa los campos: empresa, correo y actividad son obligatorios.')
      : 'Para enviarlo tienes que aceptar la política de privacidad.');
    return;
  }
  const data = Object.fromEntries(new FormData(form));
  if (data._honey) return; // robot
  delete data._honey;
  const btn = form.querySelector('button[type=submit]');
  const textoBoton = btn.textContent;
  btn.disabled = true; btn.classList.add('loading'); btn.textContent = 'Enviando';
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 12000);
  try {
    const r = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      signal: ctrl.signal,
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        access_key: WEB3FORMS_KEY,
        subject: form.dataset.asunto
          ? `${form.dataset.asunto}: ${data.email} (${[data.Concursos, data.Subvenciones].filter(Boolean).join(' + ')})`
          : `Nueva solicitud web: ${data.Empresa} (${data['Interés']})${data['Boletín'] ? ' + boletín' : ''}`,
        from_name: 'Web PliegoListo',
        replyto: data.email,
        ...data,
      }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.success) throw new Error(j.message || r.status);
    form.reset();
    show('ok', form.dataset.ok || '¡Recibido! Te escribimos en menos de 24 horas laborables.');
  } catch (e) {
    show('err', `No se ha podido enviar. Escríbenos a ${DESTINO} y te respondemos igual.`);
  } finally {
    clearTimeout(timer);
    btn.disabled = false; btn.classList.remove('loading'); btn.textContent = textoBoton;
  }
});

// Escalonar la aparición de tarjetas hermanas
document.querySelectorAll('.stats, .steps, .plans').forEach((g) => {
  [...g.children].forEach((el, i) => el.style.setProperty('--d', `${i * 0.12}s`));
});

// Foco de luz que sigue al ratón en tarjetas
document.querySelectorAll('.spot').forEach((el) => el.addEventListener('pointermove', (e) => {
  const r = el.getBoundingClientRect();
  el.style.setProperty('--mx', `${e.clientX - r.left}px`);
  el.style.setProperty('--my', `${e.clientY - r.top}px`);
}));
