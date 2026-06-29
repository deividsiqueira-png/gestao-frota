'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

interface Veiculo {
  id: string
  placa: string
  modelo: string
}

interface Manutencao {
  id: string
  tipo: string
  descricao: string
  data_prevista: string
  data_realizada: string | null
  custo: number | null
  status: string
  veiculos: { placa: string; modelo: string }
}

const TIPOS_MANUTENCAO = [
  'Troca de óleo',
  'Revisão geral',
  'Troca de pneus',
  'Freios',
  'Suspensão',
  'Sistema hidráulico',
  'Tacógrafo',
  'Ensaio acústico',
  'Lubrificação do guindauto',
  'Outro',
]

export default function SupervisorManutencoes() {
  const router = useRouter()
  const [usuario, setUsuario] = useState<{ id: string; nome: string } | null>(null)
  const [veiculos, setVeiculos] = useState<Veiculo[]>([])
  const [manutencoes, setManutencoes] = useState<Manutencao[]>([])
  const [mostrarForm, setMostrarForm] = useState(false)
  const [salvando, setSalvando] = useState(false)

  const [veiculoId, setVeiculoId] = useState('')
  const [tipo, setTipo] = useState(TIPOS_MANUTENCAO[0])
  const [descricao, setDescricao] = useState('')
  const [dataPrevista, setDataPrevista] = useState('')

  useEffect(() => {
    const dados = localStorage.getItem('usuario')
    if (!dados) { router.push('/'); return }
    const u = JSON.parse(dados)
    if (!u.perfis?.includes('supervisor')) { router.push('/'); return }
    setUsuario(u)
    carregarDados()
  }, [router])

  async function carregarDados() {
    const { data: vs } = await supabase.from('veiculos').select('id, placa, modelo').eq('ativo', true)
    const { data: ms } = await supabase
      .from('manutencoes')
      .select('*, veiculos(placa, modelo)')
      .order('data_prevista', { ascending: true })

    setVeiculos((vs as Veiculo[]) || [])
    setManutencoes((ms as Manutencao[]) || [])
  }

  async function agendar(e: React.FormEvent) {
    e.preventDefault()
    if (!usuario || !veiculoId) return
    setSalvando(true)

    await supabase.from('manutencoes').insert({
      veiculo_id: veiculoId,
      supervisor_id: usuario.id,
      tipo,
      descricao: descricao || null,
      data_prevista: dataPrevista,
      status: 'agendada',
    })

    setMostrarForm(false)
    setVeiculoId('')
    setTipo(TIPOS_MANUTENCAO[0])
    setDescricao('')
    setDataPrevista('')
    setSalvando(false)
    carregarDados()
  }

  async function marcarRealizada(id: string) {
    const custo = prompt('Qual foi o custo? (deixe em branco se não souber)')
    const hoje = new Date().toISOString().split('T')[0]

    await supabase.from('manutencoes').update({
      status: 'realizada',
      data_realizada: hoje,
      custo: custo ? parseFloat(custo.replace(',', '.')) : null,
    }).eq('id', id)

    carregarDados()
  }

  function statusBadge(status: string) {
    const map: Record<string, string> = {
      agendada: 'bg-blue-100 text-blue-700',
      realizada: 'bg-[#e8f8ec] text-[#239b3d]',
      atrasada: 'bg-red-100 text-red-700',
    }
    return (
      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${map[status] || 'bg-gray-100 text-gray-600'}`}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    )
  }

  function formatarData(data: string) {
    return new Date(data + 'T00:00:00').toLocaleDateString('pt-BR')
  }

  function verificarAtrasadas(manutencoes: Manutencao[]) {
    const hoje = new Date().toISOString().split('T')[0]
    return manutencoes.map(m => ({
      ...m,
      status: m.status === 'agendada' && m.data_prevista < hoje ? 'atrasada' : m.status,
    }))
  }

  const lista = verificarAtrasadas(manutencoes)

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-[#1e3572] text-white px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => router.back()} className="text-white">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <div>
              <p className="text-white/80 text-xs">Supervisor</p>
              <p className="font-semibold">Manutenções</p>
            </div>
          </div>
          <button
            onClick={() => setMostrarForm(true)}
            className="bg-white text-[#2db84b] font-semibold px-4 py-2 rounded-xl text-sm hover:bg-[#e8f8ec] transition-colors"
          >
            + Agendar
          </button>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-6 py-6">
        {lista.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-200 text-center py-16 text-gray-400">
            Nenhuma manutenção agendada ainda.
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">Veículo</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">Tipo</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">Descrição</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">Previsão</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">Status</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {lista.map((m) => (
                  <tr key={m.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <p className="text-sm font-medium text-gray-900">{m.veiculos?.placa}</p>
                      <p className="text-xs text-gray-400">{m.veiculos?.modelo}</p>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">{m.tipo}</td>
                    <td className="px-4 py-3 text-sm text-gray-500">{m.descricao || '—'}</td>
                    <td className="px-4 py-3 text-sm text-gray-500">
                      {m.data_prevista ? formatarData(m.data_prevista) : '—'}
                    </td>
                    <td className="px-4 py-3">{statusBadge(m.status)}</td>
                    <td className="px-4 py-3">
                      {m.status !== 'realizada' && (
                        <button
                          onClick={() => marcarRealizada(m.id)}
                          className="text-xs text-[#2db84b] font-medium hover:underline"
                        >
                          Marcar realizada
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {mostrarForm && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-5">Agendar manutenção</h2>
            <form onSubmit={agendar} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Veículo</label>
                <select
                  value={veiculoId}
                  onChange={(e) => setVeiculoId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#2db84b]"
                  required
                >
                  <option value="">Selecione...</option>
                  {veiculos.map((v) => (
                    <option key={v.id} value={v.id}>{v.placa} — {v.modelo}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tipo</label>
                <select
                  value={tipo}
                  onChange={(e) => setTipo(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#2db84b]"
                >
                  {TIPOS_MANUTENCAO.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Descrição (opcional)</label>
                <input
                  type="text"
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                  placeholder="Ex: Troca de óleo 15W40"
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#2db84b]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Data prevista</label>
                <input
                  type="date"
                  value={dataPrevista}
                  onChange={(e) => setDataPrevista(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#2db84b]"
                  required
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setMostrarForm(false)}
                  className="flex-1 py-3 rounded-xl border border-gray-200 text-sm font-medium text-gray-600 hover:bg-gray-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvando}
                  className="flex-1 py-3 rounded-xl bg-[#2db84b] text-white text-sm font-semibold hover:bg-[#239b3d] disabled:opacity-50"
                >
                  {salvando ? 'Salvando...' : 'Agendar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
