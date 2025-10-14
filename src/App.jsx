import { useEffect, useMemo, useState } from "react";
import { supabase } from "./lib/supabase";
import Card from "./components/Card";
import Input from "./components/Input";
import { Button } from "./components/Button";
import Banner from "./components/Banner";
import AuthView from "./AuthView";

export default function App() {
  const [session, setSession] = useState(null);
  const [usuarios, setUsuarios] = useState([]);
  const [me, setMe] = useState(null);
  const [nombre, setNombre] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => sub?.subscription?.unsubscribe();
  }, []);

  const userEmail = useMemo(() => session?.user?.email ?? null, [session]);
  const userId = useMemo(() => session?.user?.id ?? null, [session]);

  useEffect(() => {
    if (!session) return;
    let ignore = false;

    async function load() {
      setLoading(true);
      setMessage(null);
      try {
        const { data: allRows, error: listErr } = await supabase
          .from("usuarios")
          .select("id,email,nombre,fecha_creacion")
          .order("fecha_creacion", { ascending: false })
          .limit(200);
        if (listErr) throw listErr;
        if (!ignore) setUsuarios(allRows || []);

        let myRow = null;
        try {
          const { data, error } = await supabase
            .from("usuarios")
            .select("id,email,nombre,fecha_creacion")
            .eq("user_id", userId)
            .maybeSingle();
          if (error && !String(error.message).toLowerCase().includes("column") && error.code !== "PGRST116") {
            throw error;
          }
          myRow = data || null;
        } catch (_) {}
        if (!myRow && userEmail) {
          const { data, error } = await supabase
            .from("usuarios")
            .select("id,email,nombre,fecha_creacion")
            .eq("email", userEmail)
            .maybeSingle();
          if (error) throw error;
          myRow = data || null;
        }
        if (!ignore) {
          setMe(myRow);
          setNombre(myRow?.nombre || "");
        }
      } catch (err) {
        setMessage({ tone: "err", text: err.message });
      } finally {
        setLoading(false);
      }
    }
    load();

    return () => {
      ignore = true;
    };
  }, [session, userEmail, userId]);

  useEffect(() => {
    if (!session) return;
    const channel = supabase
      .channel("public:usuarios")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "usuarios" },
        (payload) => {
          supabase
            .from("usuarios")
            .select("id,email,nombre,fecha_creacion")
            .order("fecha_creacion", { ascending: false })
            .limit(200)
            .then(({ data }) => setUsuarios(data || []));

          const row = payload.new || payload.old;
          if (!row) return;
          if ((row.user_id && row.user_id === userId) || (row.email && row.email === userEmail)) {
            setMe(payload.new || null);
            if (payload.new?.nombre) setNombre(payload.new.nombre);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [session, userEmail, userId]);

  const upsertMe = async (e) => {
    e?.preventDefault();
    if (!session) return;
    setLoading(true);
    setMessage(null);
    try {
      const base = { nombre, email: userEmail };
      if (userId) base.user_id = userId;
      const { error } = await supabase.from("usuarios").upsert(base, { onConflict: "email" });
      if (error) throw error;
      setMessage({ tone: "ok", text: "Saved your profile." });
    } catch (err) {
      setMessage({ tone: "err", text: err.message });
    } finally {
      setLoading(false);
    }
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUsuarios([]);
    setMe(null);
    setNombre("");
  };

  if (!session) {
    return (
      <div className="min-h-screen bg-gray-50 grid place-items-center p-6">
        <div className="w-full max-w-md">
          <AuthView />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-3xl mx-auto p-6 space-y-6">
        <header className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Supabase × Usuarios</h1>
          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-600">{userEmail}</span>
            <Button onClick={signOut} className="bg-gray-800 hover:bg-black">Sign out</Button>
          </div>
        </header>

        <div className="grid md:grid-cols-2 gap-6">
          <Card>
            <h2 className="text-lg font-semibold mb-3">Your profile row</h2>
            <p className="text-sm text-gray-600 mb-4">
              This form upserts into <code>public.usuarios</code>. With the RLS policies from the SQL, you can only update your own row.
            </p>
            <form onSubmit={upsertMe} className="space-y-3">
              <Input label="Email" value={userEmail || ""} disabled />
              <Input
                label="Nombre"
                placeholder="Ada Lovelace"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                required
              />
              <div className="flex items-center gap-2">
                <Button disabled={loading || !nombre}>Save</Button>
                {loading && <span className="text-sm text-gray-600">Working…</span>}
              </div>
              {message && <Banner tone={message.tone}>{message.text}</Banner>}
              {me && (
                <div className="text-xs text-gray-500 mt-2">
                  <div><strong>Row ID:</strong> {me.id}</div>
                  <div><strong>Created:</strong> {new Date(me.fecha_creacion).toLocaleString()}</div>
                </div>
              )}
            </form>
          </Card>

          <Card>
            <h2 className="text-lg font-semibold mb-3">All usuarios (read-only)</h2>
            <div className="max-h-96 overflow-auto rounded-xl border border-gray-200">
              <table className="min-w-full text-sm">
                <thead className="bg-gray-100 sticky top-0">
                  <tr>
                    <th className="text-left px-3 py-2">Nombre</th>
                    <th className="text-left px-3 py-2">Email</th>
                    <th className="text-left px-3 py-2">Creado</th>
                  </tr>
                </thead>
                <tbody>
                  {usuarios.map((u) => (
                    <tr key={u.id} className="odd:bg-white even:bg-gray-50">
                      <td className="px-3 py-2 font-medium">{u.nombre}</td>
                      <td className="px-3 py-2">{u.email}</td>
                      <td className="px-3 py-2">{new Date(u.fecha_creacion).toLocaleString()}</td>
                    </tr>
                  ))}
                  {usuarios.length === 0 && (
                    <tr>
                      <td className="px-3 py-6 text-center text-gray-500" colSpan={3}>
                        No rows yet. Create yours on the left!
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        <footer className="text-xs text-gray-500 text-center pt-6">
          Built with supabase-js v2, React hooks, and Tailwind classes. Add your site URL in Supabase Auth → URL Configuration for magic links.
        </footer>
      </div>
    </div>
  );
}