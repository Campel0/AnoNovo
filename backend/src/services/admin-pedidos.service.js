// Estudo: Coordena as leituras da fila de análise e dos ingressos aprovados.
import {
  listarIngressosAprovados,
  listarPedidosEmAnalise,
} from '../repositories/admin-pedidos.repository.js';

export async function obterFilaPedidos() {
  return listarPedidosEmAnalise();
}

export async function obterIngressosAprovados() {
  return listarIngressosAprovados();
}
