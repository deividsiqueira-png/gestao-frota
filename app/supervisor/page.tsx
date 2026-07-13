'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

interface Checklist {
  id: string
  data: string
  status_geral: string
  localidade: string
  veiculos: { placa: string; modelo: string }
  usuarios: { nome: string }
}

interface Pendencia {
  id: string
  checklist_id: string
  template_id: number
  descricao: string
  status: string
  foto_url: string | null
  checklist_templates: { descricao: string; numero_item: number }
  checklists: { data: string; veiculo_id: string; veiculos: { placa: string } }
  primeiraData?: string
  diasSemResolucao?: number
}

export default function SupervisorHome() {
  const router = useRouter()
  const [usuario, setUsuario] = useState<{ nome: string } | null>(null)
  const [checklists, setChecklists] = useState<Checklist[]>([])
  const [pendencias, setPendencias] = useState<Pendencia[]>([])
  const [aba, setAba] = useState<'visao_geral' | 'pendencias'>('visao_geral')
  const [carregando, setCarregando] = useState(true)
  const [agendando, setAgendando] = useState<Pendencia | null>(null)
  const [tipoManutencao, setTipoManutencao] = useState('Outro')
  const [descricaoManutencao, setDescricaoManutencao] = useState('')
  const [dataPrevManutencao, setDataPrevManutencao] = useState('')
  const [salvandoManutencao, setSalvandoManutencao] = useState(false)

  useEffect(() => {
    const dados = localStorage.getItem('usuario')
    if (!dados) { router.push('/'); return }
    const u = JSON.parse(dados)
    if (!u.perfis?.includes('supervisor')) { router.push('/'); return }
    setUsuario(u)
    carregarDados()
  }, [router])

  async function carregarDados() {
    setCarregando(true)

    const { data: cls } = await supabase
      .from('checklists')
      .select('id, data, status_geral, localidade, veiculos(placa, modelo), usuarios(nome)')
      .order('data', { ascending: false })
      .limit(20)

    const { data: pend } = await supabase
      .from('itens_checklist')
      .select('id, checklist_id, template_id, status, foto_url, checklist_templates(descricao, numero_item), checklists(data, veiculo_id, veiculos(placa))')
      .eq('status', 'NC')
      .order('created_at', { ascending: true })

    setChecklists((cls as unknown as Checklist[]) || [])

    const rawPend = (pend as unknown as Pendencia[]) || []
    const grupos = new Map<string, Pendencia[]>()
    rawPend.forEach(p => {
      const key = `${p.template_id}-${p.checklists?.veiculos?.placa}`
      if (!grupos.has(key)) grupos.set(key, [])
      grupos.get(key)!.push(p)
    })
    const hoje = new Date()
    const pendenciasUnicas = Array.from(grupos.values()).map(items => {
      const primeiro = items[0]
      const ultimo = items[items.length - 1]
      const primeiraData = new Date(primeiro.checklists?.data + 'T00:00:00')
      const dias = Math.floor((hoje.getTime() - primeiraData.getTime()) / (1000 * 60 * 60 * 24))
      return { ...ultimo, primeiraData: primeiro.checklists?.data, diasSemResolucao: dias }
    })
    setPendencias(pendenciasUnicas)
    setCarregando(false)
  }

  function sair() {
    localStorage.removeItem('usuario')
    router.push('/')
  }

  function statusBadge(status: string) {
    if (status === 'conforme') return (
      <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-[#e8f8ec] text-[#239b3d]">Conforme</span>
    )
    if (status === 'com_pendencia') return (
      <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-700">Pendência</span>
    )
    return (
      <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-700">Crítico</span>
    )
  }

  function formatarData(data: string) {
    return new Date(data + 'T00:00:00').toLocaleDateString('pt-BR')
  }

  async function agendarManutencao(e: React.FormEvent) {
    e.preventDefault()
    if (!agendando) return
    setSalvandoManutencao(true)
    await supabase.from('manutencoes').insert({
      veiculo_id: agendando.checklists?.veiculo_id,
      tipo: tipoManutencao,
      descricao: descricaoManutencao,
      data_prevista: dataPrevManutencao,
      status: 'agendada',
    })
    setAgendando(null)
    setTipoManutencao('Outro')
    setDescricaoManutencao('')
    setDataPrevManutencao('')
    setSalvandoManutencao(false)
  }

  if (!usuario) return null

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-[#1e3572] text-white px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div>
            <p className="text-white/80 text-xs">Supervisor</p>
            <p className="font-semibold text-lg">{usuario.nome}</p>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-white/80 text-sm hidden sm:block">
              {new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' })}
            </span>
            <button
              onClick={() => router.push('/supervisor/admin')}
              className="bg-white/20 hover:bg-white/30 text-white text-sm font-medium px-3 py-1.5 rounded-lg transition-colors"
            >
              Admin
            </button>
            <button
              onClick={() => router.push('/supervisor/manutencoes')}
              className="bg-white/20 hover:bg-white/30 text-white text-sm font-medium px-3 py-1.5 rounded-lg transition-colors"
            >
              Manutenções
            </button>
            <button
              onClick={() => router.push('/supervisor/documentos')}
              className="bg-white/20 hover:bg-white/30 text-white text-sm font-medium px-3 py-1.5 rounded-lg transition-colors"
            >
              Documentos
            </button>
            <button onClick={sair} className="text-white/60 hover:text-white text-sm transition-colors">
              Sair
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-6 py-6">
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="bg-white rounded-2xl border border-gray-200 p-5">
            <p className="text-xs text-gray-500 mb-1">Checklists hoje</p>
            <p className="text-3xl font-bold text-gray-900">
              {checklists.filter(c => c.data === new Date().toISOString().split('T')[0]).length}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-gray-200 p-5">
            <p className="text-xs text-gray-500 mb-1">Com pendência</p>
            <p className="text-3xl font-bold text-yellow-500">
              {checklists.filter(c => c.status_geral === 'com_pendencia').length}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-gray-200 p-5">
            <p className="text-xs text-gray-500 mb-1">Itens NC abertos</p>
            <p className="text-3xl font-bold text-red-500">{pendencias.length}</p>
          </div>
        </div>

        <div className="flex gap-1 bg-gray-100 p-1 rounded-xl mb-6 w-fit">
          <button
            onClick={() => setAba('visao_geral')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${aba === 'visao_geral' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'}`}
          >
            Checklists recentes
          </button>
          <button
            onClick={() => setAba('pendencias')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${aba === 'pendencias' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'}`}
          >
            Pendências
            {pendencias.length > 0 && (
              <span className="bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                {pendencias.length}
              </span>
            )}
          </button>
        </div>

        {carregando ? (
          <div className="text-center py-12 text-gray-400">Carregando...</div>
        ) : aba === 'visao_geral' ? (
          <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
            {checklists.length === 0 ? (
              <div className="text-center py-12 text-gray-400">Nenhum checklist registrado ainda.</div>
            ) : (
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200">
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">Data</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">Veículo</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">Motorista</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">Localidade</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {checklists.map((c) => (
                    <tr key={c.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 text-sm text-gray-700">{formatarData(c.data)}</td>
                      <td className="px-4 py-3">
                        <p className="text-sm font-medium text-gray-900">{c.veiculos?.placa}</p>
                        <p className="text-xs text-gray-400">{c.veiculos?.modelo}</p>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-700">{c.usuarios?.nome}</td>
                      <td className="px-4 py-3 text-sm text-gray-500">{c.localidade || '—'}</td>
                      <td className="px-4 py-3">{statusBadge(c.status_geral)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {pendencias.length === 0 ? (
              <div className="bg-white rounded-2xl border border-gray-200 text-center py-12 text-gray-400">
                Nenhuma pendência aberta.
              </div>
            ) : (
              pendencias.map((p) => (
                <div key={p.id} className="bg-white rounded-2xl border border-yellow-200 p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <span className="text-xs font-bold text-gray-400">Item {p.checklist_templates?.numero_item}</span>
                        <span className="text-xs text-gray-400">•</span>
                        <span className="text-xs text-gray-400">{p.checklists?.veiculos?.placa}</span>
                        <span className="text-xs text-gray-400">•</span>
                        <span className="text-xs text-gray-400">desde {formatarData(p.primeiraData || p.checklists?.data)}</span>
                        {(p.diasSemResolucao ?? 0) >= 0 && (
                          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${(p.diasSemResolucao ?? 0) >= 7 ? 'bg-red-100 text-red-600' : 'bg-orange-100 text-orange-600'}`}>
                            {p.diasSemResolucao === 0 ? 'hoje' : `${p.diasSemResolucao}d sem resolução`}
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-medium text-gray-900">{p.checklist_templates?.descricao}</p>
                    </div>
                    <div className="flex flex-col items-end gap-2 flex-shrink-0">
                      <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-700">NC</span>
                      <button
                        onClick={() => { setAgendando(p); setDescricaoManutencao(p.checklist_templates?.descricao || '') }}
                        className="text-xs bg-[#1e3572] text-white px-3 py-1.5 rounded-lg font-medium hover:bg-[#162960] transition-colors"
                      >
                        Agendar
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {agendando && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-1">Agendar manutenção</h2>
            <p className="text-sm text-gray-500 mb-5">
              {agendando.checklists?.veiculos?.placa} — {agendando.checklist_templates?.descricao}
            </p>
            <form onSubmit={agendarManutencao} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tipo</label>
                <select value={tipoManutencao} onChange={(e) => setTipoManutencao(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#2db84b]">
                  {['Troca de óleo','Revisão geral','Troca de pneus','Freios','Suspensão','Sistema hidráulico','Tacógrafo','Ensaio acústico','Lubrificação do guindauto','Outro'].map(t => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Descrição</label>
                <input type="text" value={descricaoManutencao} onChange={(e) => setDescricaoManutencao(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#2db84b]"
                  placeholder="Descrição do serviço" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Data prevista</label>
                <input type="date" value={dataPrevManutencao} onChange={(e) => setDataPrevManutencao(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#2db84b]"
                  required />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setAgendando(null)}
                  className="flex-1 py-3 rounded-xl border border-gray-200 text-sm font-medium text-gray-600 hover:bg-gray-50">
                  Cancelar
                </button>
                <button type="submit" disabled={salvandoManutencao}
                  className="flex-1 py-3 rounded-xl bg-[#1e3572] text-white text-sm font-semibold hover:bg-[#162960] disabled:opacity-50">
                  {salvandoManutencao ? 'Salvando...' : 'Agendar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
