import {
  listarPedidosSemEmailEnviado,
} from '../repositories/admin-email.repository.js';

export async function obterPedidosSemEmail() {
  return listarPedidosSemEmailEnviado();
}