import React, { useState, useEffect, useMemo } from 'react';
import {
  MapPin, Layers, Building2, Monitor, KeyRound, Search, X, Plus,
  ChevronRight, ChevronDown, Globe, Mail, Eye, EyeOff, Copy, Check,
  Edit3, Package, RefreshCw, FolderTree, Table2, ShieldCheck, User, Trash2, Lock
} from 'lucide-react';
import { toast } from 'sonner';
import {
  getActivos, crearActivo, updateActivo,
  getUbicaciones, crearUbicacion, eliminarUbicacion, eliminarGrupoUbicaciones, renombrarGrupoUbicaciones,
  getSesiones, crearSesion, actualizarSesion, eliminarSesion,
  getCatalogos,
} from '@/services/api/api-client';
import { EstacionSesion, Ubicacion } from '@/types';
import { NetworkSkeleton } from '@/components/ui/Skeleton';
import { getDeviceIcon, getEstadoBadge } from '@/components/inventory/inventory.utils';
import { buildLocationTree, buildStationKey, StationNode } from '@/components/network/location-tree.utils';
import { StationDetailPanel } from '@/components/network/StationDetailPanel';
import { LocationFormModal } from '@/components/network/LocationFormModal';
import { SessionFormModal } from '@/components/network/SessionFormModal';
import { LinkAssetModal } from '@/components/network/LinkAssetModal';
import { EditAssetNetworkModal } from '@/components/network/EditAssetNetworkModal';
import { RenameLocationModal, RenameTarget } from '@/components/network/RenameLocationModal';

interface NetworkViewProps {
  userId?: string;
  onTicketResolved?: () => void;
}

const isGuid = (val?: string): boolean =>
  !!val && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val);

