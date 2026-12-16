// Genera las páginas públicas de concursos y el sitemap a partir de
// data/concursos-castellon.json. Uso: node generar.js
import { readFile, writeFile, mkdir, readdir, stat } from 'node:fs/promises';
import {
  SECTORES, sectoresDe, municipioNormal, estaAbierto, limite, semanaIso, limitesSemana, slug,
} from './comun.js';

const RAIZ = new URL('../../', import.meta.url);
const SITIO = 'https://pliegolisto.es';
const DIA = 86400000;

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const euros = (n) => (!n ? 'Importe no indicado' : new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: n >= 1000 ? 0 : 2 }).format(n));
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const fechaLarga = (d) => `${d.getUTCDate()} de ${MESES[d.getUTCMonth()]} de ${d.getUTCFullYear()}`;
const fechaCorta = (iso) => {
  if (!iso) return '';
  const [a, m, d] = iso.slice(0, 10).split('-').map(Number);
  return `${d} ${MESES[m - 1].slice(0, 3)} ${a}`;
};
const plural = (n, s, p) => `${n} ${n === 1 ? s : p}`;

async function escribir(ruta, contenido) {
  const url = new URL(ruta, RAIZ);
  await mkdir(new URL('./', url), { recursive: true });
  let previo;
  try { previo = await readFile(url, 'utf8'); } catch {}
  if (previo !== contenido) await writeFile(url, contenido);
}

function pagina({ ruta, titulo, descripcion, h1, lead, cuerpo, migas = [] }) {
  const canon = `${SITIO}${ruta}`;
  const breadcrumbs = [{ n: 'Inicio', u: '/' }, ...migas].map((m, i) => ({
    '@type': 'ListItem', position: i + 1, name: m.n, item: `${SITIO}${m.u}`,
  }));
  const ld = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: breadcrumbs };
  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(titulo)}</title>
  <meta name="description" content="${esc(descripcion)}">
  <link rel="canonical" href="${canon}">
  <link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
  <meta name="theme-color" content="#ffffff">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${esc(titulo)}">
  <meta property="og:description" content="${esc(descripcion)}">
  <meta property="og:url" content="${canon}">
  <meta property="og:locale" content="es_ES">
  <link rel="preload" href="/assets/inter-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/assets/styles.css?v=20261216">
  <link rel="stylesheet" href="/assets/concursos.css?v=20261216">
  <script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>
<body>
  <div class="glow"></div>
  <header class="top">
    <div class="wrap nav">
      <a class="logo" href="/"><img src="/assets/favicon.svg" alt=""><span>Pliego<b>Listo</b></span></a>
      <ul>
        <li><a href="/concursos/">Concursos abiertos</a></li>
        <li><a href="/#como">Cómo funciona</a></li>
        <li><a href="/#precios">Precios</a></li>
        <li class="sw"><a class="switch" href="/subvenciones.html">Subvenciones</a></li>
      </ul>
      <a class="btn small" href="/#informe">Informe gratis</a>
    </div>
  </header>
  <main class="wrap cz">
    <nav class="migas" aria-label="Migas de pan">${[{ n: 'Inicio', u: '/' }, ...migas].map((m, i, a) => (i === a.length - 1 ? `<span>${esc(m.n)}</span>` : `<a href="${m.u}">${esc(m.n)}</a>`)).join(' <i>›</i> ')}</nav>
    <h1>${h1}</h1>
    <p class="lead">${lead}</p>
