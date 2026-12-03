import React, { useState, useRef, useEffect } from 'react';
import { 
  Package, Wrench, Trash2, Recycle, Plus, Cpu, CheckCircle2, Layers,
  ArrowDownToLine, Search, X, SlidersHorizontal, ChevronDown, Check, Printer, FileText
} from 'lucide-react';
import { useInventory } from '@/hooks/useInventory';
import { cn } from '@/lib/utils';
import { exportActivosToCsv } from '@/lib/export-utils';
import { toast } from 'sonner';
import { 
  AssetTable, 
  AssetWorkshopBoard, 
  AssetFormModal, 
  AssetQrModal,
  AssetAssignModal,
  AssetStatusModal,
  AssetTimelineModal,
  AssetRepairModal,
  AssetReportModal,
  AssetHandoverCargoModal,
} from '@/components/inventory';
import { InventorySkeleton } from '@/components/ui/Skeleton';

interface InventoryViewProps {
  userId?: string;
  onActivoRescatado?: () => void;
}

export function InventoryView({ userId, onActivoRescatado }: InventoryViewProps) {
  const {
    activos,
    loading,
    activeTab,
    setActiveTab,
    isModalOpen,
    setIsModalOpen,
    editingActivo,
    qrModalActivo,
    setQrModalActivo,
    isRescatando,
    searchQuery,
    setSearchQuery,
    filterSede,
    setFilterSede,
    filterEstado,
    setFilterEstado,
    codigo,
    setCodigo,
    tipo,
    setTipo,
    marca,
    setMarca,
    modelo,
    setModelo,
    numeroSerie,
    setNumeroSerie,
    codigoFactura,
    setCodigoFactura,
    fechaIngreso,
    setFechaIngreso,
    fechaBaja,
    setFechaBaja,
    modoFechaIngreso,
    setModoFechaIngreso,
    sede,
    setSede,
    departamento,
    setDepartamento,
    ubicacion,
    setUbicacion,
    responsable,
    setResponsable,
    estado,
    setEstado,
    observaciones,
    setObservaciones,
    isAssignModalOpen,
    setIsAssignModalOpen,
    assignActivo,
    isStatusModalOpen,
    setIsStatusModalOpen,
    statusActivo,
    isTimelineModalOpen,
    setIsTimelineModalOpen,
    timelineActivo,
    isRepairModalOpen,
    setIsRepairModalOpen,
    repairActivo,
    tiposDisponibles,
    sedesList,
    departamentosList,
    sedesDisponibles,
    totalActivos,
    countOperativos,
    countReparacion,
    countBaja,
    countRescatados,
    pctOperatividad,
    filteredActivos,
    handleAbrirCrear,
    handleAbrirEditar,
    handleGuardarActivo,
    handleAbrirAsignar,
    handleGuardarAsignacion,
    handleAbrirCambiarEstado,
    handleGuardarCambioEstado,
    handleAbrirTimeline,
    handleEliminar,
    handleEnviarATaller,
    handleMarcarReparado,
    handleConfirmarReparado,
    handleDeclararChatarra,
    handleRescatar,
  } = useInventory({ userId, onActivoRescatado });

  // Control del Modal de Reportes Oficiales
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);

  // Control del Modal de Cargo de Asignación y Entrega
  const [cargoActivo, setCargoActivo] = useState<any | null>(null);
  const [cargoAsignacionData, setCargoAsignacionData] = useState<{
    sede: string;
    departamento: string;
    ubicacion: string;
    responsable: string;
  } | null>(null);

  const handleAbrirCargo = (activo: any, datosAsignacion?: any) => {
    setCargoActivo(activo);
    if (datosAsignacion) {
      setCargoAsignacionData(datosAsignacion);
    } else {
      setCargoAsignacionData(null);
    }
  };

  // Control de Dropdown de Sedes Móvil
  const [openMobileSedeDropdown, setOpenMobileSedeDropdown] = useState(false);
  const mobileSedeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (mobileSedeRef.current && !mobileSedeRef.current.contains(event.target as Node)) {
        setOpenMobileSedeDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleMobileExport = () => {
    try {
      if (filteredActivos.length === 0) {
        toast.error('No hay equipos para exportar');
        return;
      }
      const sedeLabel = filterSede === 'TODAS' ? 'todas' : filterSede.toLowerCase().replace(/\s+/g, '-');
      const estadoLabel = filterEstado === 'TODOS' ? 'todos' : filterEstado.toLowerCase();
      exportActivosToCsv(filteredActivos, `inventario_${sedeLabel}_${estadoLabel}`);
      toast.success(`Se exportaron ${filteredActivos.length} equipos a Excel`);
    } catch (err: any) {
      toast.error(err?.message || 'Error al exportar inventario');
    }
  };

  if (loading && activos.length === 0) {
    return <InventorySkeleton />;
  }

  return (
    <div className="p-3 sm:p-4 md:p-8 space-y-4 sm:space-y-6 animate-in fade-in duration-300 max-w-[1700px] mx-auto">
      
      {/* ========================================================
          1. VISTA MÓVIL: Cabecera Minimalista (Estilo App Nativa)
         ======================================================== */}
      <div className="block md:hidden space-y-3">
        {/* Fila 1: Título y Botones de Acción */}
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-black text-slate-800 tracking-tight leading-tight">
              Inventario de Equipos
            </h1>
            <p className="text-slate-500 text-xs mt-0.5 font-medium">
              Gestión de hardware y taller técnico
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleMobileExport}
              className="w-10 h-10 rounded-2xl bg-white hover:bg-slate-50 border border-slate-200/90 text-slate-700 flex items-center justify-center transition-all active:scale-95 shadow-2xs cursor-pointer"
              title="Descargar Excel"
            >
              <ArrowDownToLine className="w-4 h-4 text-slate-700" />
            </button>
            <button
              type="button"
              onClick={handleAbrirCrear}
              className="h-10 px-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm active:scale-95 transition-all cursor-pointer"
              title="Registrar equipo"
            >
              <Plus className="w-4 h-4" />
              <span>Registrar</span>
            </button>
          </div>
        </div>

        {/* Fila 2: Selector de Pestañas Segmentado */}
        <div className="bg-slate-100/90 p-1 rounded-2xl flex items-center gap-1 border border-slate-200/60 shadow-2xs">
          <button
            type="button"
            onClick={() => {
              setActiveTab('CATALOGO');
              setFilterEstado('TODOS');
            }}
            className={cn(
              "flex-1 py-1.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer select-none",
              activeTab === 'CATALOGO' && filterEstado === 'TODOS'
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-500 hover:text-slate-800"
            )}
          >
            <span>Todos</span>
            <span className={cn(
              "text-[10px] px-1.5 py-0.2 rounded-full font-bold",
              activeTab === 'CATALOGO' && filterEstado === 'TODOS'
                ? "bg-slate-100 text-slate-700"
                : "text-slate-400"
            )}>
              {totalActivos}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('CATALOGO');
              setFilterEstado('OPERATIVO');
            }}
            className={cn(
              "flex-1 py-1.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer select-none",
              activeTab === 'CATALOGO' && filterEstado === 'OPERATIVO'
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-500 hover:text-slate-800"
            )}
          >
            <span>Operativos</span>
            <span className={cn(
              "text-[10px] px-1.5 py-0.2 rounded-full font-bold",
              activeTab === 'CATALOGO' && filterEstado === 'OPERATIVO'
                ? "bg-emerald-50 text-emerald-700"
                : "text-slate-400"
            )}>
              {countOperativos}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('TALLER');
            }}
            className={cn(
              "flex-1 py-1.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer select-none",
              activeTab === 'TALLER'
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-500 hover:text-slate-800"
            )}
          >
            <span>En Taller</span>
            <span className={cn(
              "text-[10px] px-1.5 py-0.2 rounded-full font-bold",
              activeTab === 'TALLER'
                ? "bg-amber-100 text-amber-800"
                : "text-slate-400"
            )}>
              {countReparacion + countBaja}
            </span>
          </button>
        </div>

        {/* Fila 3: Buscador + Filtro de Sedes */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Buscar código, serie, marca..."
              className="w-full h-11 pl-9.5 pr-8 bg-white border border-slate-200/90 rounded-2xl text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 shadow-2xs transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div ref={mobileSedeRef} className="relative shrink-0">
            <button
              type="button"
              onClick={() => setOpenMobileSedeDropdown(prev => !prev)}
              className={cn(
                "h-11 px-3.5 rounded-2xl border flex items-center gap-2 text-xs font-bold transition-all shadow-2xs cursor-pointer",
                filterSede !== 'TODAS'
                  ? "bg-indigo-50/80 border-indigo-300 text-indigo-800"
                  : "bg-white border-slate-200/90 text-slate-700 hover:bg-slate-50"
              )}
            >
              <SlidersHorizontal className="w-4 h-4 text-slate-500 shrink-0" />
              <span className="max-w-[70px] truncate">{filterSede === 'TODAS' ? 'Todas' : filterSede}</span>
              {filterSede !== 'TODAS' && (
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" />
              )}
            </button>

            {openMobileSedeDropdown && (
              <div className="absolute right-0 top-full mt-1.5 min-w-[180px] max-w-[240px] max-h-60 overflow-y-auto custom-scrollbar bg-white rounded-2xl shadow-xl border border-slate-100 p-1.5 z-50 animate-in fade-in zoom-in-95 duration-150 ring-1 ring-black/5">
                <button
                  type="button"
                  onClick={() => {
                    setFilterSede('TODAS');
                    setOpenMobileSedeDropdown(false);
                  }}
                  className={cn(
                    "w-full text-left px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between transition-colors",
                    filterSede === 'TODAS' ? "bg-indigo-50 text-indigo-700" : "text-slate-700 hover:bg-slate-100"
                  )}
                >
                  <span>Todas las Sedes</span>
                  {filterSede === 'TODAS' && <Check className="w-3.5 h-3.5 text-indigo-600 shrink-0" />}
                </button>
                <div className="h-px bg-slate-100 my-1" />
                {sedesDisponibles.map(s => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => {
                      setFilterSede(s);
                      setOpenMobileSedeDropdown(false);
                    }}
                    className={cn(
                      "w-full text-left px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between transition-colors",
                      filterSede === s ? "bg-indigo-50 text-indigo-700 font-bold" : "text-slate-700 hover:bg-slate-100"
                    )}
                  >
                    <span className="truncate">{s}</span>
                    {filterSede === s && <Check className="w-3.5 h-3.5 text-indigo-600 shrink-0" />}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ========================================================
          2. VISTA DESKTOP: Cabecera Completa (Intacta para PC)
         ======================================================== */}
      <div className="hidden md:flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shadow-2xs shrink-0">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-black text-slate-800 tracking-tight">
                Inventario de Equipos
              </h1>
              <p className="text-slate-500 text-xs md:text-sm mt-0.5">
                Gestión patrimonial de hardware y taller técnico de recuperación.
              </p>
            </div>
          </div>

          {/* Métricas Minimalistas en Línea */}
          <div className="flex flex-wrap items-center gap-2 mt-3 text-xs">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-700 font-bold border border-slate-200/80">
              <Cpu className="w-3.5 h-3.5 text-slate-500" /> Total: {totalActivos}
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 font-bold border border-emerald-200/80">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> {countOperativos} Operativos ({pctOperatividad}%)
            </span>
            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-bold border ${
              countReparacion > 0 ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-slate-50 text-slate-500 border-slate-200'
            }`}>
              <Wrench className="w-3.5 h-3.5" /> {countReparacion} en Taller
            </span>
            {countBaja > 0 && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 text-rose-700 font-bold border border-rose-200">
                <Trash2 className="w-3.5 h-3.5" /> {countBaja} Bajas
              </span>
            )}
            {countRescatados > 0 && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 text-teal-700 font-bold border border-teal-200">
                <Recycle className="w-3.5 h-3.5" /> {countRescatados} Rescatados
              </span>
            )}
          </div>
        </div>

        {/* Selector de Pestañas y Botón Primario */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full lg:w-auto">
          <div className="bg-slate-100/90 p-1 rounded-2xl border border-slate-200/80 flex items-center gap-1 shadow-2xs w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setActiveTab('CATALOGO')}
              className={`flex-1 sm:flex-initial justify-center px-3.5 py-2 rounded-xl text-xs md:text-sm font-bold flex items-center gap-2 transition-all cursor-pointer ${
                activeTab === 'CATALOGO'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Layers className="w-4 h-4 text-indigo-500 shrink-0" />
              <span>Todos los Equipos</span>
              <span className={`text-[11px] px-1.5 py-0.2 rounded-full ${activeTab === 'CATALOGO' ? 'bg-slate-100 text-slate-700' : 'text-slate-400'}`}>
                {totalActivos}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('TALLER')}
              className={`flex-1 sm:flex-initial justify-center px-3.5 py-2 rounded-xl text-xs md:text-sm font-bold flex items-center gap-2 transition-all cursor-pointer ${
                activeTab === 'TALLER'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Wrench className="w-4 h-4 text-amber-500 shrink-0" />
              <span>Taller y Bajas</span>
              {(countReparacion + countBaja + countRescatados) > 0 && (
                <span className={`text-[11px] font-bold px-1.5 py-0.2 rounded-full ${
                  countReparacion > 0 ? 'bg-amber-100 text-amber-700' : 'bg-slate-200 text-slate-600'
                }`}>
                  {countReparacion + countBaja + countRescatados}
                </span>
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsReportModalOpen(true)}
            className="w-full sm:w-auto justify-center bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 hover:border-slate-400 px-3.5 py-2.5 rounded-xl font-bold text-xs md:text-sm flex items-center gap-2 shadow-2xs hover:shadow active:scale-95 transition-all cursor-pointer shrink-0"
            title="Generar reporte oficial con filtros, vista previa, PDF e impresión"
          >
            <Printer className="w-4 h-4 text-slate-600 shrink-0" />
            <span>Reportes</span>
          </button>

          <button 
            type="button"
            onClick={handleAbrirCrear}
            className="w-full sm:w-auto justify-center bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-xl font-bold text-xs md:text-sm flex items-center gap-2 shadow-sm hover:shadow active:scale-95 transition-all cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4 shrink-0" /> Registrar Equipo
          </button>
        </div>
      </div>

      {/* 2. VISTA A: Catálogo Maestro de Equipos */}
      {activeTab === 'CATALOGO' && (
        <AssetTable
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          filterSede={filterSede}
          setFilterSede={setFilterSede}
          filterEstado={filterEstado}
          setFilterEstado={setFilterEstado}
          sedesDisponibles={sedesDisponibles}
          filteredActivos={filteredActivos}
          onVerQr={setQrModalActivo}
          onEnviarATaller={handleEnviarATaller}
          onMarcarReparado={handleMarcarReparado}
          onEditar={handleAbrirEditar}
          onEliminar={handleEliminar}
          onAsignar={handleAbrirAsignar}
          onGenerarCargo={handleAbrirCargo}
          onCambiarEstado={handleAbrirCambiarEstado}
          onVerTimeline={handleAbrirTimeline}
          onAbrirReporte={() => setIsReportModalOpen(true)}
        />
      )}

      {/* 3. VISTA B: Taller de Hardware y Bajas */}
      {activeTab === 'TALLER' && (
        <AssetWorkshopBoard
          activos={searchQuery || filterSede !== 'TODAS' ? filteredActivos : activos}
          isRescatando={isRescatando}
          onVerQr={setQrModalActivo}
          onMarcarReparado={handleMarcarReparado}
          onCambiarEstado={handleAbrirCambiarEstado}
          onDeclararChatarra={handleDeclararChatarra}
          onEliminar={handleEliminar}
          onRescatar={handleRescatar}
        />
      )}

      {/* 4. Modal Crear / Editar Equipo (Solo campos de ingreso patrimonial) */}
      <AssetFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        editingActivo={editingActivo}
        codigo={codigo}
        setCodigo={setCodigo}
        tipo={tipo}
        setTipo={setTipo}
        marca={marca}
        setMarca={setMarca}
        modelo={modelo}
        setModelo={setModelo}
        numeroSerie={numeroSerie}
        setNumeroSerie={setNumeroSerie}
        codigoFactura={codigoFactura}
        setCodigoFactura={setCodigoFactura}
        fechaIngreso={fechaIngreso}
        setFechaIngreso={setFechaIngreso}
        fechaBaja={fechaBaja}
        setFechaBaja={setFechaBaja}
        modoFechaIngreso={modoFechaIngreso}
        setModoFechaIngreso={setModoFechaIngreso}
        tiposDisponibles={tiposDisponibles}
        onGuardar={handleGuardarActivo}
      />

      {/* 5. Modal de Asignación a Sede, Departamento y Responsable */}
      <AssetAssignModal
        isOpen={isAssignModalOpen}
        onClose={() => setIsAssignModalOpen(false)}
        activo={assignActivo}
        sedesList={sedesList}
        onGuardarAsignacion={handleGuardarAsignacion}
        onGenerarCargo={(act, data) => handleAbrirCargo(act, data)}
      />

      {/* 6. Modal de Cambio de Estado y Reporte de Fallas Técnicas */}
      <AssetStatusModal
        isOpen={isStatusModalOpen}
        onClose={() => setIsStatusModalOpen(false)}
        activo={statusActivo}
        onGuardarCambioEstado={handleGuardarCambioEstado}
      />

      {/* 7. Modal de Trazabilidad Histórica Estilo AliExpress (Desktop) */}
      <AssetTimelineModal
        isOpen={isTimelineModalOpen}
        onClose={() => setIsTimelineModalOpen(false)}
        activo={timelineActivo}
        onVerQr={(act) => {
          setIsTimelineModalOpen(false);
          setQrModalActivo(act);
        }}
      />

      {/* 8. Modal de Etiqueta QR Imprimible */}
      <AssetQrModal
        activo={qrModalActivo}
        onClose={() => setQrModalActivo(null)}
      />

      {/* 9. Modal de Cargo y Acta de Entrega con Firma Digital */}
      <AssetHandoverCargoModal
        isOpen={!!cargoActivo}
        onClose={() => {
          setCargoActivo(null);
          setCargoAsignacionData(null);
        }}
        activo={cargoActivo}
        defaultSede={cargoAsignacionData?.sede}
        defaultDepto={cargoAsignacionData?.departamento}
        defaultUbicacion={cargoAsignacionData?.ubicacion}
        defaultResponsable={cargoAsignacionData?.responsable}
      />

      {/* 10. Modal de Salida de Taller y Registro de Reparación */}
      <AssetRepairModal
        isOpen={isRepairModalOpen}
        onClose={() => setIsRepairModalOpen(false)}
        activo={repairActivo}
        onConfirmarReparado={handleConfirmarReparado}
      />

      {/* 11. Modal de Reporte Oficial de Inventario y Trazabilidad */}
      <AssetReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        activos={activos}
        sedesList={sedesList}
        tiposDisponibles={tiposDisponibles}
      />
    </div>
  );
}
