import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

export async function POST(req: NextRequest) {
  const { cpf, senha, segredo } = await req.json()

  if (segredo !== process.env.ADMIN_SECRET) {
    return NextResponse.json({ erro: 'Não autorizado.' }, { status: 403 })
  }

  const hash = await bcrypt.hash(senha, 12)
  const cpfLimpo = cpf.replace(/\D/g, '')

  const { error } = await supabase
    .from('usuarios')
    .update({ senha_hash: hash })
    .eq('cpf', cpfLimpo)

  if (error) {
    return NextResponse.json({ erro: 'Erro ao atualizar senha.' }, { status: 500 })
  }

  return NextResponse.json({ ok: true })
}
