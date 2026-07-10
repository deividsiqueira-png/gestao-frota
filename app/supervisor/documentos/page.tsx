'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { DOCUMENTOS_VEICULO, DOCUMENTOS_MOTORISTA, statusDocumento, diasRestantes } from '@/lib/documentos'

interface Documento {
  id: string
  tipo: string
  validade: string
  veiculo_id: string | null
  usuario_id: string | null
  veiculos: { placa: string; modelo: string } | null
  usuarios: { nome: string } | null
}

interface Veiculo { id: string; placa: string; modelo: string }
interface Usuario { id: string; nome: string }

export default function SupervisorDocumentos() {
  const router = useRouter()
  const [documentos, setDocumentos] = useState<Documento[]>([])
  const [veiculos, setVeiculos] = useState<Veiculo[]>([])
  const [motoristas, setMotoristas] = useState<Usuario[]>([])
  const [mostrarForm, setMostrarForm] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [tipo, setTipo] = useState(DOCUMENTOS_VEICULO[0])
  const [validade, setValidade] = useState('')
  const [veiculoId, setVeiculoId] = useState('')
  const [usuarioId, setUsuarioId] = useState('')
  const [vinculo, setVinculo] = useState<'veiculo' | 'motorista'>('veiculo')
  const [editando, setEditando] = useState<Documento | null>(null)
  const [novaValidade, setNovaValidade] = useState('')
  const [atualizando, setAtualizando] = useState(false)

  useEffect(() => {
    const dados = localStorage.getItem('usuario')
    if (!dados) { router.push('/'); return }
    const u = JSON.parse(dados)
    if (!u.perfis?.includes('supervisor')) { router.push('/'); return }
    carregarDados()
  }, [router])

  async function carregarDados() {
    const { data: docs } = await supabase
      .from('documentos')
      .select('*, veiculos(placa, modelo), usuarios(nome)')
      .order('validade', { ascending: true })

    const { data: vs } = await supabase.from('veiculos').select('id, placa, modelo').eq('ativo', true)
    const { data: us } = await supabase.from('usuarios').select('id, nome').contains('perfis', ['motorista'])

    setDocumentos((docs as Documento[]) || [])
    setVeiculos((vs as Veiculo[]) || [])
    setMotoristas((us as Usuario[]) || [])
  }

  async function salvar(e: React.FormEvent) {
    e.preventDefault()
    setSalvando(true)

    await supabase.from('documentos').insert({
      tipo,
      validade,
      veiculo_id: vinculo === 'veiculo' ? veiculoId || null : null,
      usuario_id: vinculo === 'motorista' ? usuarioId || null : null,
    })

    setMostrarForm(false)
    setTipo(DOCUMENTOS_VEICULO[0])
    setValidade('')
    setVeiculoId('')
    setUsuarioId('')
    setSalvando(false)
    carregarDados()
  }

  function badgeStatus(validade: string) {
    const s = statusDocumento(validade)
    const dias = diasRestantes(validade)
    const map = {
      ok: 'bg-[#e8f8ec] text-[#239b3d]',
      a_vencer: 'bg-yellow-100 text-yellow-700',
      vencido: 'bg-red-100 text-red-700',
    }
    const label = {
      ok: `Válido (${dias}d)`,
      a_vencer: `Vence em ${dias}d`,
      vencido: `Vencido há ${Math.abs(dias)}d`,
    }
    return (
      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${map[s]}`}>
        {label[s]}
      </span>
    )
  }

  async function atualizar(e: React.FormEvent) {
    e.preventDefault()
    if (!editando) return
    setAtualizando(true)
    await supabase.from('documentos').update({ validade: novaValidade }).eq('id', editando.id)
    setEditando(null)
    setNovaValidade('')
    setAtualizando(false)
    carregarDados()
  }

  async function excluir(id: string) {
    if (!confirm('Deseja excluir este documento?')) return
    await supabase.from('documentos').delete().eq('id', id)
    carregarDados()
  }

  function handleVinculo(v: 'veiculo' | 'motorista') {
    setVinculo(v)
    setTipo(v === 'veiculo' ? DOCUMENTOS_VEICULO[0] : DOCUMENTOS_MOTORISTA[0])
  }

  const vencidos = documentos.filter(d => statusDocumento(d.validade) === 'vencido').length
  const aVencer = documentos.filter(d => statusDocumento(d.validade) === 'a_vencer').length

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
              <p className="font-semibold">Documentos e Ensaios</p>
            </div>
          </div>
          <button
            onClick={() => setMostrarForm(true)}
            className="bg-white text-[#2db84b] font-semibold px-4 py-2 rounded-xl text-sm hover:bg-[#e8f8ec] transition-colors"
          >
            + Adicionar
          </button>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-6 py-6">
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="bg-white rounded-2xl border border-gray-200 p-5">
            <p className="text-xs text-gray-500 mb-1">Total de documentos</p>
            <p className="text-3xl font-bold text-gray-900">{documentos.length}</p>
          </div>
          <div className="bg-white rounded-2xl border border-yellow-200 p-5">
            <p className="text-xs text-gray-500 mb-1">A vencer (30 dias)</p>
            <p className="text-3xl font-bold text-yellow-500">{aVencer}</p>
          </div>
          <div className="bg-white rounded-2xl border border-red-200 p-5">
            <p className="text-xs text-gray-500 mb-1">Vencidos</p>
            <p className="text-3xl font-bold text-red-500">{vencidos}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
          {documentos.length === 0 ? (
            <div className="text-center py-16 text-gray-400">Nenhum documento cadastrado.</div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">Documento</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">Vinculado a</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">Validade</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">Status</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {documentos.map((d) => (
                  <tr key={d.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">{d.tipo}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {d.veiculos ? `${d.veiculos.placa} — ${d.veiculos.modelo}` : d.usuarios?.nome || '—'}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500">
                      {new Date(d.validade + 'T00:00:00').toLocaleDateString('pt-BR')}
                    </td>
                    <td className="px-4 py-3">{badgeStatus(d.validade)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => { setEditando(d); setNovaValidade(d.validade) }}
                          className="text-xs text-blue-600 hover:text-blue-800 font-medium"
                        >
                          Editar
                        </button>
                        <button
                          onClick={() => excluir(d.id)}
                          className="text-xs text-red-400 hover:text-red-600 font-medium"
                        >
                          Excluir
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {editando && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-1">Atualizar validade</h2>
            <p className="text-sm text-gray-500 mb-5">
              {editando.tipo} — {editando.veiculos ? editando.veiculos.placa : editando.usuarios?.nome}
            </p>
            <form onSubmit={atualizar} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nova data de validade</label>
                <input
                  type="date"
                  value={novaValidade}
                  onChange={(e) => setNovaValidade(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#2db84b]"
                  required
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setEditando(null)}
                  className="flex-1 py-3 rounded-xl border border-gray-200 text-sm font-medium text-gray-600 hover:bg-gray-50">
                  Cancelar
                </button>
                <button type="submit" disabled={atualizando}
                  className="flex-1 py-3 rounded-xl bg-[#2db84b] text-white text-sm font-semibold hover:bg-[#239b3d] disabled:opacity-50">
                  {atualizando ? 'Salvando...' : 'Salvar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {mostrarForm && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-5">Adicionar documento</h2>
            <form onSubmit={salvar} className="space-y-4">
              <div className="flex rounded-xl bg-gray-100 p-1">
                <button type="button" onClick={() => handleVinculo('veiculo')}
                  className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all ${vinculo === 'veiculo' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500'}`}>
                  Veículo
                </button>
                <button type="button" onClick={() => handleVinculo('motorista')}
                  className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all ${vinculo === 'motorista' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500'}`}>
                  Motorista
                </button>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tipo de documento</label>
                <select value={tipo} onChange={(e) => setTipo(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#2db84b]">
                  {(vinculo === 'veiculo' ? DOCUMENTOS_VEICULO : DOCUMENTOS_MOTORISTA).map(t => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>

              {vinculo === 'veiculo' ? (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Veículo</label>
                  <select value={veiculoId} onChange={(e) => setVeiculoId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#2db84b]" required>
                    <option value="">Selecione...</option>
                    {veiculos.map(v => <option key={v.id} value={v.id}>{v.placa} — {v.modelo}</option>)}
                  </select>
                </div>
              ) : (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Motorista</label>
                  <select value={usuarioId} onChange={(e) => setUsuarioId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#2db84b]" required>
                    <option value="">Selecione...</option>
                    {motoristas.map(u => <option key={u.id} value={u.id}>{u.nome}</option>)}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Data de validade</label>
                <input type="date" value={validade} onChange={(e) => setValidade(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#2db84b]" required />
              </div>

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setMostrarForm(false)}
                  className="flex-1 py-3 rounded-xl border border-gray-200 text-sm font-medium text-gray-600 hover:bg-gray-50">
                  Cancelar
                </button>
                <button type="submit" disabled={salvando}
                  className="flex-1 py-3 rounded-xl bg-[#2db84b] text-white text-sm font-semibold hover:bg-[#239b3d] disabled:opacity-50">
                  {salvando ? 'Salvando...' : 'Salvar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
