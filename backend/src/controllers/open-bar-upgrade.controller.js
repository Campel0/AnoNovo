// Estudo: Abre uma solicitação de upgrade do ingresso do comprador.
import {
  criarUpgradeOpenBar as criarUpgradeService,
} from '../services/open-bar-upgrade.service.js';

export async function criarUpgrade(req, res) {
  const resultado = await criarUpgradeService({
    compradorId: req.usuario.id,
    ingressoId: req.params.id,
    dados: req.body,
  });

  return res.status(201).json(resultado);
}