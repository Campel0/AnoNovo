import { useState } from 'react';
import { api } from '../../lib/api.js';
import DadosPix from './DadosPix.jsx';

const TIPOS = [
  { valor: 'entrada', nome: 'Entrada' },
  { valor: 'combo', nome: 'Entrada obrigatória + open bar' },
];

const formatarPreco = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

function novoIngresso() {
  return {
    id: crypto.randomUUID(),
    nome: '',
    dataNascimento: '',
    tipo: 'entrada',
  };
}

export default function CriarPedido({ precos = [] }) {
  const [ingressos, setIngressos] = useState([novoIngresso()]);
  const [aceitePolitica, setAceitePolitica] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');
  const [pedidoCriado, setPedidoCriado] = useState(null);

  const valores = Object.fromEntries(
    precos.map(({ item, valor }) => [item, Number(valor)]),
  );

  const precosConfigurados = ['entrada', 'open_bar', 'combo'].every(
    (item) => Number.isFinite(valores[item]) && valores[item] > 0,
  );

  const total = ingressos.reduce(
    (soma, ingresso) => soma + (valores[ingresso.tipo] || 0),
    0,
  );

  function atualizarIngresso(id, campo, valor) {
    setIngressos((atuais) =>
      atuais.map((ingresso) =>
        ingresso.id === id
          ? { ...ingresso, [campo]: valor }
          : ingresso,
      ),
    );
  }

  function adicionarIngresso() {
    if (ingressos.length < 5) {
      setIngressos((atuais) => [...atuais, novoIngresso()]);
    }
  }

  function removerIngresso(id) {
    if (ingressos.length > 1) {
      setIngressos((atuais) =>
        atuais.filter((ingresso) => ingresso.id !== id),
      );
    }
  }

  async function enviarPedido(evento) {
    evento.preventDefault();
    setErro('');
    setCarregando(true);

    try {
      const resultado = await api('/pedidos', {
        method: 'POST',
        body: JSON.stringify({
          ingressos: ingressos.map(({ nome, dataNascimento, tipo }) => ({
            nome,
            dataNascimento,
            tipo,
          })),
          aceitePolitica,
        }),
      });

      setPedidoCriado(resultado);
    } catch (falha) {
      const mensagens = falha.detalhes
        ?.map((detalhe) => detalhe.mensagem)
        .filter(Boolean);

      setErro(mensagens?.length ? mensagens.join(' ') : falha.message);
    } finally {
      setCarregando(false);
    }
  }

  if (pedidoCriado) {
    const { pedido, pagamento } = pedidoCriado;

    return (
      <section className="space-y-3 rounded border p-4">
        <h2 className="text-xl font-semibold">Pedido criado</h2>
        <p>
          Valor: <strong>{formatarPreco.format(Number(pedido.valor_total))}</strong>
        </p>
        <p>
          Situação: <strong>{pedido.status}</strong>
        </p>
        <p>Faça o Pix para:</p>
        <DadosPix
          recebedor={pagamento.recebedor}
          banco={pagamento.banco}
          chave={pagamento.chavePix}
        />
        <p className="text-sm">
          O pedido aguarda o pagamento e expira em 24 horas. A aprovação será
          feita após a conferência do pagamento.
        </p>
      </section>
    );
  }

  return (
    <section className="dashboard-panel mt-6 space-y-4">
      <h2 className="text-xl font-semibold">Comprar ingressos</h2>

      <form onSubmit={enviarPedido} className="space-y-4">
        {ingressos.map((ingresso, indice) => (
          <fieldset
            key={ingresso.id}
            className="space-y-3 rounded border p-4"
          >
            <legend className="px-1 font-medium">
              Ingresso {indice + 1}
            </legend>

            <label className="flex flex-col gap-1">
              Nome do participante
              <input
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={ingresso.nome}
                onChange={(evento) =>
                  atualizarIngresso(ingresso.id, 'nome', evento.target.value)
                }
                className="rounded border p-3"
              />
            </label>

            <label className="flex flex-col gap-1">
              Data de nascimento
              <input
                type="date"
                required
                value={ingresso.dataNascimento}
                onChange={(evento) =>
                  atualizarIngresso(
                    ingresso.id,
                    'dataNascimento',
                    evento.target.value,
                  )
                }
                className="rounded border p-3"
              />
            </label>

            <label className="flex flex-col gap-1">
              Tipo de ingresso
              <select
                value={ingresso.tipo}
                onChange={(evento) =>
                  atualizarIngresso(ingresso.id, 'tipo', evento.target.value)
                }
                className="rounded border p-3"
              >
                {TIPOS.map((tipo) => (
                  <option key={tipo.valor} value={tipo.valor}>
                    {tipo.nome}
                    {valores[tipo.valor]
                      ? ` — ${formatarPreco.format(valores[tipo.valor])}`
                      : ''}
                  </option>
                ))}
              </select>
            </label>
            <p className="text-sm">
              Todos os ingressos incluem entrada. Se preferir, depois que o
              pagamento da entrada for aprovado, você poderá adicionar o open
              bar em “Meus pedidos”, por{' '}
              {valores.open_bar
                ? formatarPreco.format(valores.open_bar)
                : 'valor exibido em Meus pedidos'}
              . O adicional depende de disponibilidade, prazo de venda e idade
              mínima de 18 anos na data da festa.
            </p>

            {ingressos.length > 1 && (
              <button
                type="button"
                onClick={() => removerIngresso(ingresso.id)}
                className="text-sm underline"
              >
                Remover ingresso
              </button>
            )}
          </fieldset>
        ))}

        {ingressos.length < 5 && (
          <button
            type="button"
            onClick={adicionarIngresso}
            className="rounded border px-4 py-2"
          >
            Adicionar ingresso
          </button>
        )}

        <label className="flex items-start gap-2">
          <input
            type="checkbox"
            required
            checked={aceitePolitica}
            onChange={(evento) => setAceitePolitica(evento.target.checked)}
            className="mt-1"
          />
          <span>
            Aceito a política de compra. Entendo que desistências não geram
            reembolso, exceto quando exigido por lei, como no arrependimento de
            compra online ou no cancelamento da festa.
          </span>
        </label>

        <p>
          Total: <strong>{formatarPreco.format(total)}</strong>
        </p>

        {!precosConfigurados && (
          <p role="alert" className="text-red-700">
            Os preços não estão disponíveis. Tente novamente mais tarde.
          </p>
        )}

        {erro && (
          <p role="alert" className="text-red-700">
            {erro}
          </p>
        )}

        <button
          type="submit"
          disabled={carregando || !precosConfigurados}
          className="rounded bg-black p-3 text-white disabled:opacity-60"
        >
          {carregando ? 'Criando pedido...' : 'Criar pedido'}
        </button>
      </form>
    </section>
  );
}
