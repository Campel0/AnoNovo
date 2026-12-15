import {
  listarPedidosEmAnalise,
} from '../repositories/admin-pedidos.repository.js';

export async function obterFilaPedidos() {
  return listarPedidosEmAnalise();
}