import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY,
);

export async function exigirLogin(req, res, next) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ erro: 'Faça login' });

  const { data, error } = await supabase.auth.getUser(token);
  if (error) return res.status(401).json({ erro: 'Sessão inválida' });

  req.usuario = data.user;
  next();
}