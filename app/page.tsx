"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Screen = "loading" | "login" | "home" | "pick" | "play" | "board" | "clips";

type Cat = { name: string; count: number };
const ALL = "Toutes catégories";

const ICONS: Record<string, string> = {
  [ALL]: "🎲",
  "Mel Brooks": "🤡",
  "Spielberg & Lucas": "🦈",
  "Films US": "🇺🇸",
  "Films français": "🥖",
  Belmondo: "🕶️",
  "Louis de Funès": "😤",
};

type Current = {
  index: number;
  category: string;
  question: string;
  remainingMs: number;
  timeLimit: number;
};

type Result = {
  correct: boolean;
  timedOut: boolean;
  gained: number;
  expected: string;
  score: number;
  done: boolean;
};

type Row = { pseudo: string; score: number; correct: number };

async function post<T>(url: string, body?: object): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body ?? {}),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Erreur");
  return data as T;
}

export default function Home() {
  const [screen, setScreen] = useState<Screen>("loading");
  const [pseudo, setPseudo] = useState<string | null>(null);
  const [gameKey, setGameKey] = useState(0);
  const [category, setCategory] = useState(ALL);

  useEffect(() => {
    fetch("/api/me")
      .then((r) => r.json())
      .then((d) => {
        setPseudo(d.pseudo);
        setScreen(d.pseudo ? "home" : "login");
      })
      .catch(() => setScreen("login"));
  }, []);

  const logout = async () => {
    await post("/api/logout");
    setPseudo(null);
    setScreen("login");
  };

  return (
    <main className="wrap">
      <div className="topbar">
        <span className="brand">MOREL MOVIES</span>
        {pseudo && screen !== "play" && (
          <span>
            {pseudo} ·{" "}
            <button className="linkbtn" onClick={logout}>
              changer
            </button>
          </span>
        )}
      </div>

      {screen === "loading" && <p className="muted">Chargement…</p>}
      {screen === "login" && (
        <Login
          onDone={(p) => {
            setPseudo(p);
            setScreen("home");
          }}
        />
      )}
      {screen === "home" && <Menu go={setScreen} />}
      {screen === "pick" && (
        <Pick
          onPick={(c) => {
            setCategory(c);
            setGameKey((k) => k + 1);
            setScreen("play");
          }}
          onBack={() => setScreen("home")}
        />
      )}
      {screen === "play" && (
        <Game
          key={gameKey}
          pseudo={pseudo!}
          category={category}
          onQuit={() => setScreen("home")}
          onBoard={() => setScreen("board")}
          onReplay={() => setGameKey((k) => k + 1)}
          onChange={() => setScreen("pick")}
        />
      )}
      {screen === "board" && <Board pseudo={pseudo} initial={category} onBack={() => setScreen("home")} />}
      {screen === "clips" && <Clips onBack={() => setScreen("home")} />}
    </main>
  );
}

function Login({ onDone }: { onDone: (pseudo: string) => void }) {
  const [pseudo, setPseudo] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const d = await post<{ pseudo: string }>("/api/login", { pseudo, code });
      onDone(d.pseudo);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <h1>
        Silence,
        <br />
        <em>ça tourne.</em>
      </h1>
      <p className="lead">Entre ton pseudo et le code que l&apos;on t&apos;a donné.</p>
      <form className="stack" onSubmit={submit}>
        <label htmlFor="pseudo">Pseudo</label>
        <input id="pseudo" type="text" value={pseudo} onChange={(e) => setPseudo(e.target.value)} maxLength={24} autoComplete="nickname" />
        <label htmlFor="code">Code d&apos;accès</label>
        <input id="code" type="password" value={code} onChange={(e) => setCode(e.target.value)} autoComplete="off" />
        {error && <p className="error">{error}</p>}
        <button className="btn" disabled={busy || !pseudo.trim() || !code.trim()}>
          Entrer
        </button>
      </form>
    </>
  );
}

function Menu({ go }: { go: (s: Screen) => void }) {
  return (
    <>
      <h1>
        À toi de <em>jouer.</em>
      </h1>
      <p className="lead">Tape ta réponse le plus vite possible : plus tu es rapide, plus tu marques de points.</p>
      <div className="stack">
        <button className="card" onClick={() => go("pick")}>
          <span className="icon">🎬</span>
          <div>
            <strong>Questions</strong>
            <span>10 questions au hasard · 20 à 30 secondes chacune</span>
          </div>
        </button>
        <button className="card" onClick={() => go("clips")}>
          <span className="icon">🎧</span>
          <div>
            <strong>
              Extraits sonores <span className="tag">En construction</span>
            </strong>
            <span>Musiques et dialogues de films · 10 secondes</span>
          </div>
        </button>
        <button className="card" onClick={() => go("board")}>
          <span className="icon">🏆</span>
          <div>
            <strong>Classement</strong>
            <span>Les meilleurs scores de chacun</span>
          </div>
        </button>
      </div>
    </>
  );
}

