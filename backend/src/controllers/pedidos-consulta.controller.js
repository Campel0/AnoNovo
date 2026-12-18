// Estudo: Lista os pedidos do comprador autenticado.
import {
  listarPedidos as listarPedidosService,
} from '../services/pedidos-consulta.service.js';

export async function listarMeusPedidos(req, res) {
  const pedidos = await listarPedidosService(req.usuario.id);
  return res.status(200).json(pedidos);
}