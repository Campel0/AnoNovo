import { supabase } from './supabase.js';

export async function api(caminho, opcoes = {}) {
  const { data } = await supabase.auth.getSession();

  const resposta = await fetch(import.meta.env.VITE_API_URL + caminho, {
    ...opcoes,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${data.session?.access_token}`,
    },
  });

  if (!resposta.ok) throw new Error((await resposta.json()).erro);
  return resposta.json();
}