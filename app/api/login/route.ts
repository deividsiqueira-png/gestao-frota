import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

export async function POST(req: NextRequest) {
  const { cpf, senha, perfil, placa } = await req.json()

  const cpfLimpo = cpf.replace(/\D/g, '')

  const { data: usuario, error } = await supabase
    .from('usuarios')
    .select('*')
    .eq('cpf', cpfLimpo)
    .eq('ativo', true)
    .contains('perfis', [perfil])
    .single()

  if (error || !usuario) {
    return NextResponse.json({ erro: 'CPF não autorizado para este perfil.' }, { status: 401 })
  }

  const senhaValida = await bcrypt.compare(senha, usuario.senha_hash)
  if (!senhaValida) {
    return NextResponse.json({ erro: 'Senha incorreta.' }, { status: 401 })
  }

  if (perfil === 'motorista' && placa) {
    const placaLimpa = placa.replace(/[-\s]/g, '').toUpperCase()
    const { data: veiculo } = await supabase
      .from('veiculos')
      .select('id')
      .ilike('placa', placaLimpa)
      .single()

    if (!veiculo) {
      return NextResponse.json({ erro: 'Placa não encontrada.' }, { status: 404 })
    }
  }

  const { senha_hash, ...usuarioSeguro } = usuario
  return NextResponse.json({ usuario: { ...usuarioSeguro, veiculo_placa: placa } })
}
