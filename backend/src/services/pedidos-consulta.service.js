// Estudo: Coordena a consulta dos pedidos associados ao comprador.
import {
  listarPedidosDoComprador,
} from '../repositories/pedidos-consulta.repository.js';

export async function listarPedidos(compradorId) {
  return listarPedidosDoComprador(compradorId);
}