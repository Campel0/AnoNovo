// Estudo: Solicita reenvio de e-mail para um pedido aprovado.
import {
  reenviarEmailIngresso,
} from '../services/admin-reenvio-email.service.js';

export async function reenviarEmail(req, res) {
  const resultado = await reenviarEmailIngresso(req.params.id);

  return res.status(200).json({
    mensagem: 'Os ingressos foram enviados novamente por e-mail.',
    emailEnviado: resultado.emailEnviado,
    enviadoEm: resultado.enviadoEm,
  });
}