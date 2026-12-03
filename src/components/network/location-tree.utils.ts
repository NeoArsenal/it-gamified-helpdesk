import { EstacionSesion, Ubicacion } from '@/types';

export interface StationNode {
  key: string;
  sede: string;
  local: string;
  departamento: string;
  estacion: string;
  codigoEstacion?: string | null;
  ubicacionId?: string;
  soloTI?: boolean;
  activos: any[];
  sesiones: EstacionSesion[];
}

export interface AreaNode {
  key: string;
  sede: string;
  local: string;
  nombre: string;
  estaciones: StationNode[];
  totalEquipos: number;
  totalSesiones: number;
}

export interface LocalNode {
  key: string;
  sede: string;
  nombre: string;
  areas: AreaNode[];
  totalEquipos: number;
  totalSesiones: number;
}

export interface SedeNode {
  key: string;
  nombre: string;
  locales: LocalNode[];
  totalEquipos: number;
  totalSesiones: number;
}

const norm = (val?: string | null, fallback = ''): string => {
  const cleaned = (val ?? '').trim();
  return cleaned || fallback;
};

const normKey = (val: string): string => val.trim().toLowerCase();

export const buildStationKey = (sede: string, local: string, departamento: string, estacion: string) =>
  `${normKey(sede)}::${normKey(local)}::${normKey(departamento)}::${normKey(estacion)}`;

/**
 * Combina Ubicaciones formales + Activos de Inventario + Sesiones en un árbol
 * jerárquico de 4 niveles: Sede → Local/Edificio → Área/Departamento → Estación/Puesto.
 * Garantiza sincronización total en vivo con el módulo de Inventario IT.
 */
