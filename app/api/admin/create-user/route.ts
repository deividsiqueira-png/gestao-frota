import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

export async function POST(req: NextRequest) {
  const { nome, cpf, senha, perfis, cnhValidade, segredo } = await req.json()

  if (segredo !== process.env.ADMIN_SECRET) {
    return NextResponse.json({ erro: 'Não autorizado.' }, { status: 403 })
  }

  const cpfLimpo = cpf.replace(/\D/g, '')
  const hash = await bcrypt.hash(senha, 12)

  const { data: usuario, error } = await supabase
    .from('usuarios')
    .insert({ nome, cpf: cpfLimpo, senha_hash: hash, perfis, ativo: true })
    .select('id')
    .single()

  if (error) {
    return NextResponse.json({ erro: 'Erro ao cadastrar usuário. CPF já existe?' }, { status: 500 })
  }

  if (cnhValidade && perfis.includes('motorista')) {
    await supabase.from('documentos').insert({
      usuario_id: usuario.id, tipo: 'CNH', validade: cnhValidade,
    })
  }

  return NextResponse.json({ ok: true, id: usuario.id })
}
