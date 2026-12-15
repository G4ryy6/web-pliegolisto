// Utilidades compartidas: normalización, municipio, sector, fechas.
import { mismaProvincia } from './provincias.js';

export const normalizar = (s) =>
  String(s ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();

export const slug = (s) =>
  normalizar(s)
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

export function esAyuntamiento(l) {
  const org = l.organo ?? {};
  // 3 = Administración Local. Las plataformas autonómicas agregadas no traen el código.
  if (org.tipoCodigo != null && org.tipoCodigo !== 3) return false;
  const textos = [org.nombre, ...(org.jerarquia ?? [])].map(normalizar);
  return textos.some((t) => t.includes('ayuntamiento') || t.includes('ajuntament'));
}

export function esCastellon(l) {
  const cp = l.organo?.codigoPostal;
  if (cp) return String(cp).padStart(5, '0').startsWith('12');
  const provs = l.lugar?.provincias?.length ? l.lugar.provincias : [l.lugar?.provincia];
  return provs.some((p) => p && mismaProvincia('Castellón/Castelló', p));
}

const capitalizar = (s) =>
  s
    .toLowerCase()
    .replace(/(^|[\s\-/(])([a-zà-ÿ])/g, (m, a, b) => a + b.toUpperCase())
    .replace(/\b(De|Del|La|Les|Els|El|I|D|L)\b/g, (w) => w.toLowerCase())
    .replace(/^./, (c) => c.toUpperCase());

// Mismo municipio escrito de varias formas.
const ALIAS = {
  'castellon': 'Castellón de la Plana',
  'castello': 'Castellón de la Plana',
  'castello de la plana': 'Castellón de la Plana',
  'vinaros': 'Vinaròs',
  'villarreal': 'Vila-real',
  'vila-real': 'Vila-real',
  'borriana': 'Borriana',
  'burriana': 'Borriana',
  "vall d'uixo": "La Vall d'Uixó",
  "la vall d'uixo": "La Vall d'Uixó",
};
export const municipioNormal = (n) => ALIAS[normalizar(n).replace(/’/g, "'")] ?? n;

// "Junta de Gobierno Local del Ayuntamiento de la Vall d'Uixó" -> "la Vall d'Uixó"
export function municipio(l) {
  const n = municipioBruto(l);
  return n ? municipioNormal(n) : n;
}

function municipioBruto(l) {
  const org = l.organo ?? {};
  for (const t of [org.nombre, ...(org.jerarquia ?? [])]) {
    const m = String(t ?? '').match(/(?:ayuntamiento|ajuntament)\s+(?:de\s+|d['’]\s*)(.+)$/i);
    if (m) {
      let n = m[1].trim().replace(/\s*\(.*\)$/, '');
      if (n === n.toUpperCase()) n = capitalizar(n);
      return n.charAt(0).toUpperCase() + n.slice(1);
    }
  }
  if (org.municipio) return capitalizar(org.municipio.replace(/\s*\(.*\)$/, ''));
  return undefined;
}

// Sectores por prefijo CPV. El primero que coincide gana para cada CPV.
export const SECTORES = [
  { id: 'obras-y-construccion', nombre: 'Obras y construcción', cpv: ['45'], tipo: 'Obras' },
  { id: 'limpieza', nombre: 'Limpieza de edificios y viaria', cpv: ['9091', '9092', '90611', '90612'] },
  { id: 'residuos-y-medio-ambiente', nombre: 'Residuos y medio ambiente', cpv: ['905', '907', '904'] },
  { id: 'jardineria-y-parques', nombre: 'Jardinería, parques y forestal', cpv: ['77'] },
  { id: 'ingenieria-y-arquitectura', nombre: 'Ingeniería, arquitectura y urbanismo', cpv: ['71'] },
  { id: 'mantenimiento-e-instalaciones', nombre: 'Mantenimiento, reparación e instalaciones', cpv: ['50', '51'] },
  { id: 'alumbrado-y-energia', nombre: 'Alumbrado, electricidad y energía', cpv: ['09', '31', '3471', '6531', '6532'] },
  { id: 'informatica-y-telecomunicaciones', nombre: 'Informática y telecomunicaciones', cpv: ['30', '32', '48', '72', '64'] },
  { id: 'vehiculos-y-maquinaria', nombre: 'Vehículos y maquinaria', cpv: ['34', '43', '16', '42'] },
  { id: 'cultura-fiestas-y-deporte', nombre: 'Cultura, fiestas, turismo y deporte', cpv: ['92', '7995', '37', '6351'] },
  { id: 'educacion-y-servicios-sociales', nombre: 'Educación y servicios sociales', cpv: ['80', '85', '98'] },
  { id: 'alimentacion-y-restauracion', nombre: 'Alimentación, comedores y catering', cpv: ['15', '555'] },
  { id: 'seguridad-y-vigilancia', nombre: 'Seguridad y vigilancia', cpv: ['7971', '35'] },
  { id: 'consultoria-y-gestion', nombre: 'Consultoría, asesoría y seguros', cpv: ['79', '66', '73'] },
  { id: 'mobiliario-y-equipamiento', nombre: 'Mobiliario, equipamiento y material', cpv: ['39', '33', '22', '44', '18', '19', '24'] },
  { id: 'transporte', nombre: 'Transporte', cpv: ['60', '63'] },
];

export function sectoresDe(c) {
  const ids = new Set();
  for (const cpv of c.cpv ?? []) {
    const s = SECTORES.find((x) => x.cpv.some((p) => String(cpv).startsWith(p)));
    if (s) ids.add(s.id);
  }
  if (!ids.size && c.tipo === 'Obras') ids.add('obras-y-construccion');
  return [...ids];
}

// Fecha y hora límite como Date (hora peninsular).
export function limite(c) {
  if (!c.plazo?.fecha) return undefined;
  const f = c.plazo.fecha.slice(0, 10);
  const h = (c.plazo.hora ?? '23:59:59').slice(0, 8);
  return new Date(`${f}T${h}+01:00`);
}

export function estaAbierto(c, ahora = new Date()) {
  if (c.estado !== 'PUB') return false;
  const l = limite(c);
  return !l || l >= ahora;
}

// Semana ISO: "2026-51"
export function semanaIso(fecha) {
  const d = new Date(Date.UTC(fecha.getUTCFullYear(), fecha.getUTCMonth(), fecha.getUTCDate()));
  const dia = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dia);
  const inicio = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const n = Math.ceil(((d - inicio) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-${String(n).padStart(2, '0')}`;
}

// Lunes y domingo de una semana ISO.
export function limitesSemana(sem) {
  const [a, n] = sem.split('-').map(Number);
  const ene4 = new Date(Date.UTC(a, 0, 4));
  const lunes = new Date(ene4);
  lunes.setUTCDate(ene4.getUTCDate() - ((ene4.getUTCDay() || 7) - 1) + (n - 1) * 7);
  const domingo = new Date(lunes);
  domingo.setUTCDate(lunes.getUTCDate() + 6);
  return { lunes, domingo };
}
