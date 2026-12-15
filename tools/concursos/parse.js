// Convierte el feed ATOM/CODICE de la Plataforma de Contratación del Sector
// Público (PLACSP) en objetos sencillos de "licitación".
import { XMLParser } from 'fast-xml-parser';
import { provinciaDeCp, provinciaDeNuts } from './provincias.js';

const ARRAYS = new Set([
  'entry',
  'link',
  'deleted-entry',
  'PartyIdentification',
  'RequiredCommodityClassification',
  'RealizedLocation',
  'ProcurementProjectLot',
  'LegalDocumentReference',
  'TechnicalDocumentReference',
  'AdditionalDocumentReference',
  'ValidNoticeInfo',
  'AwardingCriteria',
  'SpecificTendererRequirement',
  'AdditionalPublicationStatus',
]);

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@',
  removeNSPrefix: true,
  parseTagValue: false,
  trimValues: true,
  isArray: (name) => ARRAYS.has(name),
});

// Códigos de tipo de contrato (ContractCode, PLACSP).
export const TIPOS_CONTRATO = {
  1: 'Suministros',
  2: 'Servicios',
  3: 'Obras',
  21: 'Gestión de servicios públicos',
  22: 'Concesión de servicios',
  31: 'Concesión de obras públicas',
  32: 'Concesión de obras',
  40: 'Colaboración público-privada',
  7: 'Administrativo especial',
  8: 'Privado',
  50: 'Patrimonial',
  999: 'Otros',
};

// Estados del expediente (SyndicationContractFolderStatusCode).
export const ESTADOS = {
  PRE: 'Anuncio previo',
  PUB: 'En plazo',
  EV: 'Pendiente de adjudicación',
  ADJ: 'Adjudicada',
  RES: 'Resuelta',
  ANUL: 'Anulada',
};

const txt = (v) => {
  if (v == null) return undefined;
  if (typeof v === 'object') return v['#text'] != null ? String(v['#text']) : undefined;
  return String(v);
};
const num = (v) => {
  const s = txt(v);
  if (s == null || s === '') return undefined;
  const n = Number(s);
  return Number.isFinite(n) ? n : undefined;
};
const arr = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);

function cadenaPadres(located) {
  const nombres = [];
  let p = located?.ParentLocatedParty;
  while (p) {
    const n = txt(p.PartyName?.Name);
    if (n) nombres.push(n);
    p = p.ParentLocatedParty;
  }
  return nombres;
}

function documentos(cfs) {
  const out = [];
  const add = (refs, tipo) => {
    for (const r of arr(refs)) {
      const url = txt(r.Attachment?.ExternalReference?.URI);
      if (url) out.push({ tipo, nombre: txt(r.ID) ?? tipo, url });
    }
  };
  add(cfs.LegalDocumentReference, 'PCAP');
  add(cfs.TechnicalDocumentReference, 'PPT');
  add(cfs.AdditionalDocumentReference, 'Anexo');
  return out;
}

// Fecha de publicación del anuncio de licitación en el perfil del contratante.
function fechaPublicacion(cfs) {
  const fechas = [];
  for (const v of arr(cfs.ValidNoticeInfo)) {
    const tipo = txt(v.NoticeTypeCode);
    if (tipo && !['DOC_CN', 'DOC_CD', 'DOC_PIN'].includes(tipo)) continue;
    for (const st of arr(v.AdditionalPublicationStatus)) {
      for (const ref of arr(st.AdditionalPublicationDocumentReference)) {
        const f = txt(ref.IssueDate);
        if (f) fechas.push(f.slice(0, 10));
      }
    }
  }
  return fechas.sort()[0];
}

