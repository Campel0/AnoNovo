import { useState } from 'react';
import { supabase } from '../../lib/supabase.js';

export default function Login() {
  const [email, setEmail] = useState('');
  const [aviso, setAviso] = useState('');

  async function entrar(e) {
    e.preventDefault();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: window.location.origin },
    });
    setAviso(error ? error.message : 'Enviamos um link para o seu e-mail.');
  }

  return (
    <form onSubmit={entrar} className="mx-auto mt-20 flex max-w-sm flex-col gap-3 p-4">
      <h1 className="text-2xl font-bold">Ingressos de Ano Novo</h1>
      <input
        type="email"
        required
        placeholder="Seu e-mail"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="rounded border p-3"
      />
      <button className="rounded bg-black p-3 text-white">Entrar</button>
      <p>{aviso}</p>
    </form>
  );
}