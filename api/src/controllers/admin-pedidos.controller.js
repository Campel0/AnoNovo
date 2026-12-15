import {
  obterFilaPedidos,
} from '../services/admin-pedidos.service.js';

export async function listarPedidosEmAnalise(_req, res) {
  const pedidos = await obterFilaPedidos();
  return res.status(200).json(pedidos);
}