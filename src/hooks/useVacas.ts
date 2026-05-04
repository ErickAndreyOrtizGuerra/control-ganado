import { useState, useEffect, useCallback } from 'react'
import imageCompression from 'browser-image-compression'
import { supabase } from '../lib/supabase'
import type { Vaca, EstadoVaca } from '../lib/types'

export interface VacaInsert {
  numero_arete: string
  nombre?: string | null
  raza?: string | null
  fecha_nacimiento?: string | null
  fecha_ingreso?: string
  sexo: 'hembra' | 'macho'
  estado?: EstadoVaca
  madre_id?: string | null
  notas?: string | null
}

async function comprimirYSubirFoto(file: File, vacaId: string): Promise<string> {
  const compressed = await imageCompression(file, {
    maxSizeMB: 0.5,
    maxWidthOrHeight: 800,
    useWebWorker: true,
    fileType: 'image/jpeg',
    initialQuality: 0.8,
  })

  const ext = 'jpg'
  const path = `${vacaId}/${Date.now()}.${ext}`

  const { error } = await supabase.storage
    .from('fotos-ganado')
    .upload(path, compressed, { contentType: 'image/jpeg', upsert: false })

  if (error) throw new Error(`Error subiendo foto: ${error.message}`)

  const { data } = supabase.storage.from('fotos-ganado').getPublicUrl(path)
  return data.publicUrl
}

// ── Hook para lista de vacas ─────────────────────────────────────────────────

