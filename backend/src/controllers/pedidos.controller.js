// Estudo: Cria pedido usando a identidade do comprador obtida pelo JWT.
import { criarPedido as criarPedidoService } from '../services/pedidos.service.js';

export async function criarPedido(req, res) {
  const resultado = await criarPedidoService({
    compradorId: req.usuario.id,
    dados: req.body,
  });

  return res.status(201).json(resultado);
}