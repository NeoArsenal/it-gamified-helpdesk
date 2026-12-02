import React, { useState, useEffect } from 'react';
import {
  User, Mail, KeyRound, Eye, EyeOff, Globe, Phone, Laptop, X, Check, Loader2, ShieldCheck, FileText
} from 'lucide-react';
import { EstacionSesion } from '@/types';
import { StationNode } from './location-tree.utils';

interface SessionFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  station: StationNode | null;
  editingSesion: EstacionSesion | null;
  onGuardar: (data: {
    ubicacionId?: string | null;
    sede: string;
    local: string;
    departamento: string;
    estacion: string;
    activoId?: string | null;
    clearActivoId?: boolean;
    personaNombre: string;
    usuarioSistema: string;
    correo: string;
    password?: string;
    ipAsignada: string;
    anexo: string;
    observaciones: string;
    activa: boolean;
  }) => Promise<void>;
}

export function SessionFormModal({
  isOpen,
  onClose,
  station,
  editingSesion,
  onGuardar,
}: SessionFormModalProps) {
  const [personaNombre, setPersonaNombre] = useState('');
  const [usuarioSistema, setUsuarioSistema] = useState('');
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [ipAsignada, setIpAsignada] = useState('');
  const [anexo, setAnexo] = useState('');
  const [activoId, setActivoId] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [activa, setActiva] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setShowPassword(false);
    if (editingSesion) {
      setPersonaNombre(editingSesion.personaNombre || '');
      setUsuarioSistema(editingSesion.usuarioSistema || '');
      setCorreo(editingSesion.correo || '');
      setPassword(editingSesion.password || '');
      setIpAsignada(editingSesion.ipAsignada || '');
      setAnexo(editingSesion.anexo || '');
      setActivoId(editingSesion.activoId || '');
      setObservaciones(editingSesion.observaciones || '');
      setActiva(editingSesion.activa ?? true);
    } else {
      setPersonaNombre('');
      setUsuarioSistema('');
      setCorreo('');
      setPassword('');
      // Pre-llenar con la primera IP disponible en la estación si existe
      const firstIp = station?.activos.find((a) => a.ipPrincipal)?.ipPrincipal || '';
      setIpAsignada(firstIp);
      setAnexo('');
      setActivoId('');
      setObservaciones('');
      setActiva(true);
    }
  }, [isOpen, editingSesion, station]);

  if (!isOpen || !station) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!personaNombre.trim()) return;
    setSaving(true);
    try {
      await onGuardar({
        ubicacionId: station.ubicacionId || null,
        sede: station.sede,
        local: station.local,
        departamento: station.departamento,
        estacion: station.estacion,
        activoId: activoId || null,
        clearActivoId: !activoId && !!editingSesion?.activoId,
        personaNombre: personaNombre.trim(),
        usuarioSistema: usuarioSistema.trim(),
        correo: correo.trim(),
        password: password,
        ipAsignada: ipAsignada.trim(),
        anexo: anexo.trim(),
        observaciones: observaciones.trim(),
        activa,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-3 sm:p-4 animate-in fade-in duration-150">
      <div className="fixed inset-0" onClick={onClose} />
      <div className="relative z-10 bg-white rounded-3xl shadow-2xl border border-slate-200/90 w-full max-w-xl overflow-hidden animate-in zoom-in-95 duration-150 flex flex-col max-h-[92vh]">
        <div className="p-4 sm:p-5 border-b border-slate-100 bg-slate-50/90 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-violet-50 border border-violet-200 flex items-center justify-center text-violet-600">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-slate-800 text-base sm:text-lg tracking-tight">
                {editingSesion ? 'Editar Sesión / Credenciales' : 'Nueva Sesión en Estación'}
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

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 overflow-y-auto custom-scrollbar flex-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-violet-600" />
                <span>Persona / Colaborador <span className="text-red-500">*</span></span>
              </label>
              <input
                type="text"
                required
                value={personaNombre}
                onChange={(e) => setPersonaNombre(e.target.value)}
                placeholder="Ej: Lucía Mendoza / Admisión Turno Mañana"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm font-semibold text-slate-800 focus:bg-white focus:ring-2 focus:ring-violet-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
                <span>Usuario Windows / Dominio</span>
              </label>
              <input
                type="text"
                value={usuarioSistema}
                onChange={(e) => setUsuarioSistema(e.target.value)}
                placeholder="Ej: lmendoza / ADMISION01"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm font-mono font-bold text-slate-800 focus:bg-white focus:ring-2 focus:ring-violet-500 outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-indigo-600" />
                <span>Correo Corporativo</span>
              </label>
              <input
                type="text"
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                placeholder="Ej: lmendoza@clinicalimatambo.com"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm font-medium text-slate-800 focus:bg-white focus:ring-2 focus:ring-violet-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-amber-600" />
                  <span>Contraseña / Clave</span>
                </span>
                <span className="text-[10px] font-semibold text-emerald-600">AES-256 cifrada</span>
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Clave de acceso / correo"
                  className="w-full pl-3.5 pr-10 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm font-mono font-bold text-slate-800 focus:bg-white focus:ring-2 focus:ring-violet-500 outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                  title={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-emerald-600" />
                <span>IP del Puesto</span>
              </label>
              <input
                type="text"
                value={ipAsignada}
                onChange={(e) => setIpAsignada(e.target.value)}
                placeholder="Ej: 10.0.0.17"
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm font-mono font-bold text-slate-800 focus:bg-white focus:ring-2 focus:ring-violet-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-slate-500" />
                <span>Anexo / AnyDesk</span>
              </label>
              <input
                type="text"
                value={anexo}
                onChange={(e) => setAnexo(e.target.value)}
                placeholder="Ej: Anexo 204"
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm font-semibold text-slate-800 focus:bg-white focus:ring-2 focus:ring-violet-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                <Laptop className="w-3.5 h-3.5 text-indigo-500" />
                <span>Equipo Vinculado</span>
              </label>
              <select
                value={activoId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setActivoId(nextId);
                  const chosen = station.activos.find((a) => a.id === nextId);
                  if (chosen?.ipPrincipal && !ipAsignada) {
                    setIpAsignada(chosen.ipPrincipal);
                  }
                }}
                className="w-full px-2.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-800 focus:bg-white focus:ring-2 focus:ring-violet-500 outline-none cursor-pointer"
              >
                <option value="">General de estación</option>
                {station.activos.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.codigo} · {a.tipo}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-slate-400" />
              <span>Observaciones / Sistemas (HIS, Correo, Turno)</span>
            </label>
            <textarea
              rows={2}
              value={observaciones}
              onChange={(e) => setObservaciones(e.target.value)}
              placeholder="Ej: Acceso a sistema clínico, impresora compartida EPSON TM-T20II, turno mañana..."
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm font-medium text-slate-800 focus:bg-white focus:ring-2 focus:ring-violet-500 outline-none resize-none"
            />
          </div>

          <label className="flex items-center gap-2.5 cursor-pointer select-none bg-slate-50 p-3 rounded-xl border border-slate-200/80">
            <input
              type="checkbox"
              checked={activa}
              onChange={(e) => setActiva(e.target.checked)}
              className="w-4 h-4 text-violet-600 rounded border-slate-300 focus:ring-violet-500 cursor-pointer"
            />
            <span className="text-xs font-bold text-slate-700">
              Sesión activa en este puesto
            </span>
          </label>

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
              disabled={saving || !personaNombre.trim()}
              className="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs sm:text-sm font-bold shadow-md shadow-violet-600/20 transition-all cursor-pointer active:scale-95 flex items-center gap-1.5 disabled:opacity-50"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              <span>{saving ? 'Guardando...' : editingSesion ? 'Guardar Cambios' : 'Guardar Sesión'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
