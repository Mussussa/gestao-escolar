const { createClient } = require('@supabase/supabase-js');

// Estas variáveis o Node vai buscar ao Render que acabaste de configurar
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

module.exports = supabase;