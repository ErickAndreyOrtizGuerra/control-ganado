export function formatFecha(fechaISO: string): string {
  const fecha = new Date(fechaISO + 'T00:00:00')
  return fecha.toLocaleDateString('es-GT', { day: '2-digit', month: 'short', year: 'numeric' })
}

export function calcularEdad(fechaNacimiento: string): string {
  const nacimiento = new Date(fechaNacimiento + 'T00:00:00')
  const hoy = new Date()
  const meses =
    (hoy.getFullYear() - nacimiento.getFullYear()) * 12 +
    (hoy.getMonth() - nacimiento.getMonth())
  if (meses < 12) return `${meses} mes${meses !== 1 ? 'es' : ''}`
  const anios = Math.floor(meses / 12)
  return `${anios} año${anios !== 1 ? 's' : ''}`
}