export function NetworkView({ userId }: NetworkViewProps) {
  const [activos, setActivos] = useState<any[]>([]);
  const [ubicaciones, setUbicaciones] = useState<Ubicacion[]>([]);
  const [sesiones, setSesiones] = useState<EstacionSesion[]>([]);
  const [tiposCatalogo, setTiposCatalogo] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Navegación principal
  const [viewMode, setViewMode] = useState<'ARBOL' | 'DIRECTORIO' | 'SESIONES'>('ARBOL');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterSedeDir, setFilterSedeDir] = useState('TODAS');
  const [filterTipoDir, setFilterTipoDir] = useState('TODOS');

  // Estado del árbol de 4 niveles
  const [treeSedeFilter, setTreeSedeFilter] = useState<string>('TODAS');
  const [expandedNodes, setExpandedNodes] = useState<Record<string, boolean>>({});
  const [selectedStationKey, setSelectedStationKey] = useState<string | null>(null);
  const [activeSubTab, setActiveSubTab] = useState<'EQUIPOS' | 'SESIONES'>('EQUIPOS');

  // Modales
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [locationModalDefaults, setLocationModalDefaults] = useState<{
    sede?: string; local?: string; departamento?: string;
  }>({});
  const [renameTarget, setRenameTarget] = useState<RenameTarget | null>(null);
  const [isSessionModalOpen, setIsSessionModalOpen] = useState(false);
  const [editingSesion, setEditingSesion] = useState<EstacionSesion | null>(null);
  const [isLinkAssetModalOpen, setIsLinkAssetModalOpen] = useState(false);
  const [editingAssetNet, setEditingAssetNet] = useState<any | null>(null);

  // Reveal passwords en Directorio de Sesiones
  const [revealedPwd, setRevealedPwd] = useState<Record<string, boolean>>({});

  const fetchAll = async (silent = false) => {
    if (!silent) setIsRefreshing(true);
    try {
      const [actData, ubiData, sesData, catData] = await Promise.all([
        getActivos().catch(() => []),
        getUbicaciones().catch(() => []),
        getSesiones().catch(() => []),
        getCatalogos().catch(() => ({ categoriasActivos: [] })),
      ]);
      setActivos(Array.isArray(actData) ? actData : []);
      setUbicaciones(Array.isArray(ubiData) ? ubiData : []);
      setSesiones(Array.isArray(sesData) ? sesData : []);
      if (catData?.categoriasActivos?.length) {
        setTiposCatalogo(catData.categoriasActivos);
      }
    } catch (err) {
      console.error('Error loading ubicaciones & red:', err);
      toast.error('No se pudo cargar la información de ubicaciones y equipos.');
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAll(true);
  }, []);

  // Construir árbol de 4 niveles sincronizado en tiempo real con Inventario IT
  const { sedes, allStations, unassignedActivos } = useMemo(
    () => buildLocationTree(ubicaciones, activos, sesiones),
    [ubicaciones, activos, sesiones]
  );

  // Auto-expandir primera sede/local/área al cargar por primera vez
  useEffect(() => {
    if (sedes.length > 0 && Object.keys(expandedNodes).length === 0) {
      const initial: Record<string, boolean> = {};
      sedes.forEach((s) => {
        initial[`sede:${s.key}`] = true;
        s.locales.forEach((l) => {
          initial[`local:${l.key}`] = true;
          l.areas.slice(0, 3).forEach((a) => {
            initial[`area:${a.key}`] = true;
          });
        });
      });
      setExpandedNodes(initial);
      if (!selectedStationKey && allStations.length > 0) {
        setSelectedStationKey(allStations[0].key);
      }
    }
  }, [sedes, allStations, expandedNodes, selectedStationKey]);

  const selectedStation: StationNode | null = useMemo(() => {
    if (!selectedStationKey) return null;
    return allStations.find((st) => st.key === selectedStationKey) || null;
  }, [allStations, selectedStationKey]);

  // Sugerencias únicas para el modal de nueva ubicación
  const existingSedes = useMemo(() => Array.from(new Set(sedes.map((s) => s.nombre))), [sedes]);
  const existingLocales = useMemo(
    () => Array.from(new Set(sedes.flatMap((s) => s.locales.map((l) => l.nombre)))),
    [sedes]
  );
  const existingAreas = useMemo(
    () => Array.from(new Set(sedes.flatMap((s) => s.locales.flatMap((l) => l.areas.map((a) => a.nombre))))),
    [sedes]
  );

  // Filtrado del árbol por Omnibox Search
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredTree = useMemo(() => {
    if (!normalizedQuery) return sedes;
    return sedes
      .map((sede) => {
        const sedeMatch = sede.nombre.toLowerCase().includes(normalizedQuery);
        const locales = sede.locales
          .map((local) => {
            const localMatch = local.nombre.toLowerCase().includes(normalizedQuery);
            const areas = local.areas
              .map((area) => {
                const areaMatch = area.nombre.toLowerCase().includes(normalizedQuery);
                const estaciones = area.estaciones.filter((st) => {
                  if (sedeMatch || localMatch || areaMatch) return true;
                  if (
                    st.estacion.toLowerCase().includes(normalizedQuery) ||
                    (st.codigoEstacion || '').toLowerCase().includes(normalizedQuery)
                  ) {
                    return true;
                  }
                  const hasMatchingAsset = st.activos.some((a) =>
                    [a.codigo, a.tipo, a.marca, a.modelo, a.numeroSerie, a.ipPrincipal, a.ipSecundaria, a.responsable]
                      .some((v) => (v || '').toLowerCase().includes(normalizedQuery))
                  );
                  if (hasMatchingAsset) return true;
                  const hasMatchingSession = st.sesiones.some((s) =>
                    [s.personaNombre, s.usuarioSistema, s.correo, s.ipAsignada, s.anexo]
                      .some((v) => (v || '').toLowerCase().includes(normalizedQuery))
                  );
                  return hasMatchingSession;
                });
                if (estaciones.length === 0) return null;
                return {
                  ...area,
                  estaciones,
                  totalEquipos: estaciones.reduce((sum, st) => sum + st.activos.length, 0),
                  totalSesiones: estaciones.reduce((sum, st) => sum + st.sesiones.length, 0),
                };
              })
              .filter(Boolean) as typeof local.areas;
            if (areas.length === 0) return null;
            return {
              ...local,
              areas,
              totalEquipos: areas.reduce((sum, a) => sum + a.totalEquipos, 0),
              totalSesiones: areas.reduce((sum, a) => sum + a.totalSesiones, 0),
            };
          })
          .filter(Boolean) as typeof sede.locales;
        if (locales.length === 0) return null;
        return {
          ...sede,
          locales,
          totalEquipos: locales.reduce((sum, l) => sum + l.totalEquipos, 0),
          totalSesiones: locales.reduce((sum, l) => sum + l.totalSesiones, 0),
        };
      })
      .filter(Boolean) as typeof sedes;
  }, [sedes, normalizedQuery]);

  // Directorio completo de equipos (sincronizado con Inventario + correos de sesiones de su estación)
  const sessionsByStationKey = useMemo(() => {
    const map = new Map<string, EstacionSesion[]>();
    for (const s of sesiones) {
      const k = buildStationKey(
        s.sede || 'Sin Sede',
        s.local || 'Principal',
        s.departamento || 'General',
        s.estacion || 'Estación General'
      );
      if (!map.has(k)) map.set(k, []);
      map.get(k)!.push(s);
    }
    return map;
  }, [sesiones]);

  const directoryActivos = useMemo(() => {
    return activos.filter((a) => {
      if (filterSedeDir !== 'TODAS' && (a.sede || '').toLowerCase() !== filterSedeDir.toLowerCase()) {
        return false;
      }
      if (filterTipoDir !== 'TODOS' && (a.tipo || '').trim().toLowerCase() !== filterTipoDir.trim().toLowerCase()) {
        return false;
      }
      if (!normalizedQuery) return true;
      const stKey = a.sede
        ? buildStationKey(a.sede, a.local || 'Principal', a.departamento || 'General', a.ubicacionTexto || a.ubicacion || a.departamento || 'General')
        : '';
      const stSessions = stKey ? sessionsByStationKey.get(stKey) || [] : [];
      const matchSession = stSessions.some((s) =>
        [s.personaNombre, s.correo, s.usuarioSistema, s.ipAsignada].some((v) =>
          (v || '').toLowerCase().includes(normalizedQuery)
        )
      );
      return (
        matchSession ||
        [
          a.codigo, a.tipo, a.marca, a.modelo, a.numeroSerie,
          a.sede, a.local, a.departamento, a.ubicacionTexto, a.ubicacion,
          a.ipPrincipal, a.ipSecundaria, a.responsable, a.observaciones,
        ].some((v) => (v || '').toLowerCase().includes(normalizedQuery))
      );
    });
  }, [activos, filterSedeDir, filterTipoDir, normalizedQuery, sessionsByStationKey]);

  // Directorio completo de sesiones
  const directorySesiones = useMemo(() => {
    return sesiones.filter((s) => {
      if (filterSedeDir !== 'TODAS' && (s.sede || '').toLowerCase() !== filterSedeDir.toLowerCase()) {
        return false;
      }
      if (!normalizedQuery) return true;
      return [
        s.personaNombre, s.usuarioSistema, s.correo, s.ipAsignada, s.anexo,
        s.sede, s.local, s.departamento, s.estacion, s.observaciones,
        s.activo?.codigo, s.activo?.tipo,
      ].some((v) => (v || '').toLowerCase().includes(normalizedQuery));
    });
  }, [sesiones, filterSedeDir, normalizedQuery]);

  // KPIs
  const totalConIp = useMemo(() => activos.filter((a) => !!a.ipPrincipal).length, [activos]);
  const tiposEnActivos = useMemo(
    () => Array.from(new Set(activos.map((a) => a.tipo).filter(Boolean))).sort(),
    [activos]
  );

  // Handlers CRUD
  const toggleNode = (nodeId: string) => {
    setExpandedNodes((prev) => ({ ...prev, [nodeId]: !prev[nodeId] }));
  };

  const handleExpandCollapseAll = (expand: boolean) => {
    const next: Record<string, boolean> = {};
    sedes.forEach((s) => {
      next[`sede:${s.key}`] = expand;
      s.locales.forEach((l) => {
        next[`local:${l.key}`] = expand;
        l.areas.forEach((a) => {
          next[`area:${a.key}`] = expand;
        });
      });
    });
    setExpandedNodes(next);
  };

  const handleCrearUbicacion = async (data: {
    sede: string; local: string; departamento: string; area: string; codigoEstacion?: string; soloTI?: boolean;
  }) => {
    try {
      await crearUbicacion(data);
      const newKey = buildStationKey(data.sede, data.local, data.departamento, data.area);
      toast.success(`Estación "${data.area}" creada en ${data.sede} › ${data.local}`);
      await fetchAll(true);
      setSelectedStationKey(newKey);
      setExpandedNodes((prev) => ({
        ...prev,
        [`sede:${data.sede.toLowerCase()}`]: true,
        [`local:${data.sede.toLowerCase()}::${data.local.toLowerCase()}`]: true,
        [`area:${data.sede.toLowerCase()}::${data.local.toLowerCase()}::${data.departamento.toLowerCase()}`]: true,
      }));
    } catch (err: any) {
      toast.error(err?.message || 'Error al crear la ubicación');
      throw err;
    }
  };

  const handleEliminarUbicacion = async (ubicacionId: string) => {
    if (!confirm('¿Eliminar esta estación del árbol de ubicaciones?')) return;
    try {
      await eliminarUbicacion(ubicacionId);
      toast.success('Estación eliminada');
      setSelectedStationKey(null);
      fetchAll(true);
    } catch (err: any) {
      toast.error(err?.message || 'No se pudo eliminar la estación');
    }
  };

  const handleEliminarGrupo = async (params: {
    sede: string; local?: string; departamento?: string; label: string;
  }) => {
    if (!confirm(`¿Eliminar por completo "${params.label}" y todas sus estaciones vacías?`)) return;
    try {
      const res = await eliminarGrupoUbicaciones({
        sede: params.sede,
        local: params.local,
        departamento: params.departamento,
      });
      toast.success(res.message || `"${params.label}" eliminado correctamente`);
      setSelectedStationKey(null);
      fetchAll(true);
    } catch (err: any) {
      toast.error(err?.message || 'No se pudo eliminar el grupo de ubicaciones');
    }
  };

  const handleRenombrarUbicacion = async (payload: {
    nivel: 'SEDE' | 'LOCAL' | 'DEPARTAMENTO' | 'ESTACION';
    sedeActual: string;
    localActual?: string;
    departamentoActual?: string;
    estacionActual?: string;
    nuevaSede?: string;
    nuevoLocal?: string;
    nuevoDepartamento?: string;
    nuevaEstacion?: string;
    nuevoCodigoEstacion?: string;
    nuevoSoloTI?: boolean;
  }) => {
    try {
      const res = await renombrarGrupoUbicaciones(payload);
      toast.success(
        `Actualizado (${res.ubicacionesActualizadas} estaciones, ${res.activosActualizados} equipos, ${res.sesionesActualizadas} sesiones)`
      );

      const finalSede = (payload.nuevaSede || payload.sedeActual).trim();
      const finalLocal = (payload.nuevoLocal || payload.localActual || 'Principal').trim();
      const finalDepto = (payload.nuevoDepartamento || payload.departamentoActual || '').trim();
      const finalEst = (payload.nuevaEstacion || payload.estacionActual || '').trim();

      await fetchAll(true);

      setExpandedNodes((prev) => ({
        ...prev,
        [`sede:${finalSede.toLowerCase()}`]: true,
        [`local:${finalSede.toLowerCase()}::${finalLocal.toLowerCase()}`]: true,
        ...(finalDepto
          ? { [`area:${finalSede.toLowerCase()}::${finalLocal.toLowerCase()}::${finalDepto.toLowerCase()}`]: true }
          : {}),
      }));

      if (payload.nivel === 'ESTACION' && finalDepto && finalEst) {
        setSelectedStationKey(buildStationKey(finalSede, finalLocal, finalDepto, finalEst));
      }
    } catch (err: any) {
      toast.error(err?.message || 'No se pudo actualizar la ubicación');
      throw err;
    }
  };

  const handleLinkExistingAsset = async (
    activoId: string,
    data: {
      sede: string; local: string; departamento: string; ubicacion: string;
      ipPrincipal: string; ipSecundaria: string; responsable?: string;
    }
  ) => {
    try {
      const payload: any = {
        sede: data.sede,
        local: data.local,
        departamento: data.departamento,
        ubicacion: data.ubicacion,
        ipPrincipal: data.ipPrincipal,
        ipSecundaria: data.ipSecundaria,
        estado: 'OPERATIVO',
      };
      if (data.responsable !== undefined) payload.responsable = data.responsable;
      if (isGuid(userId)) payload.tecnicoId = userId;

      await updateActivo(activoId, payload);
      toast.success('Equipo vinculado a la estación y sincronizado con Inventario IT');
      await fetchAll(true);
    } catch (err: any) {
      toast.error(err?.message || 'Error al vincular equipo');
      throw err;
    }
  };

  const handleCreateNewAssetHere = async (data: any) => {
    try {
      const payload: any = { ...data };
      if (isGuid(userId)) payload.registradoPorId = userId;
      await crearActivo(payload);
      toast.success(`Equipo ${data.codigo} registrado en Inventario IT y asignado a esta estación`);
      await fetchAll(true);
    } catch (err: any) {
      toast.error(err?.message || 'Error al crear equipo en inventario');
      throw err;
    }
  };

  const handleEditarEquipoRed = async (activoId: string, data: any) => {
    try {
      const payload: any = { ...data };
      if (isGuid(userId)) payload.tecnicoId = userId;
      await updateActivo(activoId, payload);
      toast.success('Datos de red y ubicación actualizados en Inventario IT');
      await fetchAll(true);
    } catch (err: any) {
      toast.error(err?.message || 'Error al actualizar el equipo');
      throw err;
    }
  };

  const handleDesvincularEquipo = async (activo: any) => {
    if (!confirm(`¿Retirar el equipo ${activo.codigo} de esta estación y devolverlo a Almacén TI?`)) return;
    try {
      const payload: any = {
        sede: '',
        local: '',
        departamento: '',
        ubicacion: '',
        estado: 'DISPONIBLE',
      };
      if (isGuid(userId)) payload.tecnicoId = userId;
      await updateActivo(activo.id, payload);
      toast.info(`Equipo ${activo.codigo} devuelto a Almacén TI`);
      fetchAll(true);
    } catch (err: any) {
      toast.error(err?.message || 'Error al desvincular equipo');
    }
  };

  const handleGuardarSesion = async (data: any) => {
    try {
      if (editingSesion) {
        await actualizarSesion(editingSesion.id, data);
        toast.success(`Sesión de ${data.personaNombre} actualizada`);
      } else {
        await crearSesion(data);
        toast.success(`Sesión de ${data.personaNombre} registrada`);
      }
      setEditingSesion(null);
      await fetchAll(true);
    } catch (err: any) {
      toast.error(err?.message || 'Error al guardar la sesión');
      throw err;
    }
  };

  const handleEliminarSesion = async (sesion: EstacionSesion) => {
    if (!confirm(`¿Eliminar la sesión de "${sesion.personaNombre}"?`)) return;
    try {
      await eliminarSesion(sesion.id);
      toast.success('Sesión eliminada');
      fetchAll(true);
    } catch (err: any) {
      toast.error(err?.message || 'Error al eliminar la sesión');
    }
  };

  const jumpToStation = (sede: string, local: string, depto: string, estacion: string, tab: 'EQUIPOS' | 'SESIONES') => {
    const key = buildStationKey(sede, local || 'Principal', depto || 'General', estacion || depto || 'General');
    setSelectedStationKey(key);
    setActiveSubTab(tab);
    setViewMode('ARBOL');
    setExpandedNodes((prev) => ({
      ...prev,
      [`sede:${sede.trim().toLowerCase()}`]: true,
      [`local:${sede.trim().toLowerCase()}::${(local || 'Principal').trim().toLowerCase()}`]: true,
      [`area:${sede.trim().toLowerCase()}::${(local || 'Principal').trim().toLowerCase()}::${(depto || 'General').trim().toLowerCase()}`]: true,
    }));
  };

  const copyText = (val: string, label: string) => {
    navigator.clipboard?.writeText(val);
    toast.success(`${label} copiado`, { duration: 1500 });
  };

  if (loading) {
    return <NetworkSkeleton />;
  }

  return (
    <div className="space-y-5 max-w-[1600px] mx-auto pb-8">
      {/* 1. CABECERA Y ACCIONES PRINCIPALES */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-indigo-50 border border-indigo-200/80 flex items-center justify-center text-indigo-600 shadow-2xs shrink-0">
            <FolderTree className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Ubicaciones, Equipos y Sesiones
            </h1>
            <p className="text-xs sm:text-sm text-slate-500">
              Mapa jerárquico de sedes, locales, áreas y estaciones sincronizado en vivo con <strong>Inventario IT</strong> (IPs, usuarios, correos y credenciales).
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => fetchAll(false)}
            disabled={isRefreshing}
            className="px-3 py-2 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 flex items-center gap-1.5 shadow-2xs cursor-pointer transition-all"
            title="Sincronizar con Inventario IT"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-indigo-500 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>Sincronizar</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setLocationModalDefaults({
                sede: selectedStation?.sede || '',
                local: selectedStation?.local || '',
                departamento: selectedStation?.departamento || '',
              });
              setIsLocationModalOpen(true);
            }}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-indigo-600/20 active:scale-95 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Nueva Estación / Ubicación</span>
          </button>
        </div>
      </div>

      {/* 2. BARRA DE KPIS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 shadow-2xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <MapPin className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Estaciones</p>
            <p className="text-xl font-black text-slate-900 leading-tight">{allStations.length}</p>
            <p className="text-[11px] text-slate-500">{sedes.length} sedes · {existingLocales.length} locales</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 shadow-2xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Monitor className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Equipos Ubicados</p>
            <p className="text-xl font-black text-slate-900 leading-tight">{activos.length - unassignedActivos.length}</p>
            <p className="text-[11px] text-slate-500">{unassignedActivos.length} en Almacén TI</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 shadow-2xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <Globe className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Equipos con IP</p>
            <p className="text-xl font-black text-slate-900 leading-tight">{totalConIp}</p>
            <p className="text-[11px] text-slate-500">de {activos.length} activos totales</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 shadow-2xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center shrink-0">
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Sesiones / Cuentas</p>
            <p className="text-xl font-black text-slate-900 leading-tight">{sesiones.length}</p>
            <p className="text-[11px] text-slate-500">Correos y accesos cifrados</p>
          </div>
        </div>
      </div>

      {/* 3. BARRA DE BÚSQUEDA GLOBAL + PESTAÑAS DE VISTA */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-3 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Tabs */}
        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl shrink-0 overflow-x-auto">
          <button
            type="button"
            onClick={() => setViewMode('ARBOL')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
              viewMode === 'ARBOL' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <FolderTree className="w-3.5 h-3.5 text-indigo-600" />
            <span>Árbol de Ubicaciones</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('DIRECTORIO')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
              viewMode === 'DIRECTORIO' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Table2 className="w-3.5 h-3.5 text-blue-600" />
            <span>Directorio Completo ({activos.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('SESIONES')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
              viewMode === 'SESIONES' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5 text-violet-600" />
            <span>Sesiones y Claves ({sesiones.length})</span>
          </button>
        </div>

        {/* Omnibox Search */}
        <div className="relative flex-1 max-w-xl">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar IP (10.0.0.17), correo, persona, usuario, código, NComputing, All-in-One, estación..."
            className="w-full pl-9.5 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-medium text-slate-800 placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 outline-none transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* ===================================================================== */}
      {/* VISTA 1: ÁRBOL DE 4 NIVELES + DETALLE DE ESTACIÓN (EQUIPOS / SESIONES) */}
      {/* ===================================================================== */}
      {viewMode === 'ARBOL' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Panel Izquierdo: Explorador Limpio de 4 Niveles */}
          <div className="lg:col-span-5 xl:col-span-4 bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden flex flex-col">
            {/* Header + Filtro rápido por Sede */}
            <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/80 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-black uppercase tracking-wider text-slate-500">
                  Sede › Piso / Local › Área › Estación
                </span>
                <div className="flex items-center gap-1 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => handleExpandCollapseAll(true)}
                    className="px-2 py-0.5 text-indigo-600 hover:bg-indigo-50 rounded-md cursor-pointer transition-colors"
                  >
                    Expandir
                  </button>
                  <span className="text-slate-300">·</span>
                  <button
                    type="button"
                    onClick={() => handleExpandCollapseAll(false)}
                    className="px-2 py-0.5 text-slate-500 hover:bg-slate-200/60 rounded-md cursor-pointer transition-colors"
                  >
                    Contraer
                  </button>
                </div>
              </div>

              {/* Pills de filtro rápido por Sede */}
              {sedes.length > 1 && (
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 custom-scrollbar">
                  <button
                    type="button"
                    onClick={() => setTreeSedeFilter('TODAS')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer shrink-0 ${
                      treeSedeFilter === 'TODAS'
                        ? 'bg-slate-900 text-white shadow-2xs'
                        : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    Todas
                  </button>
                  {sedes.map((s) => (
                    <button
                      key={s.key}
                      type="button"
                      onClick={() => setTreeSedeFilter(s.nombre)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer shrink-0 ${
                        treeSedeFilter.toLowerCase() === s.nombre.toLowerCase()
                          ? 'bg-indigo-600 text-white shadow-2xs'
                          : 'bg-white text-slate-600 border border-slate-200 hover:bg-indigo-50 hover:text-indigo-700'
                      }`}
                    >
                      {s.nombre}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="p-3 max-h-[680px] overflow-y-auto custom-scrollbar space-y-3">
              {filteredTree.filter(
                (s) => treeSedeFilter === 'TODAS' || s.nombre.toLowerCase() === treeSedeFilter.toLowerCase()
              ).length === 0 ? (
                <div className="py-12 px-4 text-center text-xs text-slate-400">
                  <MapPin className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                  <p className="font-bold text-slate-600">Sin resultados en el árbol</p>
                  <p className="mt-1">Crea tu primera estación o limpia el filtro de búsqueda.</p>
                </div>
              ) : (
                filteredTree
                  .filter((s) => treeSedeFilter === 'TODAS' || s.nombre.toLowerCase() === treeSedeFilter.toLowerCase())
                  .map((sede) => {
                    const sedeId = `sede:${sede.key}`;
                    const isSedeOpen = normalizedQuery ? true : !!expandedNodes[sedeId];
                    return (
                      <div key={sede.key} className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden">
                        {/* NIVEL 1: SEDE (Limpio y sobrio) */}
                        <div className="group flex items-center justify-between bg-slate-50/90 hover:bg-slate-100/70 px-3 py-2.5 border-b border-slate-100 transition-colors">
                          <button
                            type="button"
                            onClick={() => toggleNode(sedeId)}
                            className="flex items-center gap-2 text-left flex-1 min-w-0 cursor-pointer"
                          >
                            {isSedeOpen ? (
                              <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                            ) : (
                              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                            )}
                            <span className="w-6 h-6 rounded-lg bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
                              <MapPin className="w-3.5 h-3.5" />
                            </span>
                            <span className="font-black text-xs text-slate-900 uppercase tracking-tight truncate">
                              {sede.nombre}
                            </span>
                          </button>

                          <div className="flex items-center gap-1 shrink-0">
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white text-slate-600 border border-slate-200">
                              {sede.totalEquipos} eq
                            </span>
                            <button
                              type="button"
                              onClick={() => setRenameTarget({ nivel: 'SEDE', sedeActual: sede.nombre })}
                              className="p-1 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg cursor-pointer opacity-70 group-hover:opacity-100 transition-opacity"
                              title={`Renombrar sede "${sede.nombre}"`}
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setLocationModalDefaults({ sede: sede.nombre });
                                setIsLocationModalOpen(true);
                              }}
                              className="p-1 text-indigo-600 hover:bg-indigo-100/80 rounded-lg cursor-pointer"
                              title={`Agregar piso / estación en ${sede.nombre}`}
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                            {sede.totalEquipos === 0 && sede.totalSesiones === 0 && (
                              <button
                                type="button"
                                onClick={() => handleEliminarGrupo({ sede: sede.nombre, label: `Sede ${sede.nombre}` })}
                                className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                                title={`Eliminar sede vacía "${sede.nombre}"`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* NIVEL 2: PISO / LOCAL (Líneas limpias, sin cajas anidadas) */}
                        {isSedeOpen && (
                          <div className="py-1.5 px-2 space-y-1">
                            {sede.locales.map((local) => {
                              const localId = `local:${local.key}`;
                              const isLocalOpen = normalizedQuery ? true : !!expandedNodes[localId];
                              return (
                                <div key={local.key}>
                                  <div className="group flex items-center justify-between px-2 py-1.5 rounded-xl hover:bg-slate-50 transition-colors">
                                    <button
                                      type="button"
                                      onClick={() => toggleNode(localId)}
                                      className="flex items-center gap-2 text-left flex-1 min-w-0 cursor-pointer"
                                    >
                                      {isLocalOpen ? (
                                        <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                      ) : (
                                        <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                      )}
                                      <Layers className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                                      <span className="font-bold text-xs text-slate-800 truncate">{local.nombre}</span>
                                      {local.nombre.toLowerCase() === 'principal' && (
                                        <span className="text-[9px] font-semibold text-amber-700 bg-amber-50 border border-amber-200/80 px-1.5 py-0.2 rounded-md hidden sm:inline">
                                          renombrar
                                        </span>
                                      )}
                                    </button>

                                    <div className="flex items-center gap-0.5 shrink-0">
                                      {local.totalEquipos > 0 && (
                                        <span className="text-[10px] font-bold text-slate-500 mr-1">
                                          {local.totalEquipos}
                                        </span>
                                      )}
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setRenameTarget({
                                            nivel: 'LOCAL',
                                            sedeActual: sede.nombre,
                                            localActual: local.nombre,
                                          })
                                        }
                                        className="p-1 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg cursor-pointer transition-colors"
                                        title={`Renombrar "${local.nombre}" (ej: Primer Piso)`}
                                      >
                                        <Edit3 className="w-3 h-3" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setLocationModalDefaults({ sede: sede.nombre, local: local.nombre });
                                          setIsLocationModalOpen(true);
                                        }}
                                        className="p-1 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg cursor-pointer transition-colors"
                                        title={`Agregar área / estación en ${local.nombre}`}
                                      >
                                        <Plus className="w-3.5 h-3.5" />
                                      </button>
                                      {local.totalEquipos === 0 && local.totalSesiones === 0 && (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleEliminarGrupo({
                                              sede: sede.nombre,
                                              local: local.nombre,
                                              label: `${sede.nombre} › ${local.nombre}`,
                                            })
                                          }
                                          className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer transition-colors"
                                          title={`Eliminar "${local.nombre}"`}
                                        >
                                          <Trash2 className="w-3 h-3" />
                                        </button>
                                      )}
                                    </div>
                                  </div>

                                  {/* NIVEL 3: ÁREA / DEPARTAMENTO (Con guía vertical limpia) */}
                                  {isLocalOpen && (
                                    <div className="ml-4 pl-2.5 border-l border-slate-200/90 space-y-0.5 my-0.5">
                                      {local.areas.map((area) => {
                                        const areaId = `area:${area.key}`;
                                        const isAreaOpen = normalizedQuery ? true : !!expandedNodes[areaId];
                                        return (
                                          <div key={area.key}>
                                            <div className="group flex items-center justify-between px-2 py-1 rounded-lg hover:bg-slate-50 transition-colors">
                                              <button
                                                type="button"
                                                onClick={() => toggleNode(areaId)}
                                                className="flex items-center gap-1.5 text-left flex-1 min-w-0 cursor-pointer"
                                              >
                                                {isAreaOpen ? (
                                                  <ChevronDown className="w-3 h-3 text-slate-400 shrink-0" />
                                                ) : (
                                                  <ChevronRight className="w-3 h-3 text-slate-400 shrink-0" />
                                                )}
                                                <Building2 className="w-3 h-3 text-emerald-600 shrink-0" />
                                                <span className="font-bold text-[11px] text-slate-600 uppercase tracking-wide truncate">
                                                  {area.nombre}
                                                </span>
                                              </button>

                                              <div className="flex items-center gap-0.5 shrink-0 opacity-75 group-hover:opacity-100 transition-opacity">
                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    setRenameTarget({
                                                      nivel: 'DEPARTAMENTO',
                                                      sedeActual: sede.nombre,
                                                      localActual: local.nombre,
                                                      departamentoActual: area.nombre,
                                                    })
                                                  }
                                                  className="p-1 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-md cursor-pointer"
                                                  title={`Renombrar o mover "${area.nombre}" a otro piso`}
                                                >
                                                  <Edit3 className="w-3 h-3" />
                                                </button>
                                                <button
                                                  type="button"
                                                  onClick={() => {
                                                    setLocationModalDefaults({
                                                      sede: sede.nombre,
                                                      local: local.nombre,
                                                      departamento: area.nombre,
                                                    });
                                                    setIsLocationModalOpen(true);
                                                  }}
                                                  className="p-1 text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 rounded-md cursor-pointer"
                                                  title={`Nueva estación en ${area.nombre}`}
                                                >
                                                  <Plus className="w-3 h-3" />
                                                </button>
                                                {area.totalEquipos === 0 && area.totalSesiones === 0 && (
                                                  <button
                                                    type="button"
                                                    onClick={() =>
                                                      handleEliminarGrupo({
                                                        sede: sede.nombre,
                                                        local: local.nombre,
                                                        departamento: area.nombre,
                                                        label: `${area.nombre} (${local.nombre})`,
                                                      })
                                                    }
                                                    className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md cursor-pointer"
                                                    title={`Eliminar área vacía "${area.nombre}"`}
                                                  >
                                                    <Trash2 className="w-3 h-3" />
                                                  </button>
                                                )}
                                              </div>
                                            </div>

                                            {/* NIVEL 4: ESTACIÓN / PUESTO (Estilo moderno limpio con indicador lateral) */}
                                            {isAreaOpen && (
                                              <div className="ml-3.5 pl-2 border-l border-slate-200/70 space-y-0.5 my-0.5">
                                                {area.estaciones.map((st) => {
                                                  const isSelected = selectedStationKey === st.key;
                                                  const hasEq = st.activos.length > 0;
                                                  const hasSes = st.sesiones.length > 0;
                                                  return (
                                                    <div
                                                      key={st.key}
                                                      onClick={() => setSelectedStationKey(st.key)}
                                                      className={`group px-2.5 py-1.5 rounded-xl flex items-center justify-between gap-2 cursor-pointer transition-all ${
                                                        isSelected
                                                          ? 'bg-indigo-50/90 text-indigo-950 font-bold shadow-2xs ring-1 ring-indigo-200/90'
                                                          : 'text-slate-700 hover:bg-slate-50'
                                                      }`}
                                                    >
                                                      <div className="min-w-0 flex-1 flex items-center gap-1.5">
                                                        <span
                                                          className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                                            isSelected
                                                              ? 'bg-indigo-600'
                                                              : hasEq
                                                              ? 'bg-emerald-500'
                                                              : 'bg-slate-300'
                                                          }`}
                                                        />
                                                        {st.codigoEstacion && (
                                                          <span className="font-mono text-[10px] font-bold text-indigo-600 shrink-0">
                                                            {st.codigoEstacion}
                                                          </span>
                                                        )}
                                                        <span className="text-xs truncate">{st.estacion}</span>
                                                        {st.soloTI && (
                                                          <span
                                                            className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded text-[9px] font-bold bg-slate-800 text-amber-300 shrink-0"
                                                            title="Solo visible para TI (oculto en Portal de Tickets)"
                                                          >
                                                            <Lock className="w-2.5 h-2.5" /> TI
                                                          </span>
                                                        )}
                                                      </div>

                                                      {/* Contadores minimalistas + Editar/Mover */}
                                                      <div className="flex items-center gap-1 shrink-0">
                                                        <button
                                                          type="button"
                                                          onClick={(e) => {
                                                            e.stopPropagation();
                                                            setRenameTarget({
                                                              nivel: 'ESTACION',
                                                              sedeActual: st.sede,
                                                              localActual: st.local,
                                                              departamentoActual: st.departamento,
                                                              estacionActual: st.estacion,
                                                              codigoEstacionActual: st.codigoEstacion,
                                                              soloTIActual: st.soloTI,
                                                            });
                                                          }}
                                                          className="p-1 text-slate-400 hover:text-indigo-600 rounded opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                                                          title="Renombrar o mover estación"
                                                        >
                                                          <Edit3 className="w-3 h-3" />
                                                        </button>

                                                        <button
                                                          type="button"
                                                          onClick={(e) => {
                                                            e.stopPropagation();
                                                            setSelectedStationKey(st.key);
                                                            setActiveSubTab('EQUIPOS');
                                                          }}
                                                          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold transition-colors cursor-pointer ${
                                                            isSelected && activeSubTab === 'EQUIPOS'
                                                              ? 'bg-slate-900 text-white'
                                                              : hasEq
                                                              ? 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                                                              : 'text-slate-400 hover:bg-slate-100'
                                                          }`}
                                                          title="Equipos en esta estación"
                                                        >
                                                          <Monitor className="w-2.5 h-2.5" />
                                                          <span>{st.activos.length}</span>
                                                        </button>

                                                        <button
                                                          type="button"
                                                          onClick={(e) => {
                                                            e.stopPropagation();
                                                            setSelectedStationKey(st.key);
                                                            setActiveSubTab('SESIONES');
                                                          }}
                                                          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold transition-colors cursor-pointer ${
                                                            isSelected && activeSubTab === 'SESIONES'
                                                              ? 'bg-violet-700 text-white'
                                                              : hasSes
                                                              ? 'bg-violet-50 text-violet-700 hover:bg-violet-100'
                                                              : 'text-slate-400 hover:bg-slate-100'
                                                          }`}
                                                          title="Sesiones y credenciales en esta estación"
                                                        >
                                                          <KeyRound className="w-2.5 h-2.5" />
                                                          <span>{st.sesiones.length}</span>
                                                        </button>
                                                      </div>
                                                    </div>
                                                  );
                                                })}
                                              </div>
                                            )}
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })
              )}

              {/* Aviso de equipos en Almacén TI disponibles para vincular */}
              {unassignedActivos.length > 0 && (
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center gap-2 text-xs text-slate-600">
                  <Package className="w-4 h-4 text-amber-500 shrink-0" />
                  <span>
                    <strong className="text-slate-900">{unassignedActivos.length}</strong> equipos en Almacén TI listos para asignar.
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Panel Derecho: Detalle de Estación (Equipos + Sesiones) */}
          <div className="lg:col-span-7 xl:col-span-8">
            <StationDetailPanel
              station={selectedStation}
              activeSubTab={activeSubTab}
              setActiveSubTab={setActiveSubTab}
              onAgregarEquipo={() => setIsLinkAssetModalOpen(true)}
              onEditarEquipoRed={(a) => setEditingAssetNet(a)}
              onDesvincularEquipo={handleDesvincularEquipo}
              onAgregarSesion={() => {
                setEditingSesion(null);
                setIsSessionModalOpen(true);
              }}
              onEditarSesion={(s) => {
                setEditingSesion(s);
                setIsSessionModalOpen(true);
              }}
              onEliminarSesion={handleEliminarSesion}
              onEditarEstacion={
                selectedStation
                  ? () =>
                      setRenameTarget({
                        nivel: 'ESTACION',
                        sedeActual: selectedStation.sede,
                        localActual: selectedStation.local,
                        departamentoActual: selectedStation.departamento,
                        estacionActual: selectedStation.estacion,
                        codigoEstacionActual: selectedStation.codigoEstacion,
                        soloTIActual: selectedStation.soloTI,
                      })
                  : undefined
              }
              onEliminarUbicacion={handleEliminarUbicacion}
            />
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* VISTA 2: DIRECTORIO COMPLETO (EQUIPOS + IPS + UBICACIONES + CORREOS)  */}
      {/* ===================================================================== */}
      {viewMode === 'DIRECTORIO' && (
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 bg-slate-50/80 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <select
                value={filterSedeDir}
                onChange={(e) => setFilterSedeDir(e.target.value)}
                className="px-3 py-2 bg-white border border-slate-300 rounded-xl font-bold text-slate-700 outline-none cursor-pointer"
              >
                <option value="TODAS">Todas las Sedes</option>
                {existingSedes.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>

              <select
                value={filterTipoDir}
                onChange={(e) => setFilterTipoDir(e.target.value)}
                className="px-3 py-2 bg-white border border-slate-300 rounded-xl font-bold text-slate-700 outline-none cursor-pointer"
              >
                <option value="TODOS">Todos los Tipos (PC, Laptop, All-in-One, NComputing...)</option>
                {tiposEnActivos.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <span className="text-xs font-bold text-slate-500">
              Mostrando <strong className="text-slate-900">{directoryActivos.length}</strong> equipos
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-200 text-[10px] font-black uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-3">Código</th>
                  <th className="py-3 px-3">Tipo / Equipo</th>
                  <th className="py-3 px-3">Ubicación (4 Niveles)</th>
                  <th className="py-3 px-3">IP Principal / Sec.</th>
                  <th className="py-3 px-3">Persona / Correo de Estación</th>
                  <th className="py-3 px-3">Estado</th>
                  <th className="py-3 px-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {directoryActivos.map((a) => {
                  const stKey = a.sede
                    ? buildStationKey(a.sede, a.local || 'Principal', a.departamento || 'General', a.ubicacionTexto || a.ubicacion || a.departamento || 'General')
                    : '';
                  const stSessions = stKey ? sessionsByStationKey.get(stKey) || [] : [];
                  const primaryEmail = stSessions.find((s) => s.correo)?.correo;

                  return (
                    <tr key={a.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-3 font-mono font-black text-slate-900 whitespace-nowrap">
                        {a.codigo}
                        {a.numeroSerie && (
                          <span className="block text-[10px] text-slate-400 font-normal">S/N: {a.numeroSerie}</span>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2">
                          <div className="p-1.5 rounded-lg bg-slate-50 border border-slate-200 shrink-0">
                            {getDeviceIcon(a.tipo)}
                          </div>
                          <div>
                            <span className="font-bold text-slate-800 block">{a.tipo}</span>
                            <span className="text-[11px] text-slate-500">{a.marca || '—'} {a.modelo || ''}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        {a.sede ? (
                          <button
                            type="button"
                            onClick={() => jumpToStation(a.sede, a.local || 'Principal', a.departamento || 'General', a.ubicacionTexto || a.ubicacion || a.departamento || 'General', 'EQUIPOS')}
                            className="text-left group cursor-pointer"
                            title="Abrir estación en el árbol"
                          >
                            <span className="font-bold text-slate-800 group-hover:text-indigo-600 transition-colors block">
                              {a.sede} › {a.local || 'Principal'}
                            </span>
                            <span className="text-[11px] text-slate-500 block">
                              {a.departamento || 'General'} · <strong className="text-violet-700">{a.ubicacionTexto || a.ubicacion || 'General'}</strong>
                            </span>
                          </button>
                        ) : (
                          <span className="text-amber-700 font-semibold text-[11px]">Almacén TI (Sin asignar)</span>
                        )}
                      </td>
                      <td className="py-3 px-3 font-mono whitespace-nowrap">
                        {a.ipPrincipal ? (
                          <div className="space-y-0.5">
                            <button
                              type="button"
                              onClick={() => copyText(a.ipPrincipal, 'IP Principal')}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 font-bold cursor-pointer"
                            >
                              {a.ipPrincipal}
                            </button>
                            {a.ipSecundaria && (
                              <span className="block text-[10px] text-slate-500 pl-1">Sec: {a.ipSecundaria}</span>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-300 italic font-sans">Sin IP</span>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <div className="space-y-0.5">
                          <span className="font-semibold text-slate-800 flex items-center gap-1">
                            <User className="w-3 h-3 text-slate-400" />
                            {a.responsable || stSessions[0]?.personaNombre || <span className="text-slate-400 italic font-normal">Sin asignar</span>}
                          </span>
                          {primaryEmail && (
                            <span className="text-[11px] text-indigo-600 flex items-center gap-1">
                              <Mail className="w-3 h-3" /> {primaryEmail}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">{getEstadoBadge(a.estado)}</td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setEditingAssetNet(a)}
                          className="px-2.5 py-1.5 bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 rounded-lg font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <Edit3 className="w-3.5 h-3.5" /> Editar IP / Red
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {directoryActivos.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-400 italic">
                      No se encontraron equipos que coincidan con el filtro.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* VISTA 3: DIRECTORIO DE SESIONES, CORREOS Y CREDENCIALES               */}
      {/* ===================================================================== */}
      {viewMode === 'SESIONES' && (
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 bg-slate-50/80 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs">
              <select
                value={filterSedeDir}
                onChange={(e) => setFilterSedeDir(e.target.value)}
                className="px-3 py-2 bg-white border border-slate-300 rounded-xl font-bold text-slate-700 outline-none cursor-pointer"
              >
                <option value="TODAS">Todas las Sedes</option>
                {existingSedes.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <span className="text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 rounded-xl font-bold flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" /> Contraseñas cifradas AES-256 en BD
              </span>
            </div>
            <span className="text-xs font-bold text-slate-500">
              Total: <strong className="text-slate-900">{directorySesiones.length}</strong> sesiones
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-200 text-[10px] font-black uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-3">Persona</th>
                  <th className="py-3 px-3">Estación / Ubicación</th>
                  <th className="py-3 px-3">Usuario Windows</th>
                  <th className="py-3 px-3">Correo Corporativo</th>
                  <th className="py-3 px-3">Contraseña</th>
                  <th className="py-3 px-3">IP / Anexo</th>
                  <th className="py-3 px-3 text-right">Ir</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {directorySesiones.map((s) => {
                  const isRev = !!revealedPwd[s.id];
                  return (
                    <tr key={s.id} className="hover:bg-violet-50/30 transition-colors">
                      <td className="py-3 px-3 font-bold text-slate-900">
                        {s.personaNombre}
                        {s.activo && (
                          <span className="block text-[10px] text-indigo-600 font-semibold">
                            {s.activo.codigo} · {s.activo.tipo}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <span className="font-bold text-slate-800 block">
                          {s.sede} › {s.local || 'Principal'}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {s.departamento || 'General'} · <strong className="text-violet-700">{s.estacion || 'General'}</strong>
                        </span>
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-slate-700">
                        {s.usuarioSistema ? (
                          <button
                            type="button"
                            onClick={() => copyText(s.usuarioSistema!, 'Usuario')}
                            className="hover:text-blue-600 cursor-pointer flex items-center gap-1"
                          >
                            <span>{s.usuarioSistema}</span>
                            <Copy className="w-3 h-3 opacity-50" />
                          </button>
                        ) : '—'}
                      </td>
                      <td className="py-3 px-3">
                        {s.correo ? (
                          <button
                            type="button"
                            onClick={() => copyText(s.correo!, 'Correo')}
                            className="text-indigo-700 font-semibold hover:underline cursor-pointer flex items-center gap-1"
                          >
                            <span>{s.correo}</span>
                            <Copy className="w-3 h-3 opacity-50" />
                          </button>
                        ) : '—'}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        {s.password ? (
                          <div className="inline-flex items-center gap-1.5 bg-amber-50 border border-amber-200 px-2 py-1 rounded-lg">
                            <span className="font-mono font-bold text-slate-900">
                              {isRev ? s.password : '••••••••'}
                            </span>
                            <button
                              type="button"
                              onClick={() => setRevealedPwd((p) => ({ ...p, [s.id]: !p[s.id] }))}
                              className="text-slate-500 hover:text-amber-800 cursor-pointer"
                            >
                              {isRev ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            </button>
                            <button
                              type="button"
                              onClick={() => copyText(s.password!, 'Contraseña')}
                              className="text-slate-500 hover:text-amber-800 cursor-pointer"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-700 whitespace-nowrap">
                        {s.ipAsignada && (
                          <span className="inline-block px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 font-bold">
                            {s.ipAsignada}
                          </span>
                        )}
                        {s.anexo && <span className="block text-[10px] text-slate-500 mt-0.5">{s.anexo}</span>}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => jumpToStation(s.sede, s.local || 'Principal', s.departamento || 'General', s.estacion || 'General', 'SESIONES')}
                          className="px-2.5 py-1.5 bg-violet-50 hover:bg-violet-100 text-violet-700 rounded-lg font-bold cursor-pointer transition-colors"
                        >
                          Ver Estación
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {directorySesiones.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-400 italic">
                      Aún no hay sesiones registradas. Selecciona una estación en el Árbol de Ubicaciones y agrega la primera sesión.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODALES                                                               */}
      {/* ===================================================================== */}
      <LocationFormModal
        isOpen={isLocationModalOpen}
        onClose={() => setIsLocationModalOpen(false)}
        defaultValues={locationModalDefaults}
        existingSedes={existingSedes}
        existingLocales={existingLocales}
        existingAreas={existingAreas}
        onGuardar={handleCrearUbicacion}
      />

      <SessionFormModal
        isOpen={isSessionModalOpen}
        onClose={() => {
          setIsSessionModalOpen(false);
          setEditingSesion(null);
        }}
        station={selectedStation}
        editingSesion={editingSesion}
        onGuardar={handleGuardarSesion}
      />

      <LinkAssetModal
        isOpen={isLinkAssetModalOpen}
        onClose={() => setIsLinkAssetModalOpen(false)}
        station={selectedStation}
        allActivos={activos}
        tiposCatalogo={tiposCatalogo}
        onLinkExisting={handleLinkExistingAsset}
        onCreateNew={handleCreateNewAssetHere}
      />

      <EditAssetNetworkModal
        isOpen={!!editingAssetNet}
        onClose={() => setEditingAssetNet(null)}
        activo={editingAssetNet}
        onGuardar={handleEditarEquipoRed}
      />

      <RenameLocationModal
        isOpen={!!renameTarget}
        onClose={() => setRenameTarget(null)}
        target={renameTarget}
        existingLocales={existingLocales}
        existingAreas={existingAreas}
        onGuardar={handleRenombrarUbicacion}
      />
    </div>
  );
}