export function entradaALicitacion(entry) {
  const cfs = entry.ContractFolderStatus ?? {};
  const located = cfs.LocatedContractingParty ?? {};
  const party = located.Party ?? {};
  const proj = cfs.ProcurementProject ?? {};
  const budget = proj.BudgetAmount ?? {};
  const loc = arr(proj.RealizedLocation)[0] ?? {};
  const ids = Object.fromEntries(
    arr(party.PartyIdentification).map((pi) => [pi.ID?.['@schemeName'] ?? 'ID', txt(pi.ID)]),
  );
  const plazo = cfs.TenderingProcess?.TenderSubmissionDeadlinePeriod ?? {};
  const fechaLimite = txt(plazo.EndDate);
  const horaLimite = txt(plazo.EndTime);
  const tipoCodigo = num(proj.TypeCode);
  const estado = txt(cfs.ContractFolderStatusCode);

  // CPV y provincias del contrato y de sus lotes.
  const cpvs = new Set();
  const provincias = new Set();
  const nutsSet = new Set();
  const addLoc = (rl) => {
    for (const r of arr(rl)) {
      const p = txt(r.CountrySubentity);
      const n = txt(r.CountrySubentityCode);
      if (p) provincias.add(p);
      if (n && n !== 'ES') {
        nutsSet.add(n);
        const pn = provinciaDeNuts(n);
        if (pn && !p) provincias.add(pn);
      }
    }
  };
  addLoc(proj.RealizedLocation);
  for (const c of arr(proj.RequiredCommodityClassification)) {
    const v = txt(c.ItemClassificationCode);
    if (v) cpvs.add(v);
  }
  for (const lote of arr(cfs.ProcurementProjectLot)) {
    for (const c of arr(lote.ProcurementProject?.RequiredCommodityClassification)) {
      const v = txt(c.ItemClassificationCode);
      if (v) cpvs.add(v);
    }
    addLoc(lote.ProcurementProject?.RealizedLocation);
  }
  const cp = txt(party.PostalAddress?.PostalZone);
  const provCp = provinciaDeCp(cp);

  const enlaces = arr(entry.link);
  return {
    id: txt(entry.id),
    expediente: txt(cfs.ContractFolderID),
    titulo: txt(proj.Name) ?? txt(entry.title),
    resumen: txt(entry.summary),
    url: enlaces.map((l) => l['@href']).find(Boolean),
    actualizado: txt(entry.updated),
    publicado: fechaPublicacion(cfs),
    estado,
    estadoTexto: ESTADOS[estado] ?? estado,
    organo: {
      nombre: txt(party.PartyName?.Name),
      tipoCodigo: num(located.ContractingPartyTypeCode),
      nif: ids.NIF,
      dir3: ids.DIR3,
      municipio: txt(party.PostalAddress?.CityName),
      codigoPostal: txt(party.PostalAddress?.PostalZone),
      email: txt(party.Contact?.ElectronicMail),
      telefono: txt(party.Contact?.Telephone),
      jerarquia: cadenaPadres(located),
    },
    tipoCodigo,
    tipo: TIPOS_CONTRATO[tipoCodigo] ?? (tipoCodigo != null ? `Tipo ${tipoCodigo}` : undefined),
    importeSinIva: num(budget.TaxExclusiveAmount),
    importeConIva: num(budget.TotalAmount),
    valorEstimado: num(budget.EstimatedOverallContractAmount),
    cpv: [...cpvs],
    lugar: {
      // Provincia de ejecución; si el anuncio no la da, la del código postal del órgano.
      provincia: [...provincias][0] ?? provCp,
      provincias: [...new Set([...provincias, ...(provCp ? [provCp] : [])])],
      nuts: [...nutsSet][0] ?? txt(loc.CountrySubentityCode),
    },
    plazo: fechaLimite ? { fecha: fechaLimite, hora: horaLimite, nota: txt(plazo.Description) } : undefined,
    procedimientoCodigo: num(cfs.TenderingProcess?.ProcedureCode),
    documentos: documentos(cfs),
  };
}

export function parseFeed(xml) {
  const doc = parser.parse(xml);
  const feed = doc.feed ?? {};
  const links = arr(feed.link);
  return {
    actualizado: txt(feed.updated),
    siguiente: links.find((l) => l['@rel'] === 'next')?.['@href'],
    borradas: arr(feed['deleted-entry']).map((d) => d['@ref']).filter(Boolean),
    licitaciones: arr(feed.entry).map(entradaALicitacion),
  };
}
