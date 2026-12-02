import React, { useState, useMemo, useEffect } from 'react';
import {
  Search, Plus, Link2, Package, Globe, User, X, Check, Loader2, Sparkles
} from 'lucide-react';
import { StationNode, TIPOS_EQUIPOS_SUGERIDOS } from './location-tree.utils';
import { getDeviceIcon } from '../inventory/inventory.utils';

interface LinkAssetModalProps {
  isOpen: boolean;
  onClose: () => void;
  station: StationNode | null;
  allActivos: any[];
  tiposCatalogo: string[];
  onLinkExisting: (activoId: string, data: {
    sede: string;
    local: string;
    departamento: string;
    ubicacion: string;
    ipPrincipal: string;
    ipSecundaria: string;
    responsable?: string;
  }) => Promise<void>;
  onCreateNew: (data: {
    codigo: string;
    tipo: string;
    marca: string;
    modelo: string;
    numeroSerie: string;
    sede: string;
    local: string;
    departamento: string;
    ubicacion: string;
    ipPrincipal: string;
    ipSecundaria: string;
    responsable: string;
    observaciones: string;
    estado: string;
    fechaIngreso: string;
  }) => Promise<void>;
}

export function LinkAssetModal({
  isOpen,
  onClose,
  station,
  allActivos,
  tiposCatalogo,
  onLinkExisting,
  onCreateNew,
}: LinkAssetModalProps) {
  const [mode, setMode] = useState<'LINK' | 'CREATE'>('LINK');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [ipPrincipal, setIpPrincipal] = useState('');
  const [ipSecundaria, setIpSecundaria] = useState('');
  const [responsable, setResponsable] = useState('');
  const [saving, setSaving] = useState(false);

  // Campos de creación directa en Inventario
  const [codigo, setCodigo] = useState('');
  const [tipo, setTipo] = useState('PC');
  const [marca, setMarca] = useState('');
  const [modelo, setModelo] = useState('');
  const [numeroSerie, setNumeroSerie] = useState('');
  const [observaciones, setObservaciones] = useState('');

  const mergedTipos = useMemo(() => {
    const set = new Set<string>([...tiposCatalogo, ...TIPOS_EQUIPOS_SUGERIDOS]);
    return Array.from(set);
  }, [tiposCatalogo]);

  useEffect(() => {
    if (isOpen) {
      setMode('LINK');
      setSearch('');
      setSelectedId('');
      setIpPrincipal('');
      setIpSecundaria('');
      setResponsable('');
      setCodigo('');
      setTipo(mergedTipos[0] || 'PC');
      setMarca('');
      setModelo('');
      setNumeroSerie('');
      setObservaciones('');
    }
  }, [isOpen, mergedTipos]);

  const stationAssetIds = useMemo(
    () => new Set((station?.activos || []).map((a) => a.id)),
    [station]
  );

  const candidates = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allActivos
      .filter((a) => !stationAssetIds.has(a.id) && a.estado !== 'BAJA')
      .filter((a) => {
        if (!q) return true;
        return (
          (a.codigo || '').toLowerCase().includes(q) ||
          (a.tipo || '').toLowerCase().includes(q) ||
          (a.marca || '').toLowerCase().includes(q) ||
          (a.modelo || '').toLowerCase().includes(q) ||
          (a.numeroSerie || '').toLowerCase().includes(q) ||
          (a.responsable || '').toLowerCase().includes(q) ||
          (a.sede || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        // Primero los que están en Almacén TI (sin sede)
        const aUnassigned = !a.sede ? 0 : 1;
        const bUnassigned = !b.sede ? 0 : 1;
        if (aUnassigned !== bUnassigned) return aUnassigned - bUnassigned;
        return (a.codigo || '').localeCompare(b.codigo || '');
      });
  }, [allActivos, stationAssetIds, search]);

  if (!isOpen || !station) return null;

  const handleSelectCandidate = (a: any) => {
    setSelectedId(a.id);
    setIpPrincipal(a.ipPrincipal || '');
    setIpSecundaria(a.ipSecundaria || '');
    setResponsable(a.responsable || '');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (mode === 'LINK') {
        if (!selectedId) return;
        await onLinkExisting(selectedId, {
          sede: station.sede,
          local: station.local,
          departamento: station.departamento,
          ubicacion: station.estacion,
          ipPrincipal: ipPrincipal.trim(),
          ipSecundaria: ipSecundaria.trim(),
          responsable: responsable.trim() || undefined,
        });
      } else {
        if (!codigo.trim()) return;
        await onCreateNew({
          codigo: codigo.trim().toUpperCase(),
          tipo,
          marca: marca.trim(),
          modelo: modelo.trim(),
          numeroSerie: numeroSerie.trim().toUpperCase(),
          sede: station.sede,
          local: station.local,
          departamento: station.departamento,
          ubicacion: station.estacion,
          ipPrincipal: ipPrincipal.trim(),
          ipSecundaria: ipSecundaria.trim(),
          responsable: responsable.trim(),
          observaciones: observaciones.trim(),
          estado: 'OPERATIVO',
          fechaIngreso: new Date().toISOString(),
        });
      }
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-3 sm:p-4 animate-in fade-in duration-150">
      <div className="fixed inset-0" onClick={onClose} />
      <div className="relative z-10 bg-white rounded-3xl shadow-2xl border border-slate-200/90 w-full max-w-2xl overflow-hidden animate-in zoom-in-95 duration-150 flex flex-col max-h-[92vh]">
        <div className="p-4 sm:p-5 border-b border-slate-100 bg-slate-50/90 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-slate-800 text-base sm:text-lg tracking-tight">
                Agregar Equipo a Estación
              </h3>
              <p className="text-xs text-slate-500">
                {station.sede} › {station.local} › {station.departamento} › <strong>{station.estacion}</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Selector de Modo */}
        <div className="px-4 sm:px-6 pt-4 shrink-0">
          <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-2xl">
            <button
              type="button"
              onClick={() => setMode('LINK')}
              className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                mode === 'LINK' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Link2 className="w-3.5 h-3.5 text-blue-600" />
              <span>Vincular del Inventario IT</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('CREATE')}
              className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                mode === 'CREATE' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Plus className="w-3.5 h-3.5 text-emerald-600" />
              <span>Registrar Equipo Nuevo</span>
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 overflow-y-auto custom-scrollbar flex-1">
          {mode === 'LINK' ? (
            <>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar por código, tipo (PC, Laptop, All-in-One, NComputing, Impresora), marca o serie..."
                  className="w-full pl-9.5 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm font-medium text-slate-800 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>

              <div className="max-h-52 overflow-y-auto border border-slate-200 rounded-2xl divide-y divide-slate-100 custom-scrollbar">
                {candidates.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-400">
                    No se encontraron equipos disponibles. Puedes usar la pestaña <strong>Registrar Equipo Nuevo</strong>.
                  </div>
                ) : (
                  candidates.slice(0, 40).map((a) => {
                    const isSelected = selectedId === a.id;
                    return (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => handleSelectCandidate(a)}
                        className={`w-full text-left p-3 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                          isSelected ? 'bg-blue-50/90 ring-1 ring-inset ring-blue-300' : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="p-2 rounded-xl bg-white border border-slate-200 shrink-0">
                            {getDeviceIcon(a.tipo)}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold text-xs text-slate-900">{a.codigo}</span>
                              <span className="text-xs font-bold text-slate-700 truncate">{a.tipo}</span>
                            </div>
                            <p className="text-[11px] text-slate-500 truncate">
                              {a.marca || '—'} {a.modelo || ''} {a.numeroSerie ? `· S/N: ${a.numeroSerie}` : ''}
                            </p>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          {!a.sede ? (
                            <span className="inline-block px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                              En Almacén TI
                            </span>
                          ) : (
                            <span className="inline-block px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-semibold">
                              Actual: {a.sede}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </>
          ) : (
            <div className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-slate-700">
                      Código Patrimonial <span className="text-red-500">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setCodigo(`ACT-${Math.floor(1000 + Math.random() * 9000)}`)}
                      className="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-100 flex items-center gap-1 cursor-pointer"
                    >
                      <Sparkles className="w-3 h-3" /> Auto
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    value={codigo}
                    onChange={(e) => setCodigo(e.target.value)}
                    placeholder="Ej: 5995 o PC-045"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm font-mono font-bold text-slate-800 uppercase focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Tipo de Equipo <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={tipo}
                    onChange={(e) => setTipo(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm font-bold text-slate-800 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none cursor-pointer"
                  >
                    {mergedTipos.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Marca</label>
                  <input
                    type="text"
                    value={marca}
                    onChange={(e) => setMarca(e.target.value)}
                    placeholder="HP, EPSON, NComputing..."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-800 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Modelo</label>
                  <input
                    type="text"
                    value={modelo}
                    onChange={(e) => setModelo(e.target.value)}
                    placeholder="L300, TM-T20II, ProOne..."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-800 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">N° Serie (S/N)</label>
                  <input
                    type="text"
                    value={numeroSerie}
                    onChange={(e) => setNumeroSerie(e.target.value)}
                    placeholder="Serie de fábrica"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-800 uppercase focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Campos compartidos de Red y Responsable */}
          <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-3.5 space-y-3">
            <p className="text-[11px] font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-blue-600" /> Configuración de Red y Custodio en esta Estación
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">IP Principal</label>
                <input
                  type="text"
                  value={ipPrincipal}
                  onChange={(e) => setIpPrincipal(e.target.value)}
                  placeholder="Ej: 10.0.0.17"
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">IP Secundaria</label>
                <input
                  type="text"
                  value={ipSecundaria}
                  onChange={(e) => setIpSecundaria(e.target.value)}
                  placeholder="Ej: 192.168.1.6"
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                  <User className="w-3 h-3 text-slate-400" /> Persona / Custodio
                </label>
                <input
                  type="text"
                  value={responsable}
                  onChange={(e) => setResponsable(e.target.value)}
                  placeholder="Nombre del usuario"
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
            </div>
            {mode === 'CREATE' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Observaciones</label>
                <input
                  type="text"
                  value={observaciones}
                  onChange={(e) => setObservaciones(e.target.value)}
                  placeholder="Notas técnicas opcionales..."
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-medium text-slate-800 focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving || (mode === 'LINK' ? !selectedId : !codigo.trim())}
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold shadow-md shadow-blue-600/20 transition-all cursor-pointer active:scale-95 flex items-center gap-1.5 disabled:opacity-50"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              <span>
                {saving
                  ? 'Guardando...'
                  : mode === 'LINK'
                  ? 'Vincular a esta Estación'
                  : 'Crear en Inventario y Vincular'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
