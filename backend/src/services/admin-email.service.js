// Estudo: Coordena a consulta de mensagens ainda não enviadas.
import {
  listarPedidosSemEmailEnviado,
} from '../repositories/admin-email.repository.js';

export async function obterPedidosSemEmail() {
  return listarPedidosSemEmailEnviado();
}