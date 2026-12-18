// Estudo: Lê dados mínimos para e-mail e registra o resultado do envio.
import { db } from '../config/db.js';

export async function buscarDadosEmailIngresso(pedidoId) {
  const resultado = await db.query(
    `select
       p.id,
       p.status,
       p.valor_total,
       p.email_enviado_em,
       u.nome as comprador_nome,
       u.email as comprador_email,
       coalesce(
         json_agg(
           json_build_object(
             'nome', i.nome,
             'codigo', i.codigo,
             'openBar', i.open_bar
           )
           order by i.id
         ) filter (where i.id is not null),
         '[]'::json
       ) as ingressos
     from public.pedidos as p
     join public.usuarios as u on u.id = p.comprador_id
     left join public.ingressos as i
       on i.pedido_id = p.id
       or i.id = p.upgrade_ingresso_id
     where p.id = $1
       and p.status = 'APROVADO'
     group by p.id, u.id`,
    [pedidoId],
  );

  return resultado.rows[0] ?? null;
}

export async function marcarEmailEnviado(pedidoId) {
  const resultado = await db.query(
    `update public.pedidos
     set email_enviado_em = now()
     where id = $1
       and status = 'APROVADO'
     returning email_enviado_em`,
    [pedidoId],
  );

  return resultado.rows[0] ?? null;
}