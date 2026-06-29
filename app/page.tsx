'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function Login() {
  const [cpf, setCpf] = useState('')
  const [placa, setPlaca] = useState('')
  const [senha, setSenha] = useState('')
  const [perfil, setPerfil] = useState<'motorista' | 'supervisor' | 'gestor'>('motorista')
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(false)
  const router = useRouter()

  function formatarCpf(valor: string) {
    return valor
      .replace(/\D/g, '')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d{1,2})$/, '$1-$2')
      .slice(0, 14)
  }

  function formatarPlaca(valor: string) {
    return valor.toUpperCase().slice(0, 8)
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setErro('')
    setCarregando(true)

    const res = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cpf, senha, perfil, placa }),
    })

    const dados = await res.json()

    if (!res.ok) {
      setErro(dados.erro || 'Erro ao entrar.')
      setCarregando(false)
      return
    }

    localStorage.setItem('usuario', JSON.stringify(dados.usuario))
    router.push(`/${perfil}`)
    setCarregando(false)
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8">
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-[#2db84b] rounded-2xl mx-auto mb-4 flex items-center justify-center">
              <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-gray-900">Gestão de Frota</h1>
            <p className="text-gray-500 text-sm mt-1">Ecoelétrica</p>
          </div>

          <div className="flex rounded-xl bg-gray-100 p-1 mb-6">
            {(['motorista', 'supervisor', 'gestor'] as const).map((p) => (
              <button
                key={p}
                onClick={() => { setPerfil(p); setErro('') }}
                className={`flex-1 py-2 text-xs font-medium rounded-lg transition-all capitalize ${
                  perfil === p
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {p === 'motorista' ? 'Motorista' : p === 'supervisor' ? 'Supervisor' : 'Gestor'}
              </button>
            ))}
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">CPF</label>
              <input
                type="text"
                inputMode="numeric"
                placeholder="000.000.000-00"
                value={cpf}
                onChange={(e) => setCpf(formatarCpf(e.target.value))}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#2db84b] text-gray-900 text-base"
                required
              />
            </div>

            {perfil === 'motorista' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Placa do Veículo</label>
                <input
                  type="text"
                  placeholder="ABC-1234"
                  value={placa}
                  onChange={(e) => setPlaca(formatarPlaca(e.target.value))}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#2db84b] text-gray-900 text-base"
                  required
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Senha</label>
              <input
                type="password"
                placeholder="••••••••"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#2db84b] text-gray-900 text-base"
                required
              />
            </div>

            {erro && (
              <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-600">
                {erro}
              </div>
            )}

            <button
              type="submit"
              disabled={carregando}
              className="w-full bg-[#2db84b] hover:bg-[#239b3d] text-white font-semibold py-3 rounded-xl transition-colors disabled:opacity-50 text-base"
            >
              {carregando ? 'Entrando...' : 'Entrar'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
