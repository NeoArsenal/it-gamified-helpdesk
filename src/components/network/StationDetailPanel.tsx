import React, { useState } from 'react';
import {
  Monitor, KeyRound, Plus, Globe, Mail, User, Eye, EyeOff, Copy, Check,
  Edit3, Trash2, Unlink, Phone, Laptop, Building2, Layers, MapPin, ShieldCheck, Wrench, Lock
} from 'lucide-react';
import { toast } from 'sonner';
import { EstacionSesion } from '@/types';
import { StationNode } from './location-tree.utils';
import { getDeviceIcon, getEstadoBadge } from '../inventory/inventory.utils';

interface StationDetailPanelProps {
  station: StationNode | null;
  activeSubTab: 'EQUIPOS' | 'SESIONES';
  setActiveSubTab: (tab: 'EQUIPOS' | 'SESIONES') => void;
  onAgregarEquipo: () => void;
  onEditarEquipoRed: (activo: any) => void;
  onDesvincularEquipo: (activo: any) => void;
  onAgregarSesion: () => void;
  onEditarSesion: (sesion: EstacionSesion) => void;
  onEliminarSesion: (sesion: EstacionSesion) => void;
  onEditarEstacion?: () => void;
  onEliminarUbicacion?: (ubicacionId: string) => void;
}

