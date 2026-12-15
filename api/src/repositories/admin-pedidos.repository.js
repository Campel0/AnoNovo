import { db } from '../config/db.js';

export async function listarPedidosEmAnalise() {
  const resultado = await db.query(
    `select
       p.id,
       p.status,
       p.valor_total,
       p.criado_em,
       p.pagamento_informado_em,
       u.id as comprador_id,
       u.nome as comprador_nome,
       u.email as comprador_email,
       coalesce(
         json_agg(
           json_build_object(
             'id', i.id,
             'nome', i.nome,
             'dataNascimento', i.data_nascimento,
             'openBar', i.open_bar,
             'precoCobrado', i.preco_cobrado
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
     where p.status = 'EM_ANALISE'
     group by p.id, u.id
     order by p.pagamento_informado_em asc`,
  );

  return resultado.rows;
}