export function useVacas(busqueda = '', estadoFiltro: EstadoVaca | 'todas' | 'hembras' | 'machos' | 'vendidas' = 'todas') {
  const [vacas, setVacas] = useState<Vaca[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const cargar = useCallback(async () => {
    setCargando(true)
    setError(null)
    try {
      let query = supabase
        .from('vacas')
        .select('*')
        .order('created_at', { ascending: false })

      if (estadoFiltro !== 'todas') {
        query = query.eq('estado', estadoFiltro)
      }

      if (busqueda.trim()) {
        query = query.or(
          `nombre.ilike.%${busqueda}%,numero_arete.ilike.%${busqueda}%`
        )
      }

      const { data, error: err } = await query
      if (err) throw err
      setVacas(data ?? [])
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error cargando vacas')
    } finally {
      setCargando(false)
    }
  }, [busqueda, estadoFiltro])

  useEffect(() => { cargar() }, [cargar])

  return { vacas, cargando, error, recargar: cargar }
}

// ── Hook para una sola vaca ──────────────────────────────────────────────────

export function useVaca(id: string) {
  const [vaca, setVaca] = useState<Vaca | null>(null)
  const [fotos, setFotos] = useState<{ id: string; url_foto: string; descripcion: string | null }[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const cargar = useCallback(async () => {
    setCargando(true)
    setError(null)
    try {
      const [vacaRes, fotosRes] = await Promise.all([
        supabase.from('vacas').select('*').eq('id', id).single(),
        supabase
          .from('fotos')
          .select('id, url_foto, descripcion')
          .eq('vaca_id', id)
          .order('created_at', { ascending: false }),
      ])
      if (vacaRes.error) throw vacaRes.error
      setVaca(vacaRes.data)
      setFotos(fotosRes.data ?? [])
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error cargando vaca')
    } finally {
      setCargando(false)
    }
  }, [id])

  useEffect(() => { cargar() }, [cargar])

  return { vaca, fotos, cargando, error, recargar: cargar }
}

// ── Operaciones de escritura (no son hooks, se llaman directamente) ──────────

export async function crearVaca(
  datos: VacaInsert,
  foto?: File
): Promise<{ ok: boolean; id?: string; error?: string }> {
  try {
    const { data, error } = await supabase
      .from('vacas')
      .insert({
        numero_arete: datos.numero_arete,
        nombre: datos.nombre ?? null,
        raza: datos.raza ?? null,
        fecha_nacimiento: datos.fecha_nacimiento ?? null,
        fecha_ingreso: datos.fecha_ingreso ?? new Date().toISOString().split('T')[0],
        sexo: datos.sexo,
        estado: datos.estado ?? 'activa',
        madre_id: datos.madre_id ?? null,
        notas: datos.notas ?? null,
      })
      .select('id')
      .single()

    if (error) throw error

    if (foto && data?.id) {
      const url = await comprimirYSubirFoto(foto, data.id)
      await supabase.from('fotos').insert({
        vaca_id: data.id,
        url_foto: url,
        fecha_captura: new Date().toISOString().split('T')[0],
      })
    }

    return { ok: true, id: data?.id }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Error guardando vaca' }
  }
}

export async function actualizarVaca(
  id: string,
  datos: Partial<VacaInsert>
): Promise<{ ok: boolean; error?: string }> {
  try {
    const { error } = await supabase
      .from('vacas')
      .update({ ...datos, updated_at: new Date().toISOString() })
      .eq('id', id)
    if (error) throw error
    return { ok: true }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Error actualizando vaca' }
  }
}

export async function agregarFotoAVaca(
  vacaId: string,
  file: File,
  descripcion?: string
): Promise<{ ok: boolean; url?: string; error?: string }> {
  try {
    const url = await comprimirYSubirFoto(file, vacaId)
    const { error } = await supabase.from('fotos').insert({
      vaca_id: vacaId,
      url_foto: url,
      fecha_captura: new Date().toISOString().split('T')[0],
      descripcion: descripcion ?? null,
    })
    if (error) throw error
    return { ok: true, url }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Error subiendo foto' }
  }
}

export async function eliminarFoto(
  fotoId: string,
  urlFoto: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    const marker = '/fotos-ganado/'
    const idx = urlFoto.indexOf(marker)
    if (idx !== -1) {
      const path = urlFoto.substring(idx + marker.length)
      await supabase.storage.from('fotos-ganado').remove([path])
    }
    const { error } = await supabase.from('fotos').delete().eq('id', fotoId)
    if (error) throw error
    return { ok: true }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Error eliminando foto' }
  }
}

export async function eliminarVaca(id: string): Promise<{ ok: boolean; error?: string }> {
  try {
    // 1. Borrar archivos del storage
    const { data: fotos } = await supabase
      .from('fotos')
      .select('url_foto')
      .eq('vaca_id', id)

    if (fotos && fotos.length > 0) {
      const marker = '/fotos-ganado/'
      const paths = fotos
        .map(f => {
          const idx = f.url_foto.indexOf(marker)
          return idx !== -1 ? f.url_foto.substring(idx + marker.length) : null
        })
        .filter((p): p is string => p !== null)
      if (paths.length > 0) {
        const { error: storageErr } = await supabase.storage.from('fotos-ganado').remove(paths)
        if (storageErr) console.warn('[eliminarVaca] storage:', storageErr.message)
      }
    }

    // 2. Desvincular crías (quitar madre_id)
    const { error: e1 } = await supabase.from('vacas').update({ madre_id: null }).eq('madre_id', id)
    if (e1) console.warn('[eliminarVaca] desvincular crías:', e1.message)

    // 3. Limpiar cria_id en partos que apunten a esta vaca (FK inversa)
    const { error: e2 } = await supabase.from('partos').update({ cria_id: null }).eq('cria_id', id)
    if (e2) console.warn('[eliminarVaca] limpiar cria_id:', e2.message)

    // 4. Borrar registros relacionados
    const [r1, r2, r3] = await Promise.all([
      supabase.from('fotos').delete().eq('vaca_id', id),
      supabase.from('partos').delete().eq('vaca_id', id),
      supabase.from('eventos_salud').delete().eq('vaca_id', id),
    ])
    if (r1.error) console.error('[eliminarVaca] fotos:', r1.error.message)
    if (r2.error) console.error('[eliminarVaca] partos:', r2.error.message)
    if (r3.error) console.error('[eliminarVaca] eventos:', r3.error.message)

    // 5. Eliminar la vaca
    const { error } = await supabase.from('vacas').delete().eq('id', id)
    if (error) {
      console.error('[eliminarVaca] DELETE vacas:', error.message, error.details, error.hint)
      throw error
    }

    console.log('[eliminarVaca] OK — id:', id)
    return { ok: true }
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Error desconocido'
    console.error('[eliminarVaca] catch:', msg)
    return { ok: false, error: msg }
  }
}
