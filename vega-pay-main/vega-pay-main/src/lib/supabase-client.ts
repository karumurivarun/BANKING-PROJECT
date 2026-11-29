import { createClient } from "@supabase/supabase-js";

import type { VegaUser } from "@/types/vega-pay";

const SUPABASE_URL = "https://rggtkexsjszwbisuzfpz.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJnZ3RrZXhzanN6d2Jpc3V6ZnB6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODkyMDQ5MzcsImV4cCI6MjEwNDc4MDkzN30.R2_PBP7T2w0CWOnMoRtPeXTamWjyR1OYujjCw1mNDQM";

export const supabaseClient = createClient<any>(SUPABASE_URL, SUPABASE_ANON_KEY);

export function mapUser(row: any): VegaUser {
  return {
    id: row.id, name: row.name, username: row.username, password: row.password,
    balance: Number(row.balance), vegaNotes: row.vega_notes || {},
    vegaId: row.vega_id, vegaIdActive: row.vega_id_active, vegaPin: row.vega_pin,
    securityQuestions: row.security_questions
  };
}
