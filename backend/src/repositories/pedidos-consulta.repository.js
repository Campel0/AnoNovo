// Estudo: Busca pedidos do comprador sem misturar dados de outras contas.
import { db } from '../config/db.js';

export async function listarPedidosDoComprador(compradorId) {
  const resultado = await db.query(
    `select
       p.id,
       p.upgrade_ingresso_id,
       p.valor_total,
       case
         when p.status = 'AGUARDANDO_PAGAMENTO'
          and p.expira_em <= now()
         then 'EXPIRADO'
         else p.status::text
       end as status,
       p.criado_em,
       p.expira_em,
       p.pagamento_informado_em,
       p.motivo_decisao,
       case
         when p.status = 'AGUARDANDO_PAGAMENTO'
          and p.expira_em > now()
         then c.recebedor_pix
         else null
       end as recebedor_pix,
       case
         when p.status = 'AGUARDANDO_PAGAMENTO'
          and p.expira_em > now()
         then c.chave_pix
         else null
       end as chave_pix,
       case
         when p.status = 'AGUARDANDO_PAGAMENTO'
          and p.expira_em > now()
         then c.banco_pix
         else null
       end as banco_pix,
       coalesce(
         json_agg(
           json_build_object(
             'id', i.id,
             'nome', i.nome,
             'dataNascimento', i.data_nascimento,
             'openBar', i.open_bar,
             'precoCobrado', i.preco_cobrado,
             'codigo', i.codigo,
             'usadoEm', i.usado_em
           )
           order by i.id
         ) filter (where i.id is not null),
         '[]'::json
       ) as ingressos
     from public.pedidos as p
     join public.configuracao as c on c.id is true
     left join public.ingressos as i
       on i.pedido_id = p.id
       or i.id = p.upgrade_ingresso_id
     where p.comprador_id = $1
     group by p.id, c.recebedor_pix, c.chave_pix, c.banco_pix
     order by p.criado_em desc`,
    [compradorId],
  );

  return resultado.rows;
}