export function StationDetailPanel({
  station,
  activeSubTab,
  setActiveSubTab,
  onAgregarEquipo,
  onEditarEquipoRed,
  onDesvincularEquipo,
  onAgregarSesion,
  onEditarSesion,
  onEliminarSesion,
  onEditarEstacion,
  onEliminarUbicacion,
}: StationDetailPanelProps) {
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const toggleReveal = (id: string) => {
    setRevealedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCopy = (value: string, key: string, label: string) => {
    if (!value) return;
    navigator.clipboard?.writeText(value);
    setCopiedKey(key);
    toast.success(`${label} copiado al portapapeles`, { duration: 1800 });
    setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
  };

  if (!station) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs p-10 flex flex-col items-center justify-center text-center min-h-[420px]">
        <div className="w-16 h-16 rounded-3xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-500 mb-4">
          <MapPin className="w-8 h-8" />
        </div>
        <h3 className="text-lg font-black text-slate-800 tracking-tight">
          Selecciona una Estación en el Árbol
        </h3>
        <p className="text-xs sm:text-sm text-slate-500 max-w-md mt-1.5 leading-relaxed">
          Explora la estructura de <strong>Sede → Local → Área → Estación</strong> para ver todos los equipos sincronizados del inventario (PCs, Laptops, All-in-One, NComputing, Impresoras), sus IPs y las sesiones con correo y contraseñas del puesto.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden flex flex-col min-h-[520px]">
      {/* Header de la Estación */}
      <div className="p-4 sm:p-5 border-b border-slate-100 bg-slate-50/70">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            {/* Breadcrumb limpio de 4 niveles */}
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-slate-500 mb-1.5">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white text-slate-700 border border-slate-200/90 shadow-2xs">
                <MapPin className="w-3 h-3 text-indigo-500" /> {station.sede}
              </span>
              <span className="text-slate-300">/</span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white text-slate-700 border border-slate-200/90 shadow-2xs">
                <Layers className="w-3 h-3 text-amber-500" /> {station.local}
              </span>
              <span className="text-slate-300">/</span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white text-slate-700 border border-slate-200/90 shadow-2xs">
                <Building2 className="w-3 h-3 text-emerald-600" /> {station.departamento}
              </span>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {station.codigoEstacion && (
                <span className="px-2 py-0.5 rounded-lg bg-indigo-50 text-indigo-700 font-mono text-xs font-black border border-indigo-200/80">
                  {station.codigoEstacion}
                </span>
              )}
              <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight truncate">
                {station.estacion}
              </h2>
              {station.soloTI && (
                <span
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-900 text-amber-300 border border-slate-700"
                  title="Esta estación solo es visible para TI y está oculta en el Portal de Tickets"
                >
                  <Lock className="w-2.5 h-2.5" /> Solo TI
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onEditarEstacion && (
              <button
                type="button"
                onClick={onEditarEstacion}
                className="px-3 py-2 bg-white hover:bg-slate-100 text-slate-600 hover:text-indigo-700 border border-slate-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Renombrar o mover esta estación a otro piso/área"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Mover / Editar</span>
              </button>
            )}
            {activeSubTab === 'EQUIPOS' ? (
              <button
                type="button"
                onClick={onAgregarEquipo}
                className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm shadow-blue-600/20 transition-all active:scale-95 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Agregar Equipo</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onAgregarSesion}
                className="px-3.5 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm shadow-violet-600/20 transition-all active:scale-95 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Agregar Sesión</span>
              </button>
            )}

            {station.ubicacionId && station.activos.length === 0 && station.sesiones.length === 0 && onEliminarUbicacion && (
              <button
                type="button"
                onClick={() => onEliminarUbicacion(station.ubicacionId!)}
                className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl border border-slate-200 transition-colors cursor-pointer"
                title="Eliminar estación vacía"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Sub-pestañas: Equipos | Sesiones */}
        <div className="mt-4 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveSubTab('EQUIPOS')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              activeSubTab === 'EQUIPOS'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <Monitor className="w-3.5 h-3.5" />
            <span>Equipos</span>
            <span className={`px-1.5 py-0.2 rounded-md text-[10px] font-extrabold ${
              activeSubTab === 'EQUIPOS' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
            }`}>
              {station.activos.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('SESIONES')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              activeSubTab === 'SESIONES'
                ? 'bg-violet-700 text-white shadow-sm'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>Sesiones y Credenciales</span>
            <span className={`px-1.5 py-0.2 rounded-md text-[10px] font-extrabold ${
              activeSubTab === 'SESIONES' ? 'bg-white/20 text-white' : 'bg-violet-50 text-violet-700'
            }`}>
              {station.sesiones.length}
            </span>
          </button>
        </div>
      </div>

      {/* Cuerpo del Panel */}
      <div className="p-4 sm:p-5 flex-1 overflow-x-auto">
        {activeSubTab === 'EQUIPOS' ? (
          station.activos.length === 0 ? (
            <div className="py-12 text-center border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50/50">
              <Monitor className="w-9 h-9 text-slate-300 mx-auto mb-2.5" />
              <p className="font-bold text-slate-700 text-sm">No hay equipos registrados en esta estación</p>
              <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                Vincula un equipo desde el Inventario IT (PC, Laptop, All-in-One, NComputing, Impresora) o registra uno nuevo aquí mismo.
              </p>
              <button
                type="button"
                onClick={onAgregarEquipo}
                className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Agregar Equipo
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto border border-slate-200/80 rounded-2xl">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-black uppercase tracking-wider text-slate-500">
                    <th className="py-2.5 px-3">Código</th>
                    <th className="py-2.5 px-3">Descripción / Tipo</th>
                    <th className="py-2.5 px-3">Marca & Modelo</th>
                    <th className="py-2.5 px-3">Serie (S/N)</th>
                    <th className="py-2.5 px-3">IP Principal</th>
                    <th className="py-2.5 px-3">IP Secundaria</th>
                    <th className="py-2.5 px-3">Persona / Estado</th>
                    <th className="py-2.5 px-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {station.activos.map((a) => (
                    <tr key={a.id} className="hover:bg-blue-50/30 transition-colors">
                      <td className="py-3 px-3 font-mono font-black text-slate-900 whitespace-nowrap">
                        {a.codigo}
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2">
                          <div className="p-1.5 rounded-lg bg-slate-50 border border-slate-200/80 shrink-0">
                            {getDeviceIcon(a.tipo)}
                          </div>
                          <span className="font-bold text-slate-800 whitespace-nowrap">{a.tipo}</span>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-slate-700">
                        <span className="font-bold">{a.marca || '—'}</span>{' '}
                        <span className="text-slate-500">{a.modelo || ''}</span>
                      </td>
                      <td className="py-3 px-3 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                        {a.numeroSerie || <span className="text-slate-300">S/N</span>}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        {a.ipPrincipal ? (
                          <button
                            type="button"
                            onClick={() => handleCopy(a.ipPrincipal, `ip1-${a.id}`, 'IP Principal')}
                            className="inline-flex items-center gap-1 font-mono font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 px-2 py-0.5 rounded-lg cursor-pointer transition-colors"
                            title="Clic para copiar IP Principal"
                          >
                            <span>{a.ipPrincipal}</span>
                            {copiedKey === `ip1-${a.id}` ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-2.5 h-2.5 opacity-60" />}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onEditarEquipoRed(a)}
                            className="text-[11px] text-slate-400 hover:text-blue-600 italic cursor-pointer"
                          >
                            + Asignar IP
                          </button>
                        )}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        {a.ipSecundaria ? (
                          <button
                            type="button"
                            onClick={() => handleCopy(a.ipSecundaria, `ip2-${a.id}`, 'IP Secundaria')}
                            className="inline-flex items-center gap-1 font-mono font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 px-2 py-0.5 rounded-lg cursor-pointer transition-colors"
                            title="Clic para copiar IP Secundaria"
                          >
                            <span>{a.ipSecundaria}</span>
                          </button>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex flex-col gap-1">
                          {a.estado === 'REPARACION' || a.estado === 'TALLER_EXTERNO' ? (
                            <span className={`inline-flex items-center gap-1 text-[11px] font-bold ${
                              a.estado === 'TALLER_EXTERNO' ? 'text-orange-700' : 'text-amber-700'
                            }`}>
                              <Wrench className="w-3 h-3" /> {a.estado === 'TALLER_EXTERNO' ? 'Taller Externo' : 'Área Sistemas'}
                            </span>
                          ) : (
                            <span className="text-[11px] font-semibold text-slate-700 truncate max-w-[130px]">
                              {a.responsable || <span className="text-slate-400 italic font-normal">Sin custodio</span>}
                            </span>
                          )}
                          <div className="scale-90 origin-left">{getEstadoBadge(a.estado)}</div>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEditarEquipoRed(a)}
                            className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                            title="Editar IP, persona o ubicación"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDesvincularEquipo(a)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            title="Retirar de esta estación (devolver a Almacén TI)"
                          >
                            <Unlink className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : station.sesiones.length === 0 ? (
          <div className="py-12 text-center border-2 border-dashed border-violet-200/80 rounded-2xl bg-violet-50/30">
            <KeyRound className="w-9 h-9 text-violet-300 mx-auto mb-2.5" />
            <p className="font-bold text-slate-700 text-sm">No hay sesiones / cuentas registradas en esta estación</p>
            <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
              Registra quién usa este puesto, su usuario de Windows/Dominio, correo corporativo, contraseña cifrada e IP asignada.
            </p>
            <button
              type="button"
              onClick={onAgregarSesion}
              className="mt-4 px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Registrar Sesión
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-3.5">
            {station.sesiones.map((s) => {
              const isRevealed = !!revealedIds[s.id];
              return (
                <div
                  key={s.id}
                  className={`rounded-2xl border p-4 transition-all ${
                    s.activa
                      ? 'bg-white border-slate-200/90 hover:border-violet-300 shadow-2xs'
                      : 'bg-slate-50/80 border-slate-200/60 opacity-75'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-violet-50 border border-violet-200 flex items-center justify-center text-violet-700 font-black text-sm shrink-0">
                        {(s.personaNombre || 'U').charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h4 className="font-black text-slate-800 text-sm truncate">{s.personaNombre}</h4>
                          <span className={`px-1.5 py-0.2 rounded-full text-[9px] font-bold uppercase ${
                            s.activa ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-200 text-slate-600'
                          }`}>
                            {s.activa ? 'Activa' : 'Inactiva'}
                          </span>
                        </div>
                        {s.activo && (
                          <p className="text-[11px] text-indigo-600 font-semibold flex items-center gap-1 mt-0.5 truncate">
                            <Laptop className="w-3 h-3 shrink-0" />
                            <span>{s.activo.codigo} · {s.activo.tipo}</span>
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onEditarSesion(s)}
                        className="p-1.5 text-slate-400 hover:text-violet-600 hover:bg-violet-50 rounded-lg transition-colors cursor-pointer"
                        title="Editar sesión"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onEliminarSesion(s)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                        title="Eliminar sesión"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-3 space-y-2 text-xs">
                    {/* Usuario Windows */}
                    <div className="flex items-center justify-between gap-2 bg-slate-50 rounded-xl px-3 py-2 border border-slate-100">
                      <span className="text-slate-500 flex items-center gap-1.5 shrink-0">
                        <ShieldCheck className="w-3.5 h-3.5 text-blue-500" /> Usuario:
                      </span>
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="font-mono font-bold text-slate-800 truncate">
                          {s.usuarioSistema || <span className="text-slate-400 italic font-sans font-normal">No definido</span>}
                        </span>
                        {s.usuarioSistema && (
                          <button
                            type="button"
                            onClick={() => handleCopy(s.usuarioSistema!, `usr-${s.id}`, 'Usuario')}
                            className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                            title="Copiar usuario"
                          >
                            {copiedKey === `usr-${s.id}` ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Correo */}
                    <div className="flex items-center justify-between gap-2 bg-slate-50 rounded-xl px-3 py-2 border border-slate-100">
                      <span className="text-slate-500 flex items-center gap-1.5 shrink-0">
                        <Mail className="w-3.5 h-3.5 text-indigo-500" /> Correo:
                      </span>
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="font-semibold text-slate-800 truncate">
                          {s.correo || <span className="text-slate-400 italic font-normal">Sin correo</span>}
                        </span>
                        {s.correo && (
                          <button
                            type="button"
                            onClick={() => handleCopy(s.correo!, `mail-${s.id}`, 'Correo')}
                            className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                            title="Copiar correo"
                          >
                            {copiedKey === `mail-${s.id}` ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Contraseña cifrada */}
                    <div className="flex items-center justify-between gap-2 bg-amber-50/50 rounded-xl px-3 py-2 border border-amber-200/60">
                      <span className="text-amber-900 flex items-center gap-1.5 shrink-0 font-semibold">
                        <KeyRound className="w-3.5 h-3.5 text-amber-600" /> Clave:
                      </span>
                      <div className="flex items-center gap-1 min-w-0">
                        <span className="font-mono font-bold text-slate-900 truncate">
                          {s.password ? (isRevealed ? s.password : '••••••••••') : <span className="text-slate-400 italic font-sans font-normal">Sin clave</span>}
                        </span>
                        {s.password && (
                          <>
                            <button
                              type="button"
                              onClick={() => toggleReveal(s.id)}
                              className="p-1 text-slate-500 hover:text-amber-700 cursor-pointer"
                              title={isRevealed ? 'Ocultar clave' : 'Mostrar clave'}
                            >
                              {isRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCopy(s.password!, `pwd-${s.id}`, 'Contraseña')}
                              className="p-1 text-slate-500 hover:text-amber-700 cursor-pointer"
                              title="Copiar contraseña"
                            >
                              {copiedKey === `pwd-${s.id}` ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {/* IP + Anexo */}
                    {(s.ipAsignada || s.anexo) && (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {s.ipAsignada && (
                          <button
                            type="button"
                            onClick={() => handleCopy(s.ipAsignada!, `sip-${s.id}`, 'IP')}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 font-mono text-[11px] font-bold cursor-pointer"
                          >
                            <Globe className="w-3 h-3" /> {s.ipAsignada}
                          </button>
                        )}
                        {s.anexo && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700 border border-slate-200 text-[11px] font-semibold">
                            <Phone className="w-3 h-3 text-slate-400" /> {s.anexo}
                          </span>
                        )}
                      </div>
                    )}

                    {s.observaciones && (
                      <p className="text-[11px] text-slate-500 pt-1 italic leading-relaxed">
                        {s.observaciones}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
