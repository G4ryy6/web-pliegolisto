// Provincia a partir de los dos primeros dígitos del código postal (INE).
export const PROVINCIAS_CP = {
  '01': 'Araba/Álava', '02': 'Albacete', '03': 'Alicante', '04': 'Almería', '05': 'Ávila',
  '06': 'Badajoz', '07': 'Illes Balears', '08': 'Barcelona', '09': 'Burgos', 10: 'Cáceres',
  11: 'Cádiz', 12: 'Castellón', 13: 'Ciudad Real', 14: 'Córdoba', 15: 'A Coruña',
  16: 'Cuenca', 17: 'Girona', 18: 'Granada', 19: 'Guadalajara', 20: 'Gipuzkoa',
  21: 'Huelva', 22: 'Huesca', 23: 'Jaén', 24: 'León', 25: 'Lleida',
  26: 'La Rioja', 27: 'Lugo', 28: 'Madrid', 29: 'Málaga', 30: 'Murcia',
  31: 'Navarra', 32: 'Ourense', 33: 'Asturias', 34: 'Palencia', 35: 'Las Palmas',
  36: 'Pontevedra', 37: 'Salamanca', 38: 'Santa Cruz de Tenerife', 39: 'Cantabria', 40: 'Segovia',
  41: 'Sevilla', 42: 'Soria', 43: 'Tarragona', 44: 'Teruel', 45: 'Toledo',
  46: 'Valencia', 47: 'Valladolid', 48: 'Bizkaia', 49: 'Zamora', 50: 'Zaragoza',
  51: 'Ceuta', 52: 'Melilla',
};

export const provinciaDeCp = (cp) => (cp ? PROVINCIAS_CP[String(cp).padStart(5, '0').slice(0, 2)] : undefined);

// Provincia a partir del código NUTS 3 (NUTS-2021) del lugar de ejecución.
export const PROVINCIAS_NUTS = {
  ES111: 'A Coruña', ES112: 'Lugo', ES113: 'Ourense', ES114: 'Pontevedra',
  ES120: 'Asturias', ES130: 'Cantabria',
  ES211: 'Araba/Álava', ES212: 'Gipuzkoa', ES213: 'Bizkaia',
  ES220: 'Navarra', ES230: 'La Rioja',
  ES241: 'Huesca', ES242: 'Teruel', ES243: 'Zaragoza',
  ES300: 'Madrid',
  ES411: 'Ávila', ES412: 'Burgos', ES413: 'León', ES414: 'Palencia', ES415: 'Salamanca',
  ES416: 'Segovia', ES417: 'Soria', ES418: 'Valladolid', ES419: 'Zamora',
  ES421: 'Albacete', ES422: 'Ciudad Real', ES423: 'Cuenca', ES424: 'Guadalajara', ES425: 'Toledo',
  ES431: 'Badajoz', ES432: 'Cáceres',
  ES511: 'Barcelona', ES512: 'Girona', ES513: 'Lleida', ES514: 'Tarragona',
  ES521: 'Alicante', ES522: 'Castellón', ES523: 'Valencia',
  ES531: 'Illes Balears', ES532: 'Illes Balears', ES533: 'Illes Balears',
  ES611: 'Almería', ES612: 'Cádiz', ES613: 'Córdoba', ES614: 'Granada',
  ES615: 'Huelva', ES616: 'Jaén', ES617: 'Málaga', ES618: 'Sevilla',
  ES620: 'Murcia', ES630: 'Ceuta', ES640: 'Melilla',
  ES703: 'Santa Cruz de Tenerife', ES704: 'Las Palmas', ES705: 'Las Palmas', ES706: 'Santa Cruz de Tenerife',
  ES707: 'Santa Cruz de Tenerife', ES708: 'Las Palmas', ES709: 'Santa Cruz de Tenerife',
};

export const provinciaDeNuts = (nuts) => (nuts ? PROVINCIAS_NUTS[nuts] : undefined);

const norm = (s) =>
  String(s ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();

// "Alicante" == "Alicante/Alacant", "Valencia" == "València", "Araba" == "Araba/Álava"
export function mismaProvincia(a, b) {
  const pa = norm(a).split('/').map((x) => x.trim());
  const pb = norm(b).split('/').map((x) => x.trim());
  return pa.some((x) => x && pb.includes(x));
}