export function buildLocationTree(
  ubicaciones: Ubicacion[],
  activos: any[],
  sesiones: EstacionSesion[]
): {
  sedes: SedeNode[];
  allStations: StationNode[];
  unassignedActivos: any[];
} {
  const stationMap = new Map<string, StationNode>();

  const ensureStation = (
    sedeRaw: string,
    localRaw: string | null | undefined,
    deptoRaw: string | null | undefined,
    estacionRaw: string | null | undefined,
    meta?: { ubicacionId?: string; codigoEstacion?: string | null; soloTI?: boolean }
  ): StationNode => {
    const sede = norm(sedeRaw, 'Sin Sede');
    const local = norm(localRaw, 'Principal');
    const departamento = norm(deptoRaw, 'General');
    const estacion = norm(estacionRaw, 'Estación General');
    const key = buildStationKey(sede, local, departamento, estacion);

    let node = stationMap.get(key);
    if (!node) {
      node = {
        key,
        sede,
        local,
        departamento,
        estacion,
        codigoEstacion: meta?.codigoEstacion ?? null,
        ubicacionId: meta?.ubicacionId,
        soloTI: meta?.soloTI ?? false,
        activos: [],
        sesiones: [],
      };
      stationMap.set(key, node);
    } else {
      if (meta?.ubicacionId && !node.ubicacionId) node.ubicacionId = meta.ubicacionId;
      if (meta?.codigoEstacion && !node.codigoEstacion) node.codigoEstacion = meta.codigoEstacion;
      if (meta?.soloTI !== undefined) node.soloTI = meta.soloTI;
    }
    return node;
  };

  // 1. Cargar todas las ubicaciones / estaciones formales registradas
  for (const u of ubicaciones) {
    if (!u.sede) continue;
    ensureStation(u.sede, u.local || 'Principal', u.departamento || 'General', u.area || 'Estación General', {
      ubicacionId: u.id,
      codigoEstacion: u.codigoEstacion,
      soloTI: !!u.soloTI,
    });
  }

  // 2. Vincular automáticamente todos los activos de Inventario IT
  const unassignedActivos: any[] = [];
  for (const a of activos) {
    const sede = (a.sede || '').trim();
    if (!sede) {
      unassignedActivos.push(a);
      continue;
    }
    const local = norm(a.local, 'Principal');
    const depto = norm(a.departamento, 'General');
    const est = norm(a.ubicacionTexto || a.ubicacion, depto);
    const station = ensureStation(sede, local, depto, est);
    station.activos.push(a);
  }

  // 3. Vincular todas las sesiones de usuarios / credenciales
  for (const s of sesiones) {
    if (!s.sede) continue;
    const station = ensureStation(
      s.sede,
      s.local || 'Principal',
      s.departamento || 'General',
      s.estacion || 'Estación General'
    );
    station.sesiones.push(s);
  }

  // 4. Agrupar en árbol de 4 niveles ordenado alfabéticamente
  const sedeMap = new Map<string, { nombre: string; localMap: Map<string, { nombre: string; areaMap: Map<string, { nombre: string; estaciones: StationNode[] }> }> }>();

  for (const st of stationMap.values()) {
    const sKey = normKey(st.sede);
    if (!sedeMap.has(sKey)) {
      sedeMap.set(sKey, { nombre: st.sede, localMap: new Map() });
    }
    const sedeEntry = sedeMap.get(sKey)!;

    const lKey = normKey(st.local);
    if (!sedeEntry.localMap.has(lKey)) {
      sedeEntry.localMap.set(lKey, { nombre: st.local, areaMap: new Map() });
    }
    const localEntry = sedeEntry.localMap.get(lKey)!;

    const aKey = normKey(st.departamento);
    if (!localEntry.areaMap.has(aKey)) {
      localEntry.areaMap.set(aKey, { nombre: st.departamento, estaciones: [] });
    }
    localEntry.areaMap.get(aKey)!.estaciones.push(st);
  }

  const sedes: SedeNode[] = [];
  for (const [sKey, sVal] of sedeMap.entries()) {
    const locales: LocalNode[] = [];
    for (const [lKey, lVal] of sVal.localMap.entries()) {
      const areas: AreaNode[] = [];
      for (const [aKey, aVal] of lVal.areaMap.entries()) {
        aVal.estaciones.sort((x, y) => {
          const codeX = x.codigoEstacion || x.estacion;
          const codeY = y.codigoEstacion || y.estacion;
          return codeX.localeCompare(codeY, 'es', { numeric: true });
        });
        const totalEquipos = aVal.estaciones.reduce((sum, st) => sum + st.activos.length, 0);
        const totalSesiones = aVal.estaciones.reduce((sum, st) => sum + st.sesiones.length, 0);
        areas.push({
          key: `${sKey}::${lKey}::${aKey}`,
          sede: sVal.nombre,
          local: lVal.nombre,
          nombre: aVal.nombre,
          estaciones: aVal.estaciones,
          totalEquipos,
          totalSesiones,
        });
      }
      areas.sort((x, y) => x.nombre.localeCompare(y.nombre, 'es', { numeric: true }));
      locales.push({
        key: `${sKey}::${lKey}`,
        sede: sVal.nombre,
        nombre: lVal.nombre,
        areas,
        totalEquipos: areas.reduce((sum, ar) => sum + ar.totalEquipos, 0),
        totalSesiones: areas.reduce((sum, ar) => sum + ar.totalSesiones, 0),
      });
    }
    locales.sort((x, y) => x.nombre.localeCompare(y.nombre, 'es', { numeric: true }));
    sedes.push({
      key: sKey,
      nombre: sVal.nombre,
      locales,
      totalEquipos: locales.reduce((sum, loc) => sum + loc.totalEquipos, 0),
      totalSesiones: locales.reduce((sum, loc) => sum + loc.totalSesiones, 0),
    });
  }

  sedes.sort((x, y) => x.nombre.localeCompare(y.nombre, 'es', { numeric: true }));
  const allStations = Array.from(stationMap.values()).sort((x, y) =>
    `${x.sede} ${x.local} ${x.departamento} ${x.estacion}`.localeCompare(
      `${y.sede} ${y.local} ${y.departamento} ${y.estacion}`,
      'es',
      { numeric: true }
    )
  );

  return { sedes, allStations, unassignedActivos };
}

export const TIPOS_EQUIPOS_SUGERIDOS = [
  'PC',
  'Laptop',
  'All-in-One',
  'NComputing',
  'Impresora',
  'Impresora Térmica',
  'Impresora Matricial',
  'Impresora Multifuncional',
  'Monitor',
  'Switch de Red',
  'Router / Access Point',
  'Disco Duro',
  'Memoria RAM',
  'Servidor',
  'POS',
  'Teléfono IP',
  'Otro',
];
