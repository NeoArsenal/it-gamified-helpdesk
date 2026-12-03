export interface Ubicacion {
  id: string;
  sede: string;
  local?: string | null;
  departamento: string;
  area: string;
  codigoEstacion?: string | null;
  soloTI?: boolean;
  creadoPorId?: string;
  creadoPor?: {
    id: string;
    nombre: string;
    avatar?: string;
  } | null;
  creadoEn?: string | Date;
}

export interface CreateUbicacionDTO {
  sede: string;
  local?: string;
  departamento: string;
  area: string;
  codigoEstacion?: string;
  soloTI?: boolean;
}

export interface UpdateUbicacionDTO {
  sede?: string;
  local?: string;
  departamento?: string;
  area?: string;
  codigoEstacion?: string;
  soloTI?: boolean;
}

export interface EstacionSesion {
  id: string;
  ubicacionId?: string | null;
  sede: string;
  local?: string | null;
  departamento?: string | null;
  estacion?: string | null;
  activoId?: string | null;
  activo?: {
    id: string;
    codigo: string;
    tipo: string;
    marca?: string;
    modelo?: string;
    ipPrincipal?: string;
  } | null;
  personaNombre: string;
  usuarioSistema?: string | null;
  correo?: string | null;
  password?: string | null;
  ipAsignada?: string | null;
  anexo?: string | null;
  observaciones?: string | null;
  activa: boolean;
  creadoEn?: string | Date;
  actualizadoEn?: string | Date;
}

export interface CreateEstacionSesionDTO {
  ubicacionId?: string | null;
  sede: string;
  local?: string;
  departamento?: string;
  estacion?: string;
  activoId?: string | null;
  personaNombre: string;
  usuarioSistema?: string;
  correo?: string;
  password?: string;
  ipAsignada?: string;
  anexo?: string;
  observaciones?: string;
  activa?: boolean;
}

export interface UpdateEstacionSesionDTO extends Partial<CreateEstacionSesionDTO> {
  clearActivoId?: boolean;
}
