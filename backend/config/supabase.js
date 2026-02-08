const { createClient } = require('@supabase/supabase-js');

// O .trim() remove espaços nas pontas
// O .replace(/\s/g, '') remove QUALQUER espaço que exista no meio
const supabaseUrl = (process.env.SUPABASE_URL || '').trim().replace(/\s/g, '');
const supabaseServiceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim().replace(/\s/g, '');

if (!supabaseUrl.startsWith('https://')) {
  console.error("❌ ERRO: SUPABASE_URL ainda está mal formatada!");
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false
  },
  // Configuração extra para evitar erros de DNS no Node 22
  global: {
    headers: { 'x-my-custom-header': 'hinstec-app' },
  }
});

module.exports = supabase;