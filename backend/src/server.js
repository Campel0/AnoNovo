// Estudo: Inicialização local: importa a aplicação Express e abre a porta configurada.
import app from './app.js';

const porta = Number(process.env.PORT) || 3000;

app.listen(porta, () => {
  console.log(`API disponível na porta ${porta}.`);
});
