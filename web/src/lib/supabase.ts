import { createClient } from '@supabase/supabase-js'

// A chave "publishable" foi feita para ficar no navegador. Quem protege os
// dados de cada pessoa sao as regras de acesso (RLS) do proprio Supabase.
const supabaseUrl = 'https://jfjgkzzezzhlqrfbffyg.supabase.co'
const supabaseAnonKey = 'sb_publishable_y9ehzjnQbfWvghEUA-M47A_IJUHIqYK'

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    // O retorno do Google e dos e-mails (confirmar conta, trocar senha) chega
    // na barra de enderecos; o cliente le e abre a sessao sozinho.
    detectSessionInUrl: true,
  },
})
