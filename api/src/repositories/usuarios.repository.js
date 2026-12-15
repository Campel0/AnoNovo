import { db } from '../config/db.js';

export async function buscarCredenciaisPorEmail(email) {
  const resultado = await db.query(
    `select
       id,
       nome,
       sexo,
       cpf,
       data_nascimento,
       email,
       senha_hash,
       papel,
       criado_em
     from public.usuarios
     where email = $1
     limit 1`,
    [email],
  );

  return resultado.rows[0] ?? null;
}

export async function buscarPorId(id) {
  const resultado = await db.query(
    `select
       id,
       nome,
       sexo,
       data_nascimento,
       email,
       papel,
       criado_em
     from public.usuarios
     where id = $1
     limit 1`,
    [id],
  );

  return resultado.rows[0] ?? null;
}

export async function criarUsuario({
  nome,
  sexo,
  cpf,
  dataNascimento,
  email,
  senhaHash,
}) {
  const resultado = await db.query(
    `insert into public.usuarios (
       nome,
       sexo,
       cpf,
       data_nascimento,
       email,
       senha_hash
     )
     values ($1, $2, $3, $4, $5, $6)
     returning
       id,
       nome,
       sexo,
       data_nascimento,
       email,
       papel,
       criado_em`,
    [nome, sexo, cpf, dataNascimento, email, senhaHash],
  );

  return resultado.rows[0];
}