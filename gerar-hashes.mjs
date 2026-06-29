import bcrypt from 'bcryptjs'

const usuarios = [
  { cpf: '12345678900', senha: 'teste123' },
  { cpf: '98765432100', senha: 'teste123' },
  { cpf: '11122233300', senha: 'teste123' },
]

for (const u of usuarios) {
  const hash = await bcrypt.hash(u.senha, 12)
  console.log(`update usuarios set senha_hash = '${hash}' where cpf = '${u.cpf}';`)
}
