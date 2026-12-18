// Estudo: Apresenta dados do evento, preços e caminhos para comprar ou entrar.
const NOMES_PRECOS = {
  entrada: 'Entrada',
  open_bar: 'Open bar como adicional após comprar a entrada',
  combo: 'Entrada + open bar',
};

const formatarPreco = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

export default function TelaInicial({
  precos,
  carregandoPrecos,
  erroPrecos,
  autenticado = false,
  mostrarCabecalho = true,
  onComprar,
  onEntrar,
}) {
  return (
    <main className="public-shell">
      {mostrarCabecalho && (
        <header className="public-header">
          <a className="public-brand" href="#inicio" aria-label="Início">
            <span className="public-brand-mark" aria-hidden="true">✦</span>
            <span>Réveillon 2026</span>
          </a>
          <button type="button" className="button-quiet" onClick={onEntrar}>
            {autenticado ? 'Minha conta' : 'Entrar'}
          </button>
        </header>
      )}

      <section className="public-hero" aria-labelledby="inicio-titulo">
        <div className="public-hero-copy">
          <span className="auth-kicker">31 DE DEZEMBRO · A PARTIR DAS 20H</span>
          <h1 id="inicio-titulo">A sua virada começa aqui.</h1>
          <p>
            Celebre a chegada do novo ano com a gente. Escolha seu ingresso,
            acompanhe o pagamento e tenha tudo pronto para a festa.
          </p>
          <button type="button" className="button-primary" onClick={onComprar}>
            {autenticado ? 'Comprar ingresso' : 'Ver ingressos e comprar'}
          </button>
        </div>
        <div className="event-details" aria-label="Informações da festa">
          <article>
            <span>Data</span>
            <strong>31 de dezembro de 2026</strong>
          </article>
          <article>
            <span>Horário</span>
            <strong>20h</strong>
          </article>
          <article>
            <span>Local</span>
            <strong>SHA – Conjunto 4, Chácara 73 (Arniqueiras)</strong>
            <a
              className="event-map-link"
              href="https://www.google.com/maps/search/?api=1&query=SHA%20Conjunto%204%20Ch%C3%A1cara%2073%20Arniqueiras"
              target="_blank"
              rel="noreferrer"
            >
              Abrir endereço no mapa
            </a>
          </article>
          <article>
            <span>Suporte</span>
            <strong>Wellington Campelo</strong>
            <a
              className="event-map-link"
              href="https://wa.me/5561992308433"
              target="_blank"
              rel="noreferrer"
            >
              WhatsApp: (61) 99230-8433
            </a>
          </article>
        </div>
      </section>

      <section className="public-prices" aria-labelledby="precos-titulo">
        <div className="section-heading">
          <div>
            <span className="section-kicker">ESCOLHA SEU INGRESSO</span>
            <h2 id="precos-titulo">Preços</h2>
          </div>
          <p>Todos os ingressos incluem entrada. Open bar é um adicional.</p>
        </div>

        {erroPrecos && <p role="alert" className="notice-error">{erroPrecos}</p>}
        {carregandoPrecos ? (
          <p role="status">Carregando preços...</p>
        ) : precos.length > 0 ? (
          <ul className="price-grid">
            {precos.map(({ item, valor }) => (
              <li className="price-card" key={item}>
                <span>{NOMES_PRECOS[item] || item}</span>
                <strong>{formatarPreco.format(Number(valor))}</strong>
              </li>
            ))}
          </ul>
        ) : (
          !erroPrecos && <p>Os preços estarão disponíveis em breve.</p>
        )}
      </section>

      <footer className="public-footer">
        <span>Ingressos de Ano Novo · 2026</span>
        <span>Pagamento via Pix, com conferência manual.</span>
      </footer>
    </main>
  );
}
