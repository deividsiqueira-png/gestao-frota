'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

type StatusItem = 'C' | 'NC' | 'NA' | null

interface ItemChecklist {
  id: number
  numero_item: number
  descricao: string
  secao: string
  status: StatusItem
  foto?: string
  observacao?: string
  pendenciaAnterior?: boolean
}

const SECOES: Record<string, string> = {
  inspecao: 'Inspeção do Veículo',
  operacao: 'Teste de Operação',
  limpeza: 'Limpeza e Manutenção',
}

export default function Checklist() {
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [usuario, setUsuario] = useState<{ id: string; nome: string; veiculo_placa: string } | null>(null)
  const [itens, setItens] = useState<ItemChecklist[]>([])
  const [itemFotoAtual, setItemFotoAtual] = useState<number | null>(null)
  const [localidade, setLocalidade] = useState('')
  const [kmInicial, setKmInicial] = useState('')
  const [kmFinal, setKmFinal] = useState('')
  const [horimetroInicial, setHorimetroInicial] = useState('')
  const [horimetroFinal, setHorimetroFinal] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [sucesso, setSucesso] = useState(false)

  useEffect(() => {
    const dados = localStorage.getItem('usuario')
    if (!dados) { router.push('/'); return }
    const u = JSON.parse(dados)
    setUsuario(u)
    carregarItens(u.veiculo_placa)
  }, [router])

  async function carregarItens(veiculoPlaca: string) {
    const { data: templates } = await supabase
      .from('checklist_templates')
      .select('*')
      .order('numero_item')

    if (!templates) return

    const hoje = new Date().toISOString().split('T')[0]
    const placaLimpa = veiculoPlaca?.replace('-', '') || ''

    const pendenciasAnteriores = new Set<number>()

    if (placaLimpa) {
      const { data: veiculo } = await supabase
        .from('veiculos')
        .select('id')
        .eq('placa', placaLimpa)
        .single()

      if (veiculo) {
        const { data: ultimoChecklist } = await supabase
          .from('checklists')
          .select('id')
          .eq('veiculo_id', veiculo.id)
          .lt('data', hoje)
          .order('data', { ascending: false })
          .limit(1)
          .single()

        if (ultimoChecklist) {
          const { data: itensNC } = await supabase
            .from('itens_checklist')
            .select('template_id')
            .eq('checklist_id', ultimoChecklist.id)
            .eq('status', 'NC')

          itensNC?.forEach((i) => pendenciasAnteriores.add(i.template_id))
        }
      }
    }

    setItens(templates.map((d) => ({
      ...d,
      status: pendenciasAnteriores.has(d.id) ? 'NC' : null,
      pendenciaAnterior: pendenciasAnteriores.has(d.id),
    })))
  }

  function atualizarStatus(id: number, status: StatusItem) {
    setItens((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item
        if (status !== 'NC') return { ...item, status, foto: undefined }
        return { ...item, status }
      })
    )
    if (status === 'NC') {
      setItemFotoAtual(id)
      setTimeout(() => fileInputRef.current?.click(), 100)
    }
  }

  function handleFoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file || itemFotoAtual === null) return
    const url = URL.createObjectURL(file)
    setItens((prev) =>
      prev.map((item) => (item.id === itemFotoAtual ? { ...item, foto: url } : item))
    )
    setItemFotoAtual(null)
    e.target.value = ''
  }

  function progresso() {
    const respondidos = itens.filter((i) => i.status !== null).length
    return Math.round((respondidos / itens.length) * 100)
  }

  function statusGeral() {
    if (itens.some((i) => i.status === 'NC')) return 'com_pendencia'
    return 'conforme'
  }

  async function enviarChecklist() {
    if (!usuario) return
    const naoRespondidos = itens.filter((i) => i.status === null)
    if (naoRespondidos.length > 0) {
      alert(`Ainda há ${naoRespondidos.length} item(ns) sem resposta.`)
      return
    }

    setEnviando(true)

    const { data: veiculo } = await supabase
      .from('veiculos')
      .select('id')
      .eq('placa', usuario.veiculo_placa.replace('-', ''))
      .single()

    if (!veiculo) {
      alert('Veículo não encontrado.')
      setEnviando(false)
      return
    }

    const { data: checklist, error } = await supabase
      .from('checklists')
      .insert({
        veiculo_id: veiculo.id,
        motorista_id: usuario.id,
        data: new Date().toISOString().split('T')[0],
        localidade,
        km_inicial: kmInicial ? parseInt(kmInicial) : null,
        km_final: kmFinal ? parseInt(kmFinal) : null,
        horimetro_inicial: horimetroInicial ? parseFloat(horimetroInicial) : null,
        horimetro_final: horimetroFinal ? parseFloat(horimetroFinal) : null,
        status_geral: statusGeral(),
      })
      .select()
      .single()

    if (error || !checklist) {
      alert('Erro ao salvar checklist.')
      setEnviando(false)
      return
    }

    await supabase.from('itens_checklist').insert(
      itens.map((item) => ({
        checklist_id: checklist.id,
        template_id: item.id,
        status: item.status,
        observacao: item.observacao || null,
        foto_url: null,
      }))
    )

    setSucesso(true)
    setEnviando(false)
  }

  if (sucesso) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8 max-w-sm w-full text-center">
          <div className="w-16 h-16 bg-[#e8f8ec] rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-[#2db84b]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">Checklist enviado!</h2>
          <p className="text-gray-500 text-sm mb-6">Sua inspeção foi registrada com sucesso.</p>
          {statusGeral() === 'com_pendencia' && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-3 mb-6 text-sm text-yellow-700">
              Pendências detectadas. O supervisor foi notificado.
            </div>
          )}
          <button
            onClick={() => router.push('/motorista')}
            className="w-full bg-[#2db84b] text-white font-semibold py-3 rounded-xl"
          >
            Voltar ao início
          </button>
        </div>
      </div>
    )
  }

  const secoes = ['inspecao', 'operacao', 'limpeza']

  return (
    <div className="min-h-screen bg-gray-50 pb-32">
      <header className="bg-[#1e3572] text-white px-4 py-4 sticky top-0 z-10">
        <div className="max-w-lg mx-auto flex items-center gap-3">
          <button onClick={() => router.back()} className="text-white">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <div className="flex-1">
            <p className="font-semibold">Checklist Diário</p>
            <div className="flex items-center gap-2 mt-1">
              <div className="flex-1 bg-[#2db84b] rounded-full h-1.5">
                <div
                  className="bg-white rounded-full h-1.5 transition-all"
                  style={{ width: `${progresso()}%` }}
                />
              </div>
              <span className="text-xs text-white/80">{progresso()}%</span>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-lg mx-auto p-4 space-y-4">
        <div className="bg-white rounded-2xl border border-gray-200 p-4 space-y-3">
          <p className="font-semibold text-gray-900 text-sm">Informações da viagem</p>
          <input
            type="text"
            placeholder="Localidade"
            value={localidade}
            onChange={(e) => setLocalidade(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1e3572]"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              placeholder="Km inicial"
              value={kmInicial}
              onChange={(e) => setKmInicial(e.target.value)}
              className="px-3 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1e3572]"
            />
            <input
              type="number"
              placeholder="Km final"
              value={kmFinal}
              onChange={(e) => setKmFinal(e.target.value)}
              className="px-3 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1e3572]"
            />
            <input
              type="number"
              placeholder="Horímetro inicial"
              value={horimetroInicial}
              onChange={(e) => setHorimetroInicial(e.target.value)}
              className="px-3 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1e3572]"
            />
            <input
              type="number"
              placeholder="Horímetro final"
              value={horimetroFinal}
              onChange={(e) => setHorimetroFinal(e.target.value)}
              className="px-3 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1e3572]"
            />
          </div>
        </div>

        {secoes.map((secao) => (
          <div key={secao} className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
            <div className="bg-gray-50 px-4 py-3 border-b border-gray-200">
              <p className="font-semibold text-gray-900 text-sm">{SECOES[secao]}</p>
            </div>
            <div className="divide-y divide-gray-100">
              {itens
                .filter((item) => item.secao === secao)
                .map((item) => (
                  <div key={item.id} className="p-4">
                    <div className="flex items-start gap-3">
                      <span className="text-xs font-bold text-gray-400 mt-0.5 w-5 flex-shrink-0">
                        {item.numero_item}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm text-gray-800 leading-snug">{item.descricao}</p>
                          {item.pendenciaAnterior && (
                            <span className="flex-shrink-0 text-xs font-semibold bg-orange-100 text-orange-600 px-2 py-0.5 rounded-full">
                              Pendência anterior
                            </span>
                          )}
                        </div>
                        <div className="flex gap-2 mt-3">
                          {(['C', 'NC', 'NA'] as StatusItem[]).map((s) => (
                            <button
                              key={s}
                              disabled={item.pendenciaAnterior}
                              onClick={() => atualizarStatus(item.id, s)}
                              className={`flex-1 py-2 rounded-xl text-xs font-bold border transition-all ${
                                item.pendenciaAnterior
                                  ? s === 'NC'
                                    ? 'bg-red-200 border-red-200 text-red-400 cursor-not-allowed'
                                    : 'bg-gray-50 border-gray-100 text-gray-300 cursor-not-allowed'
                                  : item.status === s
                                  ? s === 'C'
                                    ? 'bg-[#2db84b] border-[#2db84b] text-white'
                                    : s === 'NC'
                                    ? 'bg-red-500 border-red-500 text-white'
                                    : 'bg-gray-400 border-gray-400 text-white'
                                  : 'bg-white border-gray-200 text-gray-500'
                              }`}
                            >
                              {s}
                            </button>
                          ))}
                        </div>
                        {item.status === 'NC' && !item.pendenciaAnterior && (
                          <div className="mt-2 space-y-2">
                            {item.foto ? (
                              <div className="relative">
                                <img
                                  src={item.foto}
                                  alt="Foto do problema"
                                  className="w-full h-32 object-cover rounded-xl"
                                />
                                <button
                                  onClick={() => {
                                    setItemFotoAtual(item.id)
                                    fileInputRef.current?.click()
                                  }}
                                  className="absolute top-2 right-2 bg-black/50 text-white text-xs px-2 py-1 rounded-lg"
                                >
                                  Trocar
                                </button>
                              </div>
                            ) : (
                              <button
                                onClick={() => {
                                  setItemFotoAtual(item.id)
                                  fileInputRef.current?.click()
                                }}
                                className="w-full border-2 border-dashed border-red-300 rounded-xl py-3 text-xs text-red-400 font-medium"
                              >
                                Tirar foto do problema
                              </button>
                            )}
                            <input
                              type="text"
                              placeholder="Observação (opcional)"
                              value={item.observacao || ''}
                              onChange={(e) =>
                                setItens((prev) =>
                                  prev.map((i) =>
                                    i.id === item.id ? { ...i, observacao: e.target.value } : i
                                  )
                                )
                              }
                              className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-red-400"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        ))}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleFoto}
      />

      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4">
        <div className="max-w-lg mx-auto">
          <button
            onClick={enviarChecklist}
            disabled={enviando}
            className="w-full bg-[#2db84b] hover:bg-[#239b3d] text-white font-semibold py-4 rounded-2xl transition-colors disabled:opacity-50 text-base"
          >
            {enviando ? 'Enviando...' : `Enviar Checklist (${progresso()}%)`}
          </button>
        </div>
      </div>
    </div>
  )
}