function useCategories() {
  const [data, setData] = useState<{ all: Cat; categories: Cat[] } | null>(null);
  useEffect(() => {
    fetch("/api/categories")
      .then((r) => r.json())
      .then(setData)
      .catch(() => setData(null));
  }, []);
  return data;
}

function Pick({ onPick, onBack }: { onPick: (c: string) => void; onBack: () => void }) {
  const data = useCategories();
  return (
    <>
      <h2>Choisis ta catégorie</h2>
      <p className="lead">10 questions tirées au hasard dans la catégorie choisie.</p>
      {!data && <p className="muted">Chargement…</p>}
      {data && (
        <div className="stack">
          {[data.all, ...data.categories].map((c) => (
            <button key={c.name} className="card" onClick={() => onPick(c.name)}>
              <span className="icon">{ICONS[c.name] ?? "🎬"}</span>
              <div>
                <strong>{c.name}</strong>
                <span>{c.count} questions</span>
              </div>
            </button>
          ))}
        </div>
      )}
      <button className="btn ghost" onClick={onBack} style={{ marginTop: 24 }}>
        Retour
      </button>
    </>
  );
}

function Game({
  pseudo,
  category,
  onQuit,
  onBoard,
  onReplay,
  onChange,
}: {
  pseudo: string;
  category: string;
  onQuit: () => void;
  onBoard: () => void;
  onReplay: () => void;
  onChange: () => void;
}) {
  const [token, setToken] = useState<string | null>(null);
  const [total, setTotal] = useState(10);
  const [limit, setLimit] = useState(20);
  const [current, setCurrent] = useState<Current | null>(null);
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [final, setFinal] = useState<{ score: number; correct: number; total: number } | null>(null);
  const [leftMs, setLeftMs] = useState(0);
  const [score, setScore] = useState(0);
  const [error, setError] = useState("");

  const deadline = useRef(0);
  const sending = useRef(false);
  const answerRef = useRef("");
  const tokenRef = useRef<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  answerRef.current = answer;
  tokenRef.current = token;

  const loadQuestion = useCallback(async (tk: string) => {
    try {
      const d = await post<Current & { token: string }>("/api/quiz/question", { token: tk });
      setToken(d.token);
      setCurrent(d);
      setLimit(d.timeLimit);
      setAnswer("");
      setResult(null);
      sending.current = false;
      deadline.current = Date.now() + d.remainingMs;
      setLeftMs(d.remainingMs);
      setTimeout(() => inputRef.current?.focus(), 50);
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  useEffect(() => {
    post<{ token: string; total: number }>("/api/quiz/start", { category })
      .then((d) => {
        setTotal(d.total);
        loadQuestion(d.token);
      })
      .catch((e) => setError(e.message));
  }, [loadQuestion, category]);

  const submit = useCallback(async () => {
    if (sending.current || !tokenRef.current) return;
    sending.current = true;
    try {
      const d = await post<Result & { token: string }>("/api/quiz/answer", {
        token: tokenRef.current,
        answer: answerRef.current,
      });
      setToken(d.token);
      setResult(d);
      setScore(d.score);
      inputRef.current?.blur();
      if (d.done) {
        const f = await post<{ score: number; correct: number; total: number }>("/api/quiz/finish", { token: d.token });
        setFinal(f);
      }
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  // Chrono
  useEffect(() => {
    if (!current || result) return;
    const id = setInterval(() => {
      const left = Math.max(0, deadline.current - Date.now());
      setLeftMs(left);
      if (left === 0) submit();
    }, 100);
    return () => clearInterval(id);
  }, [current, result, submit]);

  if (error) {
    return (
      <div className="stack">
        <p className="error">{error}</p>
        <button className="btn ghost" onClick={onQuit}>
          Retour
        </button>
      </div>
    );
  }

  if (!current) return <p className="muted">Préparation de la bobine…</p>;

  const seconds = Math.ceil(leftMs / 1000);
  const low = seconds <= 5;
  const pct = (leftMs / (limit * 1000)) * 100;

  return (
    <>
      <div className="progress">
        <span>
          Question {current.index + 1} / {total}
        </span>
        <span>{score} pts</span>
      </div>

      {!result && (
        <>
          <div className={`timer ${low ? "low" : ""}`}>
            <div style={{ width: `${pct}%` }} />
          </div>
          <div className={`seconds ${low ? "low" : ""}`}>
            {limit > 20 && <span className="bonus-time">réponse longue · {limit} s · </span>}
            {seconds}s
          </div>
        </>
      )}

      <div className="category">{current.category}</div>
      <p className="question">{current.question}</p>

      {!result ? (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <input
            ref={inputRef}
            type="text"
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder="Ta réponse…"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            enterKeyHint="send"
          />
          <button className="btn" disabled={!answer.trim()}>
            Valider
          </button>
        </form>
      ) : (
        <>
          <div className={`feedback ${result.correct ? "good" : "bad"}`}>
            <div className="verdict">
              {result.correct ? `Bravo ! +${result.gained} pts` : result.timedOut ? "Temps écoulé !" : "Raté !"}
            </div>
            {!result.correct && answer.trim() && (
              <p>
                Ta réponse : <b>{answer}</b>
              </p>
            )}
            <p>
              Réponse : <b>{result.expected}</b>
            </p>
          </div>

          {!result.done ? (
            <button className="btn" onClick={() => token && loadQuestion(token)} autoFocus>
              Question suivante
            </button>
          ) : final ? (
            <div className="stack center">
              <p className="muted" style={{ margin: "16px 0 0" }}>
                Score final de {pseudo}
              </p>
              <div className="bigscore">{final.score}</div>
              <p className="muted">
                {final.correct} bonne{final.correct > 1 ? "s" : ""} réponse{final.correct > 1 ? "s" : ""} sur {final.total}
              </p>
              <button className="btn" onClick={onReplay}>
                Rejouer ({category})
              </button>
              <button className="btn ghost" onClick={onChange}>
                Changer de catégorie
              </button>
              <button className="btn ghost" onClick={onBoard}>
                Voir le classement
              </button>
            </div>
          ) : (
            <p className="muted">Calcul du score…</p>
          )}
        </>
      )}

      <div className="spacer" />
      {!result?.done && (
        <button className="linkbtn" onClick={onQuit} style={{ marginTop: 24 }}>
          Abandonner la partie
        </button>
      )}
    </>
  );
}

function Board({ pseudo, initial, onBack }: { pseudo: string | null; initial: string; onBack: () => void }) {
  const cats = useCategories();
  const [mode, setMode] = useState(initial);
  const [data, setData] = useState<{ enabled: boolean; rows: Row[] } | null>(null);

  useEffect(() => {
    setData(null);
    fetch(`/api/leaderboard?mode=${encodeURIComponent(mode)}`)
      .then((r) => r.json())
      .then(setData)
      .catch(() => setData({ enabled: false, rows: [] }));
  }, [mode]);

  return (
    <>
      <h2>🏆 Classement</h2>
      <p className="lead">Meilleur score de chaque joueur.</p>
      {cats && (
        <div className="chips">
          {[cats.all, ...cats.categories].map((c) => (
            <button key={c.name} className={`chip ${c.name === mode ? "on" : ""}`} onClick={() => setMode(c.name)}>
              {ICONS[c.name] ?? "🎬"} {c.name}
            </button>
          ))}
        </div>
      )}
      {!data && <p className="muted">Chargement…</p>}
      {data && !data.enabled && <p className="muted">Le classement n&apos;est pas encore activé.</p>}
      {data?.enabled && data.rows.length === 0 && <p className="muted">Aucune partie pour l&apos;instant. À toi l&apos;honneur !</p>}
      {data?.enabled && data.rows.length > 0 && (
        <table className="board">
          <tbody>
            {data.rows.map((r, i) => (
              <tr key={r.pseudo} className={r.pseudo === pseudo ? "me" : ""}>
                <td>{i + 1}</td>
                <td>{r.pseudo}</td>
                <td>{r.score}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <div className="spacer" />
      <button className="btn ghost" onClick={onBack} style={{ marginTop: 24 }}>
        Retour
      </button>
    </>
  );
}

function Clips({ onBack }: { onBack: () => void }) {
  return (
    <>
      <h2>🎧 Extraits sonores</h2>
      <p className="lead">
        Cette partie est <b>en construction</b>. Bientôt : un extrait de musique ou de dialogue, 10 secondes pour trouver le film.
      </p>
      <div className="spacer" />
      <button className="btn ghost" onClick={onBack}>
        Retour
      </button>
    </>
  );
}
