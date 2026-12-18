// Estudo: Registra o aviso de Pix sem aprovar o pagamento.
import {
  informarPagamento as informarPagamentoService,
} from '../services/pedidos-pagamento.service.js';

export async function informarPagamento(req, res) {
  const pedido = await informarPagamentoService({
    pedidoId: req.params.id,
    compradorId: req.usuario.id,
  });

  return res.status(200).json({
    mensagem: 'Pagamento informado; o pedido aguarda conferência.',
    pedido,
  });
}