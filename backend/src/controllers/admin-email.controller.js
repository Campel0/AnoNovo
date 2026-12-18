// Estudo: Fornece a fila de pedidos aprovados sem confirmação de envio do e-mail.
import {
  obterPedidosSemEmail,
} from '../services/admin-email.service.js';

export async function listarPedidosSemEmail(_req, res) {
  const pedidos = await obterPedidosSemEmail();
  return res.status(200).json(pedidos);
}