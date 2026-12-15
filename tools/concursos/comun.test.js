import { test } from 'node:test';
import assert from 'node:assert/strict';
import { municipio, semanaIso, limitesSemana, sectoresDe, slug, esCastellon } from './comun.js';

test('municipio desde el nombre del órgano', () => {
  assert.equal(municipio({ organo: { nombre: "Junta de Gobierno Local del Ayuntamiento de la Vall d'Uixó" } }), "La Vall d'Uixó");
  assert.equal(municipio({ organo: { nombre: 'Alcaldía', jerarquia: ['Ayuntamiento de Onda', 'Entidades Locales'] } }), 'Onda');
  assert.equal(municipio({ organo: { nombre: "Ajuntament d'Almenara" } }), 'Almenara');
  assert.equal(municipio({ organo: { nombre: 'Ayuntamiento de VINARÒS' } }), 'Vinaròs');
});

test('semana ISO', () => {
  assert.equal(semanaIso(new Date('2026-12-15T10:00:00Z')), '2026-51');
  assert.equal(semanaIso(new Date('2027-01-01T10:00:00Z')), '2026-53');
  const { lunes, domingo } = limitesSemana('2026-51');
  assert.equal(lunes.toISOString().slice(0, 10), '2026-12-14');
  assert.equal(domingo.toISOString().slice(0, 10), '2026-12-20');
});

test('sectores y slug', () => {
  assert.deepEqual(sectoresDe({ cpv: ['90511000'] }), ['residuos-y-medio-ambiente']);
  assert.deepEqual(sectoresDe({ cpv: ['45233140', '71335000'] }), ['obras-y-construccion', 'ingenieria-y-arquitectura']);
  assert.equal(slug("La Vall d'Uixó"), 'la-vall-duixo');
});

test('provincia de Castellón', () => {
  assert.equal(esCastellon({ organo: { codigoPostal: '12590' } }), true);
  assert.equal(esCastellon({ organo: { codigoPostal: '03710' } }), false);
  assert.equal(esCastellon({ organo: {}, lugar: { provincias: ['Castellón/Castelló'] } }), true);
});
