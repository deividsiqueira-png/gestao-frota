'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { statusDocumento, diasRestantes } from '@/lib/documentos'

interface AlertaCNH {
  validade: string
  status: 'a_vencer' | 'vencido'
  dias: number
}

export default function MotoristaHome() {
  const router = useRouter()
  const [usuario, setUsuario] = useState<{ id: string; nome: string; veiculo_placa: string } | null>(null)
  const [alertaCNH, setAlertaCNH] = useState<AlertaCNH | null>(null)

  useEffect(() => {
    const dados = localStorage.getItem('usuario')
    if (!dados) { router.push('/'); return }
    const u = JSON.parse(dados)
    setUsuario(u)
    verificarCNH(u.id)
  }, [router])

  async function verificarCNH(usuarioId: string) {
    const { data } = await supabase
      .from('documentos')
      .select('validade')
      .eq('usuario_id', usuarioId)
      .eq('tipo', 'CNH')
      .single()

    if (!data) return

    const s = statusDocumento(data.validade)
    if (s === 'a_vencer' || s === 'vencido') {
      setAlertaCNH({
        validade: data.validade,
        status: s,
        dias: diasRestantes(data.validade),
      })
    }
  }

  function sair() {
    localStorage.removeItem('usuario')
    router.push('/')
  }

  if (!usuario) return null

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-[#1e3572] text-white px-4 py-4">
        <div className="flex items-center justify-between max-w-lg mx-auto">
          <div>
            <p className="text-white/80 text-xs">Bem-vindo,</p>
            <p className="font-semibold">{usuario.nome}</p>
          </div>
          <div className="text-right">
            <p className="text-white/80 text-xs">Veículo</p>
            <p className="font-semibold">{usuario.veiculo_placa}</p>
          </div>
        </div>
      </header>

      <main className="max-w-lg mx-auto p-4 space-y-3 mt-4">
        {alertaCNH && (
          <div className={`rounded-2xl p-4 flex items-start gap-3 ${alertaCNH.status === 'vencido' ? 'bg-red-50 border border-red-200' : 'bg-yellow-50 border border-yellow-200'}`}>
            <svg className={`w-5 h-5 flex-shrink-0 mt-0.5 ${alertaCNH.status === 'vencido' ? 'text-red-500' : 'text-yellow-500'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <div>
              <p className={`font-semibold text-sm ${alertaCNH.status === 'vencido' ? 'text-red-700' : 'text-yellow-700'}`}>
                {alertaCNH.status === 'vencido' ? 'CNH vencida!' : 'CNH prestes a vencer!'}
              </p>
              <p className={`text-xs mt-0.5 ${alertaCNH.status === 'vencido' ? 'text-red-600' : 'text-yellow-600'}`}>
                {alertaCNH.status === 'vencido'
                  ? 'Em nossos dados, consta que sua CNH está vencida. Caso já tenha resolvido esse problema, atualize suas informações com o gestor da frota. Obrigado!'
                  : `Vence em ${alertaCNH.dias} dia(s). Providencie a renovação.`}
              </p>
            </div>
          </div>
        )}

        <button
          onClick={() => router.push('/motorista/checklist')}
          className="w-full bg-white border border-gray-200 rounded-2xl p-5 flex items-center gap-4 shadow-sm hover:shadow-md transition-shadow text-left"
        >
          <div className="w-12 h-12 bg-[#e8f8ec] rounded-xl flex items-center justify-center flex-shrink-0">
            <svg className="w-6 h-6 text-[#2db84b]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
            </svg>
          </div>
          <div>
            <p className="font-semibold text-gray-900">Checklist Diário</p>
            <p className="text-sm text-gray-500">Preencher inspeção do veículo</p>
          </div>
          <svg className="w-5 h-5 text-gray-400 ml-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>

        <button
          onClick={() => router.push('/motorista/manutencoes')}
          className="w-full bg-white border border-gray-200 rounded-2xl p-5 flex items-center gap-4 shadow-sm hover:shadow-md transition-shadow text-left"
        >
          <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center flex-shrink-0">
            <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </div>
          <div>
            <p className="font-semibold text-gray-900">Manutenções</p>
            <p className="text-sm text-gray-500">Ver previsão de manutenções</p>
          </div>
          <svg className="w-5 h-5 text-gray-400 ml-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </main>

      <div className="max-w-lg mx-auto px-4 mt-8">
        <button onClick={sair} className="w-full text-gray-400 text-sm py-2 hover:text-gray-600 transition-colors">
          Sair
        </button>
      </div>
    </div>
  )
}
