// Lee el feed de la Plataforma de Contratación del Sector Público y guarda en
// data/concursos-castellon.json los concursos de ayuntamientos de Castellón.
// Uso: node actualizar.js [--dias 40]
import { readFile, writeFile } from 'node:fs/promises';
import { parseFeed } from './parse.js';
import { esAyuntamiento, esCastellon, municipio, limite } from './comun.js';

const FEEDS = [
  // Desde el 14/12/2026 el feed estatal solo se actualiza en el dominio nuevo (el viejo quedó congelado).
  'https://contrataciondelsectorpublico.gob.es/sindicacion/sindicacion_643/licitacionesPerfilesContratanteCompleto3.atom',
  'https://contrataciondelestado.es/sindicacion/sindicacion_1044/PlataformasAgregadasSinMenores.atom',
];
const RUTA = new URL('../../data/concursos-castellon.json', import.meta.url);
const DIA = 86400000;

const arg = (n) => {
  const i = process.argv.indexOf(`--${n}`);
  return i > 0 ? process.argv[i + 1] : undefined;
};

async function descargar(url, intentos = 4) {
  let error;
  for (let i = 0; i < intentos; i++) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': 'PliegoListo/1.0 (+https://pliegolisto.es)' },
        signal: AbortSignal.timeout(180000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } catch (e) {
      error = e;
      await new Promise((r) => setTimeout(r, 5000 * (i + 1)));
    }
  }
  throw new Error(`${url}: ${error.message}`);
}

const limpiar = (t) => String(t ?? '').replace(/&#x?[dD];|&#13;|\r/g, ' ').replace(/\s+/g, ' ').replace(/[;,\s]+$/, '').trim();

const registro = (l, previo) => ({
  id: l.id,
  expediente: l.expediente,
  titulo: limpiar(l.titulo),
  url: l.url,
  organo: l.organo?.nombre,
  municipio: municipio(l) ?? previo?.municipio,
  tipo: l.tipo,
  cpv: l.cpv,
  importeSinIva: (l.importeSinIva || l.valorEstimado) || undefined,
  plazo: l.plazo ? { fecha: l.plazo.fecha?.slice(0, 10), hora: l.plazo.hora?.slice(0, 5) } : previo?.plazo,
  estado: l.estado,
  publicado: previo?.publicado ?? l.publicado ?? l.actualizado?.slice(0, 10),
  actualizado: l.actualizado,
  visto: previo?.visto ?? new Date().toISOString().slice(0, 10),
});

async function main() {
  let estado = { concursos: {} };
  try {
    estado = JSON.parse(await readFile(RUTA, 'utf8'));
  } catch {}
  const ahora = new Date();
  // La primera vez (o si se pide con --dias) se relee hacia atrás para tener
  // también los concursos publicados en las últimas semanas.
  const relleno = !estado.relleno && !arg('dias');
  const dias = Number(arg('dias') ?? 40);
  const desde = estado.leidoHasta && !arg('dias') && !relleno
    ? new Date(new Date(estado.leidoHasta).getTime() - DIA / 2)
    : new Date(ahora.getTime() - dias * DIA);
  console.log(`Leyendo entradas actualizadas desde ${desde.toISOString()}`);

  let nuevos = 0, cambiados = 0, errores = 0, maxActualizado = estado.leidoHasta;
  let principalOk = false;
  const vistos = new Set();
  for (const feed of FEEDS) {
    let url = feed, paginas = 0;
    try {
      while (url && paginas < 600) {
        const pag = parseFeed(await descargar(url));
        paginas++;
        let todasAntiguas = pag.licitaciones.length > 0;
        for (const id of pag.borradas) if (estado.concursos[id] && !vistos.has(id)) delete estado.concursos[id];
        for (const l of pag.licitaciones) {
          if (!l.actualizado || new Date(l.actualizado) >= desde) todasAntiguas = false;
          if (paginas === 1 && l.actualizado && (!maxActualizado || l.actualizado > maxActualizado) && feed === FEEDS[0]) {
            maxActualizado = l.actualizado;
          }
          if (vistos.has(l.id)) continue; // ya tenemos la versión más reciente
          vistos.add(l.id);
          const previo = estado.concursos[l.id];
          if (!previo && !(esAyuntamiento(l) && esCastellon(l))) continue;
          if (previo && previo.actualizado && l.actualizado && l.actualizado < previo.actualizado) continue;
          estado.concursos[l.id] = registro(l, previo);
          previo ? cambiados++ : nuevos++;
        }
        if (paginas % 5 === 0) console.log(`  ${paginas} páginas, ${nuevos} nuevos (hasta ${pag.licitaciones.at(-1)?.actualizado})`);
        if (todasAntiguas) break;
        // Los enlaces "next" aún apuntan al dominio viejo, que no responde: usar el del feed.
        url = pag.siguiente && pag.siguiente.replace(/^https?:\/\/[^/]+/, new URL(feed).origin);
      }
      console.log(`${feed.split('/').pop()}: ${paginas} páginas leídas`);
      if (feed === FEEDS[0]) principalOk = true;
    } catch (e) {
      errores++;
      console.error(`Error en ${feed}: ${e.message}`);
    }
  }
  if (errores === FEEDS.length) throw new Error('No se pudo leer ningún feed');

  // Quitar los que cerraron hace más de 90 días.
  for (const [id, c] of Object.entries(estado.concursos)) {
    const l = limite(c);
    const ref = l ?? new Date(c.actualizado ?? c.visto);
    if (ahora - ref > 90 * DIA) delete estado.concursos[id];
  }

  if (relleno || dias >= 30) estado.relleno = true;
  // Si el feed estatal no se leyó entero, no avanzar: mañana se vuelve a leer desde el mismo punto.
  if (principalOk) estado.leidoHasta = maxActualizado;
  estado.generado = ahora.toISOString();
  estado.concursos = Object.fromEntries(Object.entries(estado.concursos).sort(([a], [b]) => a.localeCompare(b)));
  await writeFile(RUTA, JSON.stringify(estado, null, 1) + '\n');
  console.log(`Nuevos: ${nuevos}. Actualizados: ${cambiados}. Total guardados: ${Object.keys(estado.concursos).length}.`);
  if (errores) process.exitCode = 0; // un feed caído no para la publicación
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
