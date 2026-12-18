// Estudo: Recebe a decisão do admin e associa a ação à sua identidade autenticada.
import {
  decidirPedido as decidirPedidoService,
} from '../services/admin-decisao.service.js';

export async function decidirPedido(req, res) {
  const pedido = await decidirPedidoService({
    pedidoId: req.params.id,
    adminId: req.usuario.id,
    dados: req.body,
  });

  return res.status(200).json({ pedido });
}