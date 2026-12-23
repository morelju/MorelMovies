"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Screen = "loading" | "login" | "home" | "pick" | "play" | "board" | "clips" | "duel" | "duels";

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
  const [duelId, setDuelId] = useState<string | null>(null);
  const [playDuel, setPlayDuel] = useState<string | null>(null);

  const afterLogin = useCallback(() => {
    const link = new URLSearchParams(window.location.search).get("duel");
    if (link) {
      window.history.replaceState(null, "", "/");
      setDuelId(link);
      setScreen("duel");
    } else setScreen("home");
  }, []);

  useEffect(() => {
    fetch("/api/me")
      .then((r) => r.json())
      .then((d) => {
        setPseudo(d.pseudo);
        if (d.pseudo) afterLogin();
        else setScreen("login");
      })
      .catch(() => setScreen("login"));
  }, [afterLogin]);

  const openDuel = (id: string) => {
    setDuelId(id);
    setScreen("duel");
  };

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
            afterLogin();
          }}
        />
      )}
      {screen === "home" && <Menu go={setScreen} />}
      {screen === "pick" && (
        <Pick
          onPick={(c) => {
            setCategory(c);
            setPlayDuel(null);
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
          duel={playDuel}
          onDuel={openDuel}
          onQuit={() => setScreen("home")}
          onBoard={() => setScreen("board")}
          onReplay={() => setGameKey((k) => k + 1)}
          onChange={() => setScreen("pick")}
        />
      )}
      {screen === "board" && <Board pseudo={pseudo} initial={category} onBack={() => setScreen("home")} />}
      {screen === "clips" && <Clips onBack={() => setScreen("home")} />}
      {screen === "duel" && duelId && (
        <DuelView
          id={duelId}
          pseudo={pseudo!}
          onPlay={() => {
            setPlayDuel(duelId);
            setGameKey((k) => k + 1);
            setScreen("play");
          }}
          onBack={() => setScreen("home")}
        />
      )}
      {screen === "duels" && <MyDuels pseudo={pseudo!} onOpen={openDuel} onBack={() => setScreen("home")} />}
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
        <button className="card" onClick={() => go("duels")}>
          <span className="icon">⚔️</span>
          <div>
            <strong>Mes duels</strong>
            <span>Défie la famille sur les mêmes questions</span>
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
  duel,
  onDuel,
  onQuit,
  onBoard,
  onReplay,
  onChange,
}: {
  pseudo: string;
  category: string;
  duel: string | null;
  onDuel: (id: string) => void;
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
  const [final, setFinal] = useState<{ score: number; correct: number; total: number; token: string } | null>(null);
  const [mode, setMode] = useState(category);
  const [challenge, setChallenge] = useState<string>("idle");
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
    post<{ token: string; total: number; mode: string }>("/api/quiz/start", duel ? { duel } : { category })
      .then((d) => {
        setTotal(d.total);
        setMode(d.mode);
        loadQuestion(d.token);
      })
      .catch((e) => setError(e.message));
  }, [loadQuestion, category, duel]);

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
        const f = await post<{ score: number; correct: number; total: number; token: string }>("/api/quiz/finish", {
          token: d.token,
        });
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
          {duel ? "⚔️ Duel · " : ""}
          {mode === ALL ? "" : `${mode} · `}Question {current.index + 1} / {total}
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
              {duel ? (
                <button className="btn" onClick={() => onDuel(duel)}>
                  ⚔️ Voir le résultat du duel
                </button>
              ) : (
                <>
                  {challenge === "idle" || challenge === "busy" ? (
                    <button
                      className="btn"
                      disabled={challenge === "busy"}
                      onClick={async () => {
                        setChallenge("busy");
                        try {
                          const r = await post<{ id: string }>("/api/duel/create", { token: final.token });
                          setChallenge(r.id);
                        } catch (e) {
                          setChallenge("idle");
                          setError((e as Error).message);
                        }
                      }}
                    >
                      ⚔️ Défier quelqu&apos;un sur ces questions
                    </button>
                  ) : (
                    <ShareDuel id={challenge} pseudo={pseudo} score={final.score} />
                  )}
                  <button className="btn ghost" onClick={onReplay}>
                    Rejouer ({category})
                  </button>
                  <button className="btn ghost" onClick={onChange}>
                    Changer de catégorie
                  </button>
                </>
              )}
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