${cuerpo}
    <aside class="cz-cta">
      <div>
        <h2>¿Quieres recibir solo los que encajan con tu empresa?</h2>
        <p>Cada mañana revisamos todos los concursos de los ayuntamientos de Castellón y te avisamos solo de los de tu actividad, con el pliego resumido en una página. Si decides presentarte, te dejamos la oferta lista para firmar.</p>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:10px">
        <a class="btn" href="/#informe">Pedir informe gratis</a>
        <a class="btn ghost" style="color:#fff;border-color:rgba(255,255,255,.6)" href="/boletin.html">Boletín semanal gratis</a>
      </div>
    </aside>
    <p class="cz-fuente">Fuente: Plataforma de Contratación del Sector Público (datos abiertos). Los enlaces llevan al anuncio oficial, que es el que manda: comprueba siempre plazos y requisitos en el pliego.</p>
  </main>
  <footer>
    <div class="wrap foot">
      <a class="logo" href="/"><img src="/assets/favicon.svg" alt=""><span>Pliego<b>Listo</b></span></a>
      <nav>
        <a href="/concursos/">Concursos abiertos</a>
        <a href="/boletin.html">Boletín semanal gratis</a>
        <a href="mailto:hola@pliegolisto.es">hola@pliegolisto.es</a>
        <a href="/aviso-legal.html">Aviso legal</a>
        <a href="/privacidad.html">Privacidad</a>
        <a href="/condiciones.html">Condiciones</a>
      </nav>
      <span>© ${new Date().getUTCFullYear()} PliegoListo</span>
    </div>
  </footer>
