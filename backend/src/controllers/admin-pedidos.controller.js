// Estudo: Fornece ao painel a fila e os ingressos aprovados.
import {
  obterIngressosAprovados,
  obterFilaPedidos,
} from '../services/admin-pedidos.service.js';

export async function listarPedidosEmAnalise(_req, res) {
  const pedidos = await obterFilaPedidos();
  return res.status(200).json(pedidos);
}

export async function listarIngressosAprovados(_req, res) {
  const ingressos = await obterIngressosAprovados();
  return res.status(200).json(ingressos);
}
