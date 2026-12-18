// Estudo: Consulta fila administrativa e relação de ingressos aprovados.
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

export async function listarIngressosAprovados() {
  const resultado = await db.query(
    `with ingressos_aprovados as (
       select
         i.id,
         i.nome as ingresso_nome,
         i.codigo,
         i.open_bar,
         i.preco_cobrado as valor_base,
         coalesce(upgrade.valor, 0)::numeric(8, 2) as valor_upgrade,
         i.preco_cobrado + coalesce(upgrade.valor, 0) as valor_comprovante,
         i.usado_em,
         p.id as pedido_id,
         p.decidido_em,
         u.nome as comprador_nome,
         u.email as comprador_email
       from public.ingressos as i
       join public.pedidos as p on p.id = i.pedido_id
       join public.usuarios as u on u.id = p.comprador_id
       left join lateral (
         select sum(up.valor_total) as valor
         from public.pedidos as up
         where up.upgrade_ingresso_id = i.id
           and up.status = 'APROVADO'
       ) as upgrade on true
       where p.status = 'APROVADO'
     ),
     arrecadacao as (
       select coalesce(sum(valor_total), 0)::numeric(12, 2) as total
       from public.pedidos
       where status = 'APROVADO'
     )
     select
       coalesce(
         json_agg(
           json_build_object(
             'id', i.id,
             'ingresso_nome', i.ingresso_nome,
             'tipo', case
               when not i.open_bar then 'Entrada'
               when coalesce(i.valor_upgrade, 0) > 0
                 then 'Entrada + open bar (upgrade)'
               else 'Combo (entrada + open bar)'
             end,
             'codigo', i.codigo,
             'open_bar', i.open_bar,
             'valor_base', i.valor_base,
             'valor_upgrade', i.valor_upgrade,
             'valor_comprovante', i.valor_comprovante,
             'usado_em', i.usado_em,
             'pedido_id', i.pedido_id,
             'decidido_em', i.decidido_em,
             'comprador_nome', i.comprador_nome,
             'comprador_email', i.comprador_email
           ) order by i.decidido_em desc, i.ingresso_nome asc
         ) filter (where i.id is not null),
         '[]'::json
       ) as ingressos,
       arrecadacao.total as total_arrecadado
     from arrecadacao
     left join ingressos_aprovados as i on true
     group by arrecadacao.total`,
  );

  return resultado.rows[0];
}
