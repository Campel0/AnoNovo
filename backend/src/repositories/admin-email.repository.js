// Estudo: Localiza pedidos aprovados cujo e-mail ainda não foi registrado como enviado.
import { db } from '../config/db.js';

export async function listarPedidosSemEmailEnviado() {
  const resultado = await db.query(
    `select
       p.id,
       p.status,
       p.valor_total,
       p.decidido_em,
       u.nome as comprador_nome,
       u.email as comprador_email,
       coalesce(
         json_agg(
           json_build_object(
             'id', i.id,
             'nome', i.nome,
             'codigo', i.codigo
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
     where p.status = 'APROVADO'
       and p.email_enviado_em is null
     group by p.id, u.id
     order by p.decidido_em asc`,
  );

  return resultado.rows;
}