function duelLink(id: string) {
  return `${window.location.origin}/?duel=${id}`;
}

function ShareDuel({ id, pseudo, score }: { id: string; pseudo: string; score: number }) {
  const [copied, setCopied] = useState(false);
  const link = duelLink(id);
  const text = `⚔️ ${pseudo} te défie sur Morel Movies ! Score à battre : ${score} points.`;
  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: "Morel Movies — Duel", text, url: link });
        return;
      } catch {
        /* partage annulé : on copie le lien */
      }
    }
    try {
      await navigator.clipboard.writeText(`${text} ${link}`);
      setCopied(true);
    } catch {
      /* presse-papiers indisponible */
    }
  };
  return (
    <div className="duel-share">
      <p className="muted" style={{ margin: "0 0 8px" }}>
        Envoie ce lien : les mêmes questions attendent ton adversaire.
      </p>
      <div className="duel-link">{link}</div>
      <button className="btn" onClick={share}>
        {copied ? "Lien copié ✓" : "Partager le lien"}
      </button>
    </div>
  );
}

type DuelData = {
  id: string;
  creator: string;
  mode: string;
  total: number;
  status: "new" | "done" | "abandoned";
  players: {
    pseudo: string;
    finished: boolean;
    score: number | null;
    correct: number | null;
    details: [number, number, number, number][] | null;
  }[];
  questions: { id: number; question: string; answer: string }[] | null;
};

