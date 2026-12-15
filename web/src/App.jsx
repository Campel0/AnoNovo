import { useEffect, useState } from 'react';
import { supabase } from './lib/supabase.js';
import { api } from './lib/api.js';
import Login from './features/auth/Login.jsx';

export default function App() {
  const [sessao, setSessao] = useState(null);
  const [usuario, setUsuario] = useState(null);
  const [erro, setErro] = useState('');

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_evento, s) => setSessao(s));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    setErro('');
    if (!sessao) {
      setUsuario(null);
      return;
    }
    api('/me').then(setUsuario).catch((e) => setErro(e.message));
  }, [sessao]);

  if (!sessao) return <Login />;

  return (
    <main className="p-4">
      <p>{usuario ? `Você entrou como ${usuario.email}` : erro || 'Carregando...'}</p>
      <button onClick={() => supabase.auth.signOut()} className="mt-3 underline">
        Sair
      </button>
    </main>
  );
}