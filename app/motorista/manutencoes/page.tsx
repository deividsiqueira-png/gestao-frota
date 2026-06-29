'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

interface Manutencao {
  id: string
  tipo: string
  descricao: string | null
  data_prevista: string
  data_realizada: string | null
  status: string
}

export default function MotoristaManutencoes() {
  const router = useRouter()
  const [manutencoes, setManutencoes] = useState<Manutencao[]>([])
  const [veiculo, setVeiculo] = useState<{ id: string; placa: string; modelo: string } | null>(null)
  const [carregando, setCarregando] = useState(true)

  useEffect(() => {
    const dados = localStorage.getItem('usuario')
    if (!dados) { router.push('/'); return }
    const u = JSON.parse(dados)
    carregarDados(u.veiculo_placa)
  }, [router])

  async function carregarDados(placa: string) {
    const { data: v } = await supabase
      .from('veiculos')
      .select('id, placa, modelo')
      .ilike('placa', placa.replace(/[-\s]/g, ''))
      .single()

    if (!v) { setCarregando(false); return }
    setVeiculo(v)

    const { data: ms } = await supabase
      .from('manutencoes')
      .select('id, tipo, descricao, data_prevista, data_realizada, status')
      .eq('veiculo_id', v.id)
      .order('data_prevista', { ascending: true })

    setManutencoes((ms as Manutencao[]) || [])
    setCarregando(false)
  }

  function statusInfo(m: Manutencao) {
    const hoje = new Date().toISOString().split('T')[0]
    if (m.data_realizada) return { label: 'Realizada', cor: 'bg-[#e8f8ec] text-[#239b3d]' }
    if (m.data_prevista < hoje) return { label: 'Atrasada', cor: 'bg-red-100 text-red-700' }
    const diff = Math.floor((new Date(m.data_prevista).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))
    if (diff <= 7) return { label: `Vence em ${diff}d`, cor: 'bg-yellow-100 text-yellow-700' }
    return { label: 'Agendada', cor: 'bg-blue-100 text-blue-700' }
  }

  function formatarData(data: string) {
    return new Date(data + 'T00:00:00').toLocaleDateString('pt-BR')
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-[#1e3572] text-white px-4 py-4">
        <div className="max-w-lg mx-auto flex items-center gap-3">
          <button onClick={() => router.back()} className="text-white">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <div>
            <p className="font-semibold">Manutenções</p>
            {veiculo && <p className="text-white/80 text-xs">{veiculo.placa} — {veiculo.modelo}</p>}
          </div>
        </div>
      </header>

      <div className="max-w-lg mx-auto p-4 space-y-3 mt-2">
        {carregando ? (
          <div className="text-center py-12 text-gray-400">Carregando...</div>
        ) : manutencoes.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-200 text-center py-12 text-gray-400">
            Nenhuma manutenção agendada para este veículo.
          </div>
        ) : (
          manutencoes.map((m) => {
            const s = statusInfo(m)
            return (
              <div key={m.id} className="bg-white rounded-2xl border border-gray-200 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <p className="font-semibold text-gray-900">{m.tipo}</p>
                    {m.descricao && <p className="text-sm text-gray-500 mt-0.5">{m.descricao}</p>}
                    <div className="flex items-center gap-2 mt-2 text-xs text-gray-400">
                      {m.data_realizada ? (
                        <span>Realizada em {formatarData(m.data_realizada)}</span>
                      ) : (
                        <span>Prevista para {formatarData(m.data_prevista)}</span>
                      )}
                    </div>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium flex-shrink-0 ${s.cor}`}>
                    {s.label}
                  </span>
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
