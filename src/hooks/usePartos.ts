import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { crearVaca } from './useVacas'
import type { Parto, ResultadoParto } from '../lib/types'

export function usePartosPorVaca(vacaId: string) {
  const [partos, setPartos] = useState<Parto[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const cargar = useCallback(async () => {
    if (!vacaId) return
    setCargando(true)
    setError(null)
    try {
      const { data, error: err } = await supabase
        .from('partos')
        .select('*')
        .eq('vaca_id', vacaId)
        .order('fecha_parto', { ascending: false })
      if (err) throw err
      setPartos(data ?? [])
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error cargando partos')
    } finally {
      setCargando(false)
    }
  }, [vacaId])

  useEffect(() => { cargar() }, [cargar])

  return { partos, cargando, error, recargar: cargar }
}

export interface PartoInsert {
  vaca_id: string
  fecha_parto: string
  resultado: ResultadoParto
  observaciones?: string | null
  cria_id?: string | null
}

export interface NuevaCria {
  nombre: string | null
  numero_arete: string
}

export async function crearParto(
  datos: PartoInsert,
  cria?: NuevaCria
): Promise<{ ok: boolean; id?: string; error?: string }> {
  try {
    let criaId: string | null = null

    if (cria?.numero_arete) {
      const resVaca = await crearVaca({
        numero_arete: cria.numero_arete,
        nombre: cria.nombre || null,
        sexo: 'hembra',
        madre_id: datos.vaca_id,
        estado: 'activa',
      })
      if (!resVaca.ok) throw new Error(resVaca.error ?? 'Error creando cría')
      criaId = resVaca.id ?? null
    }

    const { data, error } = await supabase
      .from('partos')
      .insert({
        vaca_id: datos.vaca_id,
        fecha_parto: datos.fecha_parto,
        resultado: datos.resultado,
        observaciones: datos.observaciones ?? null,
        cria_id: criaId,
      })
      .select('id')
      .single()

    if (error) throw error
    return { ok: true, id: data?.id }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Error guardando parto' }
  }
}

export async function eliminarParto(id: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const { error } = await supabase.from('partos').delete().eq('id', id)
    if (error) throw error
    return { ok: true }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Error eliminando parto' }
  }
}