import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import type { EventoSalud, TipoEventoSalud } from '../lib/types'

export function useEventosSaludPorVaca(vacaId: string) {
  const [eventos, setEventos] = useState<EventoSalud[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const cargar = useCallback(async () => {
    if (!vacaId) return
    setCargando(true)
    setError(null)
    try {
      const { data, error: err } = await supabase
        .from('eventos_salud')
        .select('*')
        .eq('vaca_id', vacaId)
        .order('fecha', { ascending: false })
      if (err) throw err
      setEventos(data ?? [])
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error cargando eventos')
    } finally {
      setCargando(false)
    }
  }, [vacaId])

  useEffect(() => { cargar() }, [cargar])

  return { eventos, cargando, error, recargar: cargar }
}

export interface EventoSaludInsert {
  vaca_id: string
  tipo: TipoEventoSalud
  fecha: string
  producto?: string | null
  notas?: string | null
}

export async function crearEventoSalud(
  datos: EventoSaludInsert
): Promise<{ ok: boolean; id?: string; error?: string }> {
  try {
    const { data, error } = await supabase
      .from('eventos_salud')
      .insert({
        vaca_id: datos.vaca_id,
        tipo: datos.tipo,
        fecha: datos.fecha,
        producto: datos.producto ?? null,
        notas: datos.notas ?? null,
      })
      .select('id')
      .single()
    if (error) throw error
    return { ok: true, id: data?.id }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Error guardando' }
  }
}

export async function eliminarEventoSalud(id: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const { error } = await supabase.from('eventos_salud').delete().eq('id', id)
    if (error) throw error
    return { ok: true }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Error eliminando evento' }
  }
}