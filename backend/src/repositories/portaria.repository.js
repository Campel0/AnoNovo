// Estudo: Consulta código aprovado e efetua check-in atômico de uso único.
import { db } from '../config/db.js';

export async function buscarIngressoPorCodigo(codigo) {
  const resultado = await db.query(
    `select
       i.id,
       i.nome,
       i.open_bar,
       i.usado_em
     from public.ingressos as i
     join public.pedidos as p on p.id = i.pedido_id
     where i.codigo = $1
       and p.status = 'APROVADO'
     limit 1`,
    [codigo],
  );

  return resultado.rows[0] ?? null;
}

export async function baixarIngressoPorCodigo(codigo, usuarioPortariaId) {
  const resultadoBaixa = await db.query(
    `update public.ingressos as i
     set usado_em = now(),
         baixado_por = $2
     from public.pedidos as p
     where i.pedido_id = p.id
       and i.codigo = $1
       and i.usado_em is null
       and p.status = 'APROVADO'
     returning i.id, i.nome, i.open_bar, i.usado_em`,
    [codigo, usuarioPortariaId],
  );

  if (resultadoBaixa.rows[0]) {
    return {
      baixado: true,
      ingresso: resultadoBaixa.rows[0],
    };
  }

  const ingresso = await buscarIngressoPorCodigo(codigo);

  if (!ingresso) return null;

  return {
    baixado: false,
    ingresso,
  };
}