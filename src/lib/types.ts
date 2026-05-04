export type SexoVaca = 'hembra' | 'macho'
export type EstadoVaca = 'activa' | 'vendida' | 'muerta' | 'descartada'
export type ResultadoParto = 'exitoso' | 'aborto' | 'muerta_cria' | 'complicaciones'
export type TipoEventoSalud = 'vacunacion' | 'desparasitacion' | 'tratamiento' | 'revision' | 'otro'

export interface Vaca {
  id: string
  nombre: string | null
  numero_arete: string
  raza: string | null
  fecha_nacimiento: string | null
  fecha_ingreso: string
  sexo: SexoVaca
  estado: EstadoVaca
  madre_id: string | null
  notas: string | null
  created_at: string
  updated_at: string
}

export interface Parto {
  id: string
  vaca_id: string
  fecha_parto: string
  resultado: ResultadoParto
  cria_id: string | null
  observaciones: string | null
  created_at: string
}

export interface Foto {
  id: string
  vaca_id: string
  url_foto: string
  fecha_captura: string
  descripcion: string | null
  created_at: string
}

export interface EventoSalud {
  id: string
  vaca_id: string
  tipo: TipoEventoSalud
  fecha: string
  producto: string | null
  notas: string | null
  created_at: string
}