function DuelView({
  id,
  pseudo,
  onPlay,
  onBack,
}: {
  id: string;
  pseudo: string;
  onPlay: () => void;
  onBack: () => void;
}) {
  const [data, setData] = useState<DuelData | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/duel/${encodeURIComponent(id)}`)
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error ?? "Erreur");
        setData(d);
      })
      .catch((e) => setError(e.message));
  }, [id]);

  const back = (
    <button className="btn ghost" onClick={onBack} style={{ marginTop: 24 }}>
      Retour
    </button>
  );

  if (error)
    return (
      <>
        <h2>⚔️ Duel</h2>
        <p className="error">{error}</p>
        {back}
      </>
    );
  if (!data) return <p className="muted">Chargement du duel…</p>;

  const finished = data.players.filter((p) => p.finished);
  const creatorScore = data.players.find((p) => p.pseudo === data.creator)?.score;
  const others = finished.filter((p) => p.pseudo !== data.creator);

  if (data.status === "new") {
    return (
      <>
        <h1>
          {data.creator} te <em>défie !</em>
        </h1>
        <p className="lead">
          {data.mode} · {data.total} questions, les mêmes pour tout le monde.
          {creatorScore != null && (
            <>
              <br />
              Score à battre : <b style={{ color: "var(--gold)" }}>{creatorScore} points</b>
            </>
          )}
        </p>
        {others.length > 0 && <p className="muted">Déjà relevé par : {others.map((p) => p.pseudo).join(", ")}</p>}
        <p className="muted">Une seule tentative : si tu quittes en cours de route, la partie est perdue.</p>
        <button className="btn" onClick={onPlay}>
          Relever le défi
        </button>
        {back}
      </>
    );
  }

  if (data.status === "abandoned") {
    return (
      <>
        <h2>⚔️ Duel de {data.creator}</h2>
        <p className="lead">Tu as commencé ce duel sans le terminer : il ne peut plus être rejoué.</p>
        {back}
      </>
    );
  }

  const best = Math.max(...finished.map((p) => p.score ?? 0));
  const winners = finished.filter((p) => p.score === best).map((p) => p.pseudo);
  const waiting = finished.length < 2;

  return (
    <>
      <h2>⚔️ Duel de {data.creator}</h2>
      <p className="muted" style={{ marginTop: -4 }}>
        {data.mode} · {data.total} questions
      </p>
      <div className="feedback good" style={{ textAlign: "center" }}>
        {waiting ? (
          <div className="verdict" style={{ color: "var(--text)" }}>
            En attente d&apos;un adversaire…
          </div>
        ) : (
          <div className="verdict">
            {winners.length > 1
              ? `Égalité entre ${winners.join(" et ")} !`
              : winners[0] === pseudo
                ? "🏆 Tu as gagné !"
                : `🏆 ${winners[0]} l'emporte`}
          </div>
        )}
      </div>

      <table className="board">
        <tbody>
          {[...finished]
            .sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
            .map((p, i) => (
              <tr key={p.pseudo} className={p.pseudo === pseudo ? "me" : ""}>
                <td>{i + 1}</td>
                <td>
                  {p.pseudo}{" "}
                  <span className="muted">
                    · {p.correct}/{data.total}
                  </span>
                </td>
                <td>{p.score}</td>
              </tr>
            ))}
        </tbody>
      </table>

      {data.questions && (
        <div className="duel-detail">
          {data.questions.map((q, qi) => (
            <div key={q.id} className="duel-q">
              <div className="duel-q-text">
                <span className="muted">{qi + 1}.</span> {q.question}
              </div>
              <div className="duel-q-answer">Réponse : {q.answer}</div>
              <div className="duel-q-players">
                {finished.map((p) => {
                  const d = p.details?.find((x) => x[0] === q.id);
                  const ok = d?.[1] === 1;
                  return (
                    <span key={p.pseudo} className={`pill ${ok ? "ok" : "ko"}`}>
                      {p.pseudo} {ok && d ? `✓ +${d[2]} · ${(d[3] / 1000).toFixed(1)} s` : "✗"}
                    </span>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      <div style={{ marginTop: 20 }}>
        <ShareDuel id={data.id} pseudo={data.creator} score={creatorScore ?? 0} />
      </div>
      {back}
    </>
  );
}

type DuelSummary = {
  id: string;
  creator: string;
  mode: string;
  created_at: string;
  players: { pseudo: string; score: number | null; finished: boolean }[];
};

function MyDuels({ pseudo, onOpen, onBack }: { pseudo: string; onOpen: (id: string) => void; onBack: () => void }) {
  const [duels, setDuels] = useState<DuelSummary[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/duel/mine")
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error ?? "Erreur");
        setDuels(d.duels);
      })
      .catch((e) => setError(e.message));
  }, []);

  const label = (d: DuelSummary) => {
    const done = d.players.filter((p) => p.finished);
    const me = d.players.find((p) => p.pseudo === pseudo);
    if (!me?.finished) return "abandonné";
    if (done.length < 2) return "en attente";
    const best = Math.max(...done.map((p) => p.score ?? 0));
    if (me.score === best) return done.filter((p) => p.score === best).length > 1 ? "égalité" : "🏆 gagné";
    return "perdu";
  };

  return (
    <>
      <h2>⚔️ Mes duels</h2>
      <p className="lead">
        Pour lancer un duel, joue une partie normale puis touche « Défier quelqu&apos;un sur ces questions » : tu
        obtiens un lien à envoyer.
      </p>
      {error && <p className="error">{error}</p>}
      {!duels && !error && <p className="muted">Chargement…</p>}
      {duels?.length === 0 && <p className="muted">Aucun duel pour l&apos;instant.</p>}
      <div className="stack">
        {duels?.map((d) => (
          <button key={d.id} className="card" onClick={() => onOpen(d.id)}>
            <span className="icon">{ICONS[d.mode] ?? "⚔️"}</span>
            <div style={{ flex: 1 }}>
              <strong>
                {d.creator === pseudo ? "Mon défi" : `Défi de ${d.creator}`} <span className="tag">{label(d)}</span>
              </strong>
              <span>
                {d.mode} ·{" "}
                {d.players
                  .filter((p) => p.finished)
                  .map((p) => `${p.pseudo} ${p.score}`)
                  .join(" · ")}
              </span>
            </div>
          </button>
        ))}
      </div>
      <div className="spacer" />
      <button className="btn ghost" onClick={onBack} style={{ marginTop: 24 }}>
        Retour
      </button>
    </>
  );
}
