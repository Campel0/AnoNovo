// Estudo: Consulta ingresso e registra baixa sem expor dados pessoais desnecessários.
import {
  consultarIngresso,
  darBaixaIngresso,
} from '../services/portaria.service.js';

export async function consultar(req, res) {
  const ingresso = await consultarIngresso(req.params.codigo);
  return res.status(200).json({ ingresso });
}

export async function darBaixa(req, res) {
  const ingresso = await darBaixaIngresso(
    req.params.codigo,
    req.usuario.id,
  );

  return res.status(200).json({
    mensagem: 'Entrada registrada.',
    ingresso,
  });
}