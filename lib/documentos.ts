export const DOCUMENTOS_VEICULO = [
  'CRLV',
  'AET (Autorização Especial de Trânsito)',
  'Ensaio de Tacógrafo',
  'Ensaio Acústico',
]

export const DOCUMENTOS_MOTORISTA = [
  'CNH',
]

export function statusDocumento(validade: string): 'ok' | 'a_vencer' | 'vencido' {
  const hoje = new Date()
  hoje.setHours(0, 0, 0, 0)
  const venc = new Date(validade + 'T00:00:00')
  const diff = Math.floor((venc.getTime() - hoje.getTime()) / (1000 * 60 * 60 * 24))

  if (diff < 0) return 'vencido'
  if (diff <= 30) return 'a_vencer'
  return 'ok'
}

export function diasRestantes(validade: string): number {
  const hoje = new Date()
  hoje.setHours(0, 0, 0, 0)
  const venc = new Date(validade + 'T00:00:00')
  return Math.floor((venc.getTime() - hoje.getTime()) / (1000 * 60 * 60 * 24))
}
