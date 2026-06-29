'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

interface Usuario {
  id: string
  nome: string
  cpf: string
  perfis: string[]
  ativo: boolean
}

interface Veiculo {
  id: string
  placa: string
  modelo: string
  ano: number | null
  tipo: string | null
  ativo: boolean
}

const TIPOS_VEICULO = ['Guindauto/Munck', 'Caminhão Cesto Aéreo', 'Caminhão', 'Van', 'Carro administrativo', 'Outro']

export default function Admin() {
  const router = useRouter()
  const [aba, setAba] = useState<'usuarios' | 'veiculos'>('usuarios')
  const [usuarios, setUsuarios] = useState<Usuario[]>([])
  const [veiculos, setVeiculos] = useState<Veiculo[]>([])
  const [mostrarFormUsuario, setMostrarFormUsuario] = useState(false)
  const [mostrarFormVeiculo, setMostrarFormVeiculo] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')

  const [nome, setNome] = useState('')
  const [cpf, setCpf] = useState('')
  const [perfis, setPerfis] = useState<string[]>(['motorista'])
  const [senha, setSenha] = useState('')
  const [cnhValidade, setCnhValidade] = useState('')

  const [placa, setPlaca] = useState('')
  const [modelo, setModelo] = useState('')
  const [ano, setAno] = useState('')
  const [tipo, setTipo] = useState(TIPOS_VEICULO[0])

  useEffect(() => {
    const dados = localStorage.getItem('usuario')
    if (!dados) { router.push('/'); return }
    const u = JSON.parse(dados)
    if (!u.perfis?.includes('supervisor')) { router.push('/'); return }
    carregarDados()
  }, [router])

  async function carregarDados() {
    const { data: us } = await supabase.from('usuarios').select('id, nome, cpf, perfis, ativo').order('nome')
    const { data: vs } = await supabase.from('veiculos').select('id, placa, modelo, ano, tipo, ativo').order('placa')
    setUsuarios((us as Usuario[]) || [])
    setVeiculos((vs as Veiculo[]) || [])
  }

  function togglePerfil(p: string) {
    setPerfis(prev => prev.includes(p) ? prev.filter(x => x !== p) : [...prev, p])
  }

  function formatarCpf(valor: string) {
    return valor.replace(/\D/g, '').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2').slice(0, 14)
  }

  async function cadastrarUsuario(e: React.FormEvent) {
    e.preventDefault()
    setErro('')
    if (perfis.length === 0) { setErro('Selecione ao menos um perfil.'); return }
    setSalvando(true)

    const res = await fetch('/api/admin/create-user', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nome, cpf, senha, perfis, cnhValidade, segredo: 'eco2026frota' }),
    })

    const dados = await res.json()
    if (!res.ok) { setErro(dados.erro || 'Erro ao cadastrar.'); setSalvando(false); return }

    setMostrarFormUsuario(false)
    resetFormUsuario()
    setSalvando(false)
    carregarDados()
  }

  async function cadastrarVeiculo(e: React.FormEvent) {
    e.preventDefault()
    setErro('')
    setSalvando(true)

    const { error } = await supabase.from('veiculos').insert({
      placa: placa.replace(/[-\s]/g, '').toUpperCase(),
      modelo, ano: ano ? parseInt(ano) : null, tipo, ativo: true,
    })

    if (error) {
      setErro('Erro ao cadastrar veículo. Placa já existe?')
      setSalvando(false)
      return
    }

    setMostrarFormVeiculo(false)
    resetFormVeiculo()
    setSalvando(false)
    carregarDados()
  }

  async function toggleAtivo(tabela: 'usuarios' | 'veiculos', id: string, ativo: boolean) {
    await supabase.from(tabela).update({ ativo: !ativo }).eq('id', id)
    carregarDados()
  }

  function resetFormUsuario() {
    setNome(''); setCpf(''); setPerfis(['motorista']); setSenha(''); setCnhValidade(''); setErro('')
  }

  function resetFormVeiculo() {
    setPlaca(''); setModelo(''); setAno(''); setTipo(TIPOS_VEICULO[0])
  }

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
              <p className="font-semibold">Administração</p>
            </div>
          </div>
          <button
            onClick={() => aba === 'usuarios' ? setMostrarFormUsuario(true) : setMostrarFormVeiculo(true)}
            className="bg-white text-[#1e3572] font-semibold px-4 py-2 rounded-xl text-sm hover:bg-gray-100 transition-colors"
          >
            + {aba === 'usuarios' ? 'Novo usuário' : 'Novo veículo'}
          </button>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-6 py-6">
        <div className="flex gap-1 bg-gray-100 p-1 rounded-xl mb-6 w-fit">
          <button onClick={() => setAba('usuarios')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${aba === 'usuarios' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'}`}>
            Usuários
          </button>
          <button onClick={() => setAba('veiculos')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${aba === 'veiculos' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'}`}>
            Veículos
          </button>
        </div>

        {aba === 'usuarios' ? (
          <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
            {usuarios.length === 0 ? (
              <div className="text-center py-12 text-gray-400">Nenhum usuário cadastrado.</div>
            ) : (
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200">
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">Nome</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">CPF</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">Perfis</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">Status</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {usuarios.map((u) => (
                    <tr key={u.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm font-medium text-gray-900">{u.nome}</td>
                      <td className="px-4 py-3 text-sm text-gray-500">{u.cpf}</td>
                      <td className="px-4 py-3">
                        <div className="flex gap-1 flex-wrap">
                          {u.perfis?.map(p => (
                            <span key={p} className="px-2 py-0.5 rounded-full text-xs font-medium bg-[#1e3572]/10 text-[#1e3572] capitalize">{p}</span>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${u.ativo ? 'bg-[#e8f8ec] text-[#239b3d]' : 'bg-gray-100 text-gray-500'}`}>
                          {u.ativo ? 'Ativo' : 'Inativo'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <button onClick={() => toggleAtivo('usuarios', u.id, u.ativo)}
                          className="text-xs text-gray-400 hover:text-gray-600 hover:underline">
                          {u.ativo ? 'Desativar' : 'Ativar'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
            {veiculos.length === 0 ? (
              <div className="text-center py-12 text-gray-400">Nenhum veículo cadastrado.</div>
            ) : (
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200">
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">Placa</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">Modelo</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">Ano</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">Tipo</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">Status</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {veiculos.map((v) => (
                    <tr key={v.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm font-bold text-gray-900">{v.placa}</td>
                      <td className="px-4 py-3 text-sm text-gray-700">{v.modelo}</td>
                      <td className="px-4 py-3 text-sm text-gray-500">{v.ano || '—'}</td>
                      <td className="px-4 py-3 text-sm text-gray-500">{v.tipo || '—'}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${v.ativo ? 'bg-[#e8f8ec] text-[#239b3d]' : 'bg-gray-100 text-gray-500'}`}>
                          {v.ativo ? 'Ativo' : 'Inativo'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <button onClick={() => toggleAtivo('veiculos', v.id, v.ativo)}
                          className="text-xs text-gray-400 hover:text-gray-600 hover:underline">
                          {v.ativo ? 'Desativar' : 'Ativar'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>

      {mostrarFormUsuario && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-bold text-gray-900 mb-5">Novo usuário</h2>
            <form onSubmit={cadastrarUsuario} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nome completo</label>
                <input type="text" value={nome} onChange={e => setNome(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#1e3572]" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">CPF</label>
                <input type="text" value={cpf} onChange={e => setCpf(formatarCpf(e.target.value))}
                  placeholder="000.000.000-00" inputMode="numeric"
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1e3572]" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Perfis</label>
                <div className="flex gap-2 flex-wrap">
                  {['motorista', 'supervisor', 'gestor'].map(p => (
                    <button key={p} type="button" onClick={() => togglePerfil(p)}
                      className={`px-3 py-1.5 rounded-xl text-sm font-medium border transition-all ${perfis.includes(p) ? 'bg-[#1e3572] text-white border-[#1e3572]' : 'bg-white text-gray-500 border-gray-200'}`}>
                      {p.charAt(0).toUpperCase() + p.slice(1)}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Senha inicial</label>
                <input type="password" value={senha} onChange={e => setSenha(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#1e3572]" required />
              </div>
              {perfis.includes('motorista') && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Validade da CNH</label>
                  <input type="date" value={cnhValidade} onChange={e => setCnhValidade(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#1e3572]" />
                </div>
              )}
              {erro && <p className="text-red-600 text-sm">{erro}</p>}
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => { setMostrarFormUsuario(false); resetFormUsuario() }}
                  className="flex-1 py-3 rounded-xl border border-gray-200 text-sm font-medium text-gray-600 hover:bg-gray-50">
                  Cancelar
                </button>
                <button type="submit" disabled={salvando}
                  className="flex-1 py-3 rounded-xl bg-[#2db84b] text-white text-sm font-semibold hover:bg-[#239b3d] disabled:opacity-50">
                  {salvando ? 'Salvando...' : 'Cadastrar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {mostrarFormVeiculo && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-5">Novo veículo</h2>
            <form onSubmit={cadastrarVeiculo} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Placa</label>
                <input type="text" value={placa} onChange={e => setPlaca(e.target.value.toUpperCase())}
                  placeholder="ABC1234"
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1e3572]" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Modelo</label>
                <input type="text" value={modelo} onChange={e => setModelo(e.target.value)}
                  placeholder="Ex: Mercedes Actros"
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1e3572]" required />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Ano</label>
                  <input type="number" value={ano} onChange={e => setAno(e.target.value)}
                    placeholder="2020"
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1e3572]" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tipo</label>
                  <select value={tipo} onChange={e => setTipo(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#1e3572]">
                    {TIPOS_VEICULO.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
              </div>
              {erro && <p className="text-red-600 text-sm">{erro}</p>}
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => { setMostrarFormVeiculo(false); resetFormVeiculo(); setErro('') }}
                  className="flex-1 py-3 rounded-xl border border-gray-200 text-sm font-medium text-gray-600 hover:bg-gray-50">
                  Cancelar
                </button>
                <button type="submit" disabled={salvando}
                  className="flex-1 py-3 rounded-xl bg-[#2db84b] text-white text-sm font-semibold hover:bg-[#239b3d] disabled:opacity-50">
                  {salvando ? 'Salvando...' : 'Cadastrar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
