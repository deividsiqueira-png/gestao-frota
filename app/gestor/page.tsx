'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

interface ResumoVeiculo {
  placa: string
  modelo: string
  total_checklists: number
  total_pendencias: number
  dias_parado: number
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

export default function GestorHome() {
  const router = useRouter()
  const [usuario, setUsuario] = useState<{ nome: string } | null>(null)
  const [aba, setAba] = useState<'resumo' | 'financeiro' | 'ranking'>('resumo')
  const [manutencoes, setManutencoes] = useState<Manutencao[]>([])
  const [veiculos, setVeiculos] = useState<ResumoVeiculo[]>([])
  const [totalGasto, setTotalGasto] = useState(0)
  const [totalPendencias, setTotalPendencias] = useState(0)
  const [totalChecklists, setTotalChecklists] = useState(0)
  const [carregando, setCarregando] = useState(true)

  useEffect(() => {
    const dados = localStorage.getItem('usuario')
    if (!dados) { router.push('/'); return }
    const u = JSON.parse(dados)
    if (!u.perfis?.includes('gestor')) { router.push('/'); return }
    setUsuario(u)
    carregarDados()
  }, [router])

  async function carregarDados() {
    setCarregando(true)

    const { data: manus } = await supabase
      .from('manutencoes')
      .select('*, veiculos(placa, modelo)')
      .order('data_prevista', { ascending: false })

    const { data: checklists } = await supabase
      .from('checklists')
      .select('id, veiculo_id, veiculos(placa, modelo)')

    const { data: pendencias } = await supabase
      .from('itens_checklist')
      .select('id, checklist_id, template_id, checklists(data)')
      .eq('status', 'NC')
      .order('created_at', { ascending: true })

    const { data: veiculosList } = await supabase
      .from('veiculos')
      .select('id, placa, modelo')
      .eq('ativo', true)

    const manusList = (manus as Manutencao[]) || []
    setManutencoes(manusList)

    const gasto = manusList
      .filter(m => m.custo && m.data_realizada)
      .reduce((acc, m) => acc + (m.custo || 0), 0)
    setTotalGasto(gasto)
    setTotalChecklists((checklists || []).length)

    if (veiculosList && checklists && pendencias) {
      const resumo = veiculosList.map(v => {
        const cls = checklists.filter((c: any) => c.veiculo_id === v.id)
        const clsIds = new Set(cls.map((c: any) => c.id))
        const grupos = new Map<number, any[]>()
        ;(pendencias as any[]).filter(p => clsIds.has(p.checklist_id)).forEach(p => {
          if (!grupos.has(p.template_id)) grupos.set(p.template_id, [])
          grupos.get(p.template_id)!.push(p)
        })
        const hoje = new Date()
        let maxDias = 0
        grupos.forEach(items => {
          const d = new Date(items[0].checklists?.data + 'T00:00:00')
          const dias = Math.floor((hoje.getTime() - d.getTime()) / (1000 * 60 * 60 * 24))
          if (dias > maxDias) maxDias = dias
        })
        return {
          placa: v.placa,
          modelo: v.modelo,
          total_checklists: cls.length,
          total_pendencias: grupos.size,
          dias_parado: maxDias,
        }
      }).sort((a, b) => b.total_pendencias - a.total_pendencias)
      setVeiculos(resumo)
      setTotalPendencias(resumo.reduce((acc, v) => acc + v.total_pendencias, 0))
    }

    setCarregando(false)
  }

  function sair() {
    localStorage.removeItem('usuario')
    router.push('/')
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

  if (!usuario) return null

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-[#1e3572] text-white px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div>
            <p className="text-white/80 text-xs">Gestor do Contrato</p>
            <p className="font-semibold text-lg">{usuario.nome}</p>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-white/80 text-sm">
              {new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' })}
            </span>
            <button onClick={sair} className="text-white/60 hover:text-white text-sm">Sair</button>
          </div>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-6 py-6">
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="bg-white rounded-2xl border border-gray-200 p-5">
            <p className="text-xs text-gray-500 mb-1">Total gasto em manutenções</p>
            <p className="text-2xl font-bold text-gray-900">
              {totalGasto.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-gray-200 p-5">
            <p className="text-xs text-gray-500 mb-1">Checklists realizados</p>
            <p className="text-2xl font-bold text-gray-900">{totalChecklists}</p>
          </div>
          <div className="bg-white rounded-2xl border border-gray-200 p-5">
            <p className="text-xs text-gray-500 mb-1">Itens NC acumulados</p>
            <p className="text-2xl font-bold text-red-500">{totalPendencias}</p>
          </div>
        </div>

        <div className="flex gap-1 bg-gray-100 p-1 rounded-xl mb-6 w-fit">
          {(['resumo', 'financeiro', 'ranking'] as const).map((a) => (
            <button
              key={a}
              onClick={() => setAba(a)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${aba === a ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'}`}
            >
              {a === 'resumo' ? 'Manutenções' : a === 'financeiro' ? 'Financeiro' : 'Ranking de veículos'}
            </button>
          ))}
        </div>

        {carregando ? (
          <div className="text-center py-12 text-gray-400">Carregando...</div>
        ) : aba === 'resumo' ? (
          <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
            {manutencoes.length === 0 ? (
              <div className="text-center py-12 text-gray-400">Nenhuma manutenção registrada.</div>
            ) : (
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200">
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">Veículo</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">Tipo</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">Prev.</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">Realizada</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">Custo</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {manutencoes.map((m) => (
                    <tr key={m.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <p className="text-sm font-medium text-gray-900">{m.veiculos?.placa}</p>
                        <p className="text-xs text-gray-400">{m.veiculos?.modelo}</p>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-700">{m.tipo}</td>
                      <td className="px-4 py-3 text-sm text-gray-500">{m.data_prevista ? formatarData(m.data_prevista) : '—'}</td>
                      <td className="px-4 py-3 text-sm text-gray-500">{m.data_realizada ? formatarData(m.data_realizada) : '—'}</td>
                      <td className="px-4 py-3 text-sm text-gray-700">
                        {m.custo ? m.custo.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : '—'}
                      </td>
                      <td className="px-4 py-3">{statusBadge(m.status)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        ) : aba === 'financeiro' ? (
          <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
            {manutencoes.filter(m => m.custo).length === 0 ? (
              <div className="text-center py-12 text-gray-400">Nenhum gasto registrado ainda.</div>
            ) : (
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200">
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">Veículo</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">Manutenção</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">Data</th>
                    <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500">Custo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {manutencoes.filter(m => m.custo && m.data_realizada).map((m) => (
                    <tr key={m.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm font-medium text-gray-900">{m.veiculos?.placa}</td>
                      <td className="px-4 py-3 text-sm text-gray-700">{m.tipo}</td>
                      <td className="px-4 py-3 text-sm text-gray-500">{formatarData(m.data_realizada!)}</td>
                      <td className="px-4 py-3 text-sm font-semibold text-gray-900 text-right">
                        {m.custo!.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-gray-50 border-t-2 border-gray-200">
                    <td colSpan={3} className="px-4 py-3 text-sm font-bold text-gray-900">Total</td>
                    <td className="px-4 py-3 text-sm font-bold text-gray-900 text-right">
                      {totalGasto.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                    </td>
                  </tr>
                </tbody>
              </table>
            )}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">Posição</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">Veículo</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">Checklists</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">Itens NC</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">Taxa NC</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">Pend. mais antiga</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {veiculos.map((v, i) => (
                  <tr key={v.placa} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${i === 0 ? 'bg-red-100 text-red-700' : i === 1 ? 'bg-yellow-100 text-yellow-700' : 'bg-gray-100 text-gray-600'}`}>
                        {i + 1}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-sm font-medium text-gray-900">{v.placa}</p>
                      <p className="text-xs text-gray-400">{v.modelo}</p>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">{v.total_checklists}</td>
                    <td className="px-4 py-3 text-sm font-semibold text-red-500">{v.total_pendencias}</td>
                    <td className="px-4 py-3 text-sm text-gray-500">
                      {v.total_checklists > 0
                        ? `${Math.round((v.total_pendencias / v.total_checklists) * 100)}%`
                        : '—'}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      {v.total_pendencias === 0 ? (
                        <span className="text-gray-400">—</span>
                      ) : (
                        <span className={`font-semibold ${v.dias_parado >= 7 ? 'text-red-500' : 'text-orange-500'}`}>
                          {v.dias_parado === 0 ? 'hoje' : `${v.dias_parado}d`}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
