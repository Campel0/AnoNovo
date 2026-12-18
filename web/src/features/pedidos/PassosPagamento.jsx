// Estudo: Explica a sequência de pagamento e conferência manual do Pix.
import { useId } from 'react';

function formatarData(data) {
  if (!data) return null;

  return new Date(data).toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
}

export default function PassosPagamento({ expiraEm, naTelaDePedidos = false }) {
  const tituloId = useId();
  const prazo = formatarData(expiraEm);

  return (
    <section className="payment-next-steps" aria-labelledby={tituloId}>
      <h3 id={tituloId}>Próximos passos</h3>
      <ol>
        <li>
          <strong>Faça o Pix</strong> no valor total do pedido para os dados
          mostrados acima.
        </li>
        <li>
          {naTelaDePedidos ? (
            <>Depois de transferir, volte a esta tela e toque em <strong>Já fiz o Pix</strong>.</>
          ) : (
            <>Depois de transferir, abra <strong>Meus pedidos</strong> e toque em <strong>Já fiz o Pix</strong>.</>
          )}
        </li>
        <li>
          Aguarde a conferência manual. O ingresso só será aprovado e emitido
          depois que o pagamento for confirmado.
        </li>
      </ol>
      {prazo && (
        <p className="payment-deadline">
          Faça o pagamento e informe até <strong>{prazo}</strong>. Depois desse
          prazo, o pedido expira.
        </p>
      )}
    </section>
  );
}