</body>
</html>
`;
}

function tarjeta(c, ahora, { conMunicipio = true } = {}) {
  const abierto = estaAbierto(c, ahora);
  const l = limite(c);
  const dias = l ? Math.ceil((l - ahora) / DIA) : undefined;
  const nuevo = abierto && c.publicado && ahora - new Date(c.publicado) < 4 * DIA;
  let plazo;
  if (!abierto) plazo = `<span class="tag cerr">${c.estado === 'PUB' || !c.estado ? 'Plazo cerrado' : esc(estadoTexto(c.estado))}</span>`;
  else if (l) plazo = `<span class="tag ${dias <= 5 ? 'urge' : 'ok'}">Hasta el ${fechaCorta(c.plazo.fecha)}${c.plazo.hora ? `, ${esc(c.plazo.hora)} h` : ''}</span>`;
  else plazo = '<span class="tag ok">En plazo</span>';
  const muni = c.municipio
    ? (conMunicipio ? `<a href="/concursos/municipio/${slug(c.municipio)}/">${esc(c.municipio)}</a>` : `<span>${esc(c.municipio)}</span>`)
    : '';
  const sec = sectoresDe(c).map((id) => SECTORES.find((s) => s.id === id)).filter(Boolean)
    .map((s) => `<a class="sec" href="/concursos/sector/${s.id}/">${esc(s.nombre)}</a>`).join('');
  return `      <article class="cz-item${abierto ? '' : ' closed'}">
        <h3><a href="${esc(c.url)}" rel="nofollow noopener" target="_blank">${esc(c.titulo)}</a>${nuevo ? ' <span class="tag new">Nuevo</span>' : ''}</h3>
        <div class="m">${muni}<span>${esc(c.tipo ?? '')}</span><span class="imp">${euros(c.importeSinIva)}${c.importeSinIva ? ' sin IVA' : ''}</span>${plazo}</div>
        <div class="s">${sec}${c.publicado ? `<span>Publicado el ${fechaCorta(c.publicado)}</span>` : ''}${c.expediente ? `<span>Exp. ${esc(c.expediente)}</span>` : ''}</div>
      </article>`;
}
const estadoTexto = (e) => ({ EV: 'Pendiente de adjudicación', ADJ: 'Adjudicado', RES: 'Resuelto', ANUL: 'Anulado', PRE: 'Anuncio previo' }[e] ?? e);

const porPlazo = (a, b) => String(a.plazo?.fecha ?? '9999').localeCompare(String(b.plazo?.fecha ?? '9999'));
const porPublicado = (a, b) => String(b.publicado ?? '').localeCompare(String(a.publicado ?? ''));

function lista(items, ahora, opts) {
  return `    <div class="cz-list">\n${items.map((c) => tarjeta(c, ahora, opts)).join('\n')}\n    </div>`;
}

function bloques(abiertos, cerrados, ahora, opts, vacio) {
  let h = '';
  if (abiertos.length) h += `    <h2 class="cz-h">Abiertos ahora <small>${abiertos.length}</small></h2>\n${lista(abiertos.sort(porPlazo), ahora, opts)}\n`;
  else h += `    <div class="cz-empty">${vacio}</div>\n`;
  if (cerrados.length) h += `    <h2 class="cz-h">Cerrados recientemente <small>${cerrados.length}</small></h2>\n${lista(cerrados.sort(porPublicado).slice(0, 30), ahora, opts)}\n`;
  return h;
}

const chips = (items) => `    <div class="cz-chips">${items.map((i) => `<a href="${i.u}">${esc(i.n)}${i.k != null ? ` <b>${i.k}</b>` : ''}</a>`).join('')}</div>`;

async function main() {
  const estado = JSON.parse(await readFile(new URL('data/concursos-castellon.json', RAIZ), 'utf8'));
  let registro = { municipios: {}, sectores: {}, semanas: [] };
  try { registro = JSON.parse(await readFile(new URL('data/paginas.json', RAIZ), 'utf8')); } catch {}
  const ahora = new Date();
  const hoy = fechaLarga(new Date(ahora.getTime() + 3600000));
  // Un mismo expediente puede venir en dos entradas (republicaciones): nos quedamos con la más reciente.
  const unicos = new Map();
  for (const c of Object.values(estado.concursos)) {
    if (!c.titulo || !c.municipio) continue;
    c.municipio = municipioNormal(c.municipio);
    c.titulo = String(c.titulo).replace(/&#x?[dD];|&#13;|\r/g, ' ').replace(/\s+/g, ' ').replace(/[;,\s]+$/, '').trim();
    const k = `${slug(c.municipio)}|${c.expediente ?? c.id}`;
    const p = unicos.get(k);
    if (!p || String(c.actualizado) > String(p.actualizado)) unicos.set(k, c);
  }
  const todos = [...unicos.values()];
  const abiertos = todos.filter((c) => estaAbierto(c, ahora));
  const cerrados = todos.filter((c) => !estaAbierto(c, ahora));

  // Municipios y sectores: se conservan las páginas aunque se queden sin concursos.
  for (const c of todos) registro.municipios[slug(c.municipio)] = c.municipio;
  for (const c of todos) for (const s of sectoresDe(c)) registro.sectores[s] = true;
  const munis = Object.entries(registro.municipios).sort((a, b) => a[1].localeCompare(b[1], 'es'));
  const cuentaMuni = (s) => abiertos.filter((c) => slug(c.municipio) === s).length;
  const secs = SECTORES.filter((s) => registro.sectores[s.id]);
  const cuentaSec = (id) => abiertos.filter((c) => sectoresDe(c).includes(id)).length;

  // Semanas: la actual siempre; las pasadas solo si hay publicaciones y no existían.
  const semActual = semanaIso(ahora);
  const semanas = new Set([semActual, ...registro.semanas]);
  for (const c of todos) if (c.publicado) {
    const s = semanaIso(new Date(c.publicado + 'T12:00:00Z'));
    if (s >= '2026-48') semanas.add(s);
  }
  const listaSemanas = [...semanas].sort().reverse();

  // Índice
  await escribir('concursos/index.html', pagina({
    ruta: '/concursos/',
    titulo: `Concursos de ayuntamientos de Castellón abiertos hoy (${abiertos.length}) · PliegoListo`,
    descripcion: `Lista diaria de licitaciones en plazo de los ayuntamientos de la provincia de Castellón: obras, servicios y suministros, con presupuesto y fecha límite. Actualizada el ${hoy}.`,
    h1: 'Concursos de ayuntamientos de Castellón <em>abiertos hoy</em>',
    lead: `Hay <b>${plural(abiertos.length, 'concurso abierto', 'concursos abiertos')}</b> en ${plural(new Set(abiertos.map((c) => c.municipio)).size, 'ayuntamiento', 'ayuntamientos')} de la provincia. Lista actualizada el ${hoy}, ordenada por fecha límite.`,
    migas: [{ n: 'Concursos', u: '/concursos/' }],
    cuerpo: `    <h2 class="cz-h">Por municipio</h2>\n${chips(munis.map(([s, n]) => ({ n, u: `/concursos/municipio/${s}/`, k: cuentaMuni(s) })))}
    <h2 class="cz-h">Por sector</h2>\n${chips(secs.map((s) => ({ n: s.nombre, u: `/concursos/sector/${s.id}/`, k: cuentaSec(s.id) })))}
    <h2 class="cz-h">Resumen semanal</h2>\n${chips(listaSemanas.slice(0, 12).map((s) => ({ n: textoSemana(s), u: `/concursos/semana/${s}/` })))}
