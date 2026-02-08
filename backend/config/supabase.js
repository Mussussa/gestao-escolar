const { createClient } = require('@supabase/supabase-js');

// 1. O .trim() e .replace removem espaços ou quebras de linha acidentais do Render
const supabaseUrl = process.env.SUPABASE_URL ? process.env.SUPABASE_URL.trim() : '';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ? process.env.SUPABASE_SERVICE_ROLE_KEY.trim() : '';

// 2. Validação de segurança para você saber se as variáveis carregaram
if (!supabaseUrl || !supabaseServiceKey) {
  console.error("❌ ERRO CRÍTICO: Variáveis do Supabase não encontradas no ambiente (Render)!");
}

// 3. Criação do cliente com configurações extras para Backend
const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    persistSession: false, // Essencial para Node.js (não guarda cookies no servidor)
    autoRefreshToken: false
  }
});

module.exports = supabase;