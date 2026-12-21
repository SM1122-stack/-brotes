// Brotes · función "invitar" (Supabase Edge Function).
// Envía la invitación con la clave secreta, que nunca sale del servidor.
import { createClient } from "npm:@supabase/supabase-js@2";

const ORIGIN = "https://sm1122-stack.github.io";
const SITE = "https://sm1122-stack.github.io/-brotes/";
const MAX = 3;
const cors = {
  "Access-Control-Allow-Origin": ORIGIN,
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const out = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

function secretKey(): string {
  try {
    const k = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}").default;
    if (k) return k;
  } catch (_) { /* sigue con la clave antigua */ }
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return out(405, { error: "metodo" });

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, secretKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // 1. Quién llama
  const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  const { data: who, error: e1 } = await admin.auth.getUser(jwt);
  if (e1 || !who?.user) return out(401, { error: "sesion" });
  const uid = who.user.id;

  // 2. Permiso y cupo
  const { data: p } = await admin.from("profiles").select("can_invite,is_admin").eq("id", uid).maybeSingle();
  if (!p || !(p.can_invite || p.is_admin)) return out(403, { error: "permiso" });

  let email = "";
  try { email = String((await req.json()).email || "").trim().toLowerCase(); } catch (_) { /* vacío */ }
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return out(400, { error: "correo" });

  if (!p.is_admin) {
    const { count } = await admin.from("invites").select("id", { count: "exact", head: true }).eq("inviter", uid);
    if ((count ?? 0) >= MAX) return out(409, { error: "cupo" });
  }

  // 3. Reservar la plaza (la base de datos vuelve a comprobar el cupo y evita duplicados)
  const ins = await admin.from("invites").insert({ inviter: uid, email }).select("id").single();
  if (ins.error) {
    const m = ins.error.message || "";
    return out(409, { error: ins.error.code === "23505" ? "repetido" : /cupo/.test(m) ? "cupo" : /permiso/.test(m) ? "permiso" : "db" });
  }

  // 4. Enviar la invitación
  const { error: e2 } = await admin.auth.admin.inviteUserByEmail(email, { redirectTo: SITE });
  if (e2) {
    await admin.from("invites").delete().eq("id", ins.data.id);
    return out(409, { error: /already|registered|exists/i.test(e2.message) ? "existe" : "envio" });
  }
  return out(200, { ok: true });
});