${bloques(abiertos, [], ahora, {}, 'Ahora mismo no hay concursos abiertos. Vuelve mañana: actualizamos cada día.')}`,
  }));

  // Municipios
  for (const [s, nombre] of munis) {
    const ab = abiertos.filter((c) => slug(c.municipio) === s);
    const ce = cerrados.filter((c) => slug(c.municipio) === s);
    await escribir(`concursos/municipio/${s}/index.html`, pagina({
      ruta: `/concursos/municipio/${s}/`,
      titulo: `Concursos del Ayuntamiento de ${nombre} (Castellón) · Licitaciones abiertas · PliegoListo`,
      descripcion: `Licitaciones del Ayuntamiento de ${nombre}: ${plural(ab.length, 'concurso abierto', 'concursos abiertos')} hoy, con presupuesto, plazo y enlace al pliego oficial. Actualizado el ${hoy}.`,
      h1: `Concursos del Ayuntamiento de <em>${esc(nombre)}</em>`,
      lead: `${ab.length ? `El Ayuntamiento de ${esc(nombre)} tiene <b>${plural(ab.length, 'concurso abierto', 'concursos abiertos')}</b> ahora mismo.` : `El Ayuntamiento de ${esc(nombre)} no tiene concursos abiertos ahora mismo.`} Revisamos su perfil de contratante cada mañana. Última actualización: ${hoy}.`,
      migas: [{ n: 'Concursos', u: '/concursos/' }, { n: nombre, u: `/concursos/municipio/${s}/` }],
      cuerpo: bloques(ab, ce, ahora, { conMunicipio: false }, `No hay concursos abiertos del Ayuntamiento de ${esc(nombre)} en este momento. <a href="/concursos/">Ver todos los de la provincia</a>.`),
    }));
  }

  // Sectores
  for (const sec of secs) {
    const ab = abiertos.filter((c) => sectoresDe(c).includes(sec.id));
    const ce = cerrados.filter((c) => sectoresDe(c).includes(sec.id));
    await escribir(`concursos/sector/${sec.id}/index.html`, pagina({
      ruta: `/concursos/sector/${sec.id}/`,
      titulo: `Licitaciones de ${sec.nombre.toLowerCase()} en ayuntamientos de Castellón · PliegoListo`,
      descripcion: `Concursos públicos de ${sec.nombre.toLowerCase()} de los ayuntamientos de Castellón: ${plural(ab.length, 'abierto', 'abiertos')} hoy, con presupuesto y fecha límite. Actualizado el ${hoy}.`,
      h1: `${esc(sec.nombre)}: <em>concursos de ayuntamientos de Castellón</em>`,
      lead: `${ab.length ? `<b>${plural(ab.length, 'concurso abierto', 'concursos abiertos')}</b>` : 'Ningún concurso abierto'} de ${esc(sec.nombre.toLowerCase())} en ayuntamientos de la provincia. Clasificados por código CPV. Última actualización: ${hoy}.`,
      migas: [{ n: 'Concursos', u: '/concursos/' }, { n: sec.nombre, u: `/concursos/sector/${sec.id}/` }],
      cuerpo: bloques(ab, ce, ahora, {}, `Ahora mismo no hay concursos abiertos de este sector. <a href="/concursos/">Ver todos los de la provincia</a>.`),
    }));
  }

  // Semanas
  const generadas = [];
  for (const sem of listaSemanas) {
    const ruta = `concursos/semana/${sem}/index.html`;
    const pasada = sem < semanaIso(new Date(ahora.getTime() - 56 * DIA)); // los datos duran ~90 días
    let existe = false;
    try { await stat(new URL(ruta, RAIZ)); existe = true; } catch {}
    generadas.push(sem);
    if (pasada && existe) continue; // archivo cerrado: no se toca
    const items = todos.filter((c) => c.publicado && semanaIso(new Date(c.publicado + 'T12:00:00Z')) === sem);
    if (!items.length && sem !== semActual) { generadas.pop(); continue; }
    const ab = items.filter((c) => estaAbierto(c, ahora));
    const total = items.reduce((t, c) => t + (c.importeSinIva ?? 0), 0);
    const { lunes, domingo } = limitesSemana(sem);
    const actual = sem === semActual;
    await escribir(ruta, pagina({
      ruta: `/concursos/semana/${sem}/`,
      titulo: `Concursos de ayuntamientos de Castellón · ${textoSemana(sem)} · PliegoListo`,
      descripcion: `${plural(items.length, 'concurso publicado', 'concursos publicados')} por ayuntamientos de Castellón entre el ${fechaLarga(lunes)} y el ${fechaLarga(domingo)}, por ${euros(total)} sin IVA en total.`,
      h1: `Concursos de la semana: <em>${textoSemana(sem)}</em>`,
      lead: `${actual ? 'En lo que va de semana, los' : 'Los'} ayuntamientos de Castellón han publicado <b>${plural(items.length, 'concurso', 'concursos')}</b> por un total de <b>${euros(total)}</b> sin IVA${items.length ? `; ${plural(ab.length, 'sigue abierto', 'siguen abiertos')}` : ''}.${actual ? ` Esta página se actualiza cada día hasta el domingo.` : ''}`,
      migas: [{ n: 'Concursos', u: '/concursos/' }, { n: textoSemana(sem), u: `/concursos/semana/${sem}/` }],
      cuerpo: (items.length ? `    <h2 class="cz-h">Publicados esta semana <small>${items.length}</small></h2>\n${lista(items.sort(porPublicado), ahora)}\n` : '    <div class="cz-empty">Todavía no hay concursos nuevos esta semana. Actualizamos cada mañana.</div>\n')
        + `    <h2 class="cz-h">Otras semanas</h2>\n${chips(listaSemanas.filter((s) => s !== sem).slice(0, 12).map((s) => ({ n: textoSemana(s), u: `/concursos/semana/${s}/` })))}\n`,
    }));
  }
  registro.semanas = generadas;
  await writeFile(new URL('data/paginas.json', RAIZ), JSON.stringify(registro, null, 1) + '\n');

  // Sitemap
  const urls = [{ loc: '/', prio: '1.0' }, { loc: '/subvenciones.html', prio: '0.9' }, { loc: '/boletin.html', prio: '0.7' }, { loc: '/concursos/', prio: '0.9', freq: 'daily' }];
  for (const [s] of munis) urls.push({ loc: `/concursos/municipio/${s}/`, prio: '0.7', freq: 'daily' });
  for (const s of secs) urls.push({ loc: `/concursos/sector/${s.id}/`, prio: '0.7', freq: 'daily' });
  for (const s of generadas) urls.push({ loc: `/concursos/semana/${s}/`, prio: '0.6', freq: s === semActual ? 'daily' : 'monthly' });
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${SITIO}${u.loc}</loc>${u.freq ? `<changefreq>${u.freq}</changefreq>` : ''}<priority>${u.prio}</priority></url>`).join('\n')}
</urlset>
`;
  await escribir('sitemap.xml', xml);
  console.log(`Páginas: índice, ${munis.length} municipios, ${secs.length} sectores, ${generadas.length} semanas. Abiertos: ${abiertos.length}.`);
}

function textoSemana(sem) {
  const { lunes, domingo } = limitesSemana(sem);
  const mismoMes = lunes.getUTCMonth() === domingo.getUTCMonth();
  return mismoMes
    ? `del ${lunes.getUTCDate()} al ${domingo.getUTCDate()} de ${MESES[domingo.getUTCMonth()]} de ${domingo.getUTCFullYear()}`
    : `del ${lunes.getUTCDate()} de ${MESES[lunes.getUTCMonth()]} al ${domingo.getUTCDate()} de ${MESES[domingo.getUTCMonth()]} de ${domingo.getUTCFullYear()}`;
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
