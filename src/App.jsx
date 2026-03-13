import { useState, useEffect, useCallback, useRef } from "react";

// ── constants ──────────────────────────────────────────────────────────────
const COLS = 10;
const ROWS = 20;
const EMPTY = 0;

const TETROMINOES = {
  I: { shape: [[1, 1, 1, 1]], color: "#0ea5e9" },
  O: {
    shape: [
      [1, 1],
      [1, 1],
    ],
    color: "#f59e0b",
  },
  T: {
    shape: [
      [0, 1, 0],
      [1, 1, 1],
    ],
    color: "#a855f7",
  },
  S: {
    shape: [
      [0, 1, 1],
      [1, 1, 0],
    ],
    color: "#22c55e",
  },
  Z: {
    shape: [
      [1, 1, 0],
      [0, 1, 1],
    ],
    color: "#ef4444",
  },
  J: {
    shape: [
      [1, 0, 0],
      [1, 1, 1],
    ],
    color: "#f97316",
  },
  L: {
    shape: [
      [0, 0, 1],
      [1, 1, 1],
    ],
    color: "#3b82f6",
  },
};
const PIECE_KEYS = Object.keys(TETROMINOES);

const THEMES = {
  dark: {
    bg: "#0f172a",
    surface: "#1e293b",
    surfaceHover: "#334155",
    border: "#334155",
    accent: "#38bdf8",
    accent2: "#a78bfa",
    accentBg: "rgba(56,189,248,0.12)",
    text: "#f1f5f9",
    textMid: "#94a3b8",
    textDim: "#475569",
    boardBg: "#0a0f1e",
    cellEmpty: "rgba(15,23,42,0.95)",
    cellBorder: "rgba(255,255,255,0.05)",
    danger: "#f87171",
    dangerBg: "rgba(239,68,68,0.12)",
    flashColor: "rgba(56,189,248,0.2)",
    overlayBg: "rgba(10,15,30,0.93)",
    shadow: "0 0 40px rgba(56,189,248,0.07)",
    btnBg: "rgba(56,189,248,0.12)",
    btnBorder: "#38bdf8",
    btnText: "#38bdf8",
    btnHoverBg: "#38bdf8",
    btnHoverText: "#0f172a",
    scoreCard:
      "linear-gradient(135deg,rgba(56,189,248,0.15),rgba(167,139,250,0.08))",
    levelCard:
      "linear-gradient(135deg,rgba(56,189,248,0.15),rgba(167,139,250,0.08))",
  },
  light: {
    bg: "#f0f6ff",
    surface: "#ffffff",
    surfaceHover: "#e8f0fe",
    border: "#cbd5e1",
    accent: "#2563eb",
    accent2: "#7c3aed",
    accentBg: "rgba(37,99,235,0.09)",
    text: "#0f172a",
    textMid: "#475569",
    textDim: "#94a3b8",
    boardBg: "#dbeafe",
    cellEmpty: "rgba(219,234,254,0.9)",
    cellBorder: "rgba(0,0,0,0.07)",
    danger: "#dc2626",
    dangerBg: "rgba(220,38,38,0.08)",
    flashColor: "rgba(37,99,235,0.14)",
    overlayBg: "rgba(240,246,255,0.95)",
    shadow: "0 4px 30px rgba(37,99,235,0.12)",
    btnBg: "rgba(37,99,235,0.10)",
    btnBorder: "#2563eb",
    btnText: "#2563eb",
    btnHoverBg: "#2563eb",
    btnHoverText: "#ffffff",
    scoreCard:
      "linear-gradient(135deg,rgba(37,99,235,0.10),rgba(124,58,237,0.06))",
    levelCard:
      "linear-gradient(135deg,rgba(37,99,235,0.10),rgba(124,58,237,0.06))",
  },
};

// ── helpers ────────────────────────────────────────────────────────────────
function levelSpeed(level) {
  return Math.max(60, 820 - (level - 1) * 8);
}
function randomPiece() {
  const key = PIECE_KEYS[Math.floor(Math.random() * PIECE_KEYS.length)];
  return { key, ...TETROMINOES[key], x: 3, y: 0 };
}
function rotateMat(mat) {
  const R = mat.length,
    C = mat[0].length;
  const out = Array.from({ length: C }, () => Array(R).fill(0));
  for (let r = 0; r < R; r++)
    for (let c = 0; c < C; c++) out[c][R - 1 - r] = mat[r][c];
  return out;
}
function emptyBoard() {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(EMPTY));
}
function merge(board, piece) {
  const b = board.map((r) => [...r]);
  piece.shape.forEach((row, dy) =>
    row.forEach((cell, dx) => {
      if (cell && piece.y + dy >= 0)
        b[piece.y + dy][piece.x + dx] = piece.color;
    }),
  );
  return b;
}
function isValid(board, piece, dx = 0, dy = 0, shape = piece.shape) {
  return shape.every((row, ry) =>
    row.every((cell, cx) => {
      if (!cell) return true;
      const nx = piece.x + cx + dx,
        ny = piece.y + ry + dy;
      return (
        nx >= 0 && nx < COLS && ny < ROWS && (ny < 0 || board[ny][nx] === EMPTY)
      );
    }),
  );
}
function clearLines(board) {
  const kept = board.filter((row) => row.some((c) => c === EMPTY));
  const cleared = ROWS - kept.length;
  return {
    board: [
      ...Array.from({ length: cleared }, () => Array(COLS).fill(EMPTY)),
      ...kept,
    ],
    cleared,
  };
}
function ghostY(board, piece) {
  let dy = 0;
  while (isValid(board, piece, 0, dy + 1)) dy++;
  return piece.y + dy;
}
function lineScore(lines) {
  return [0, 100, 300, 500, 800][lines] ?? 0;
}

// ── hooks ──────────────────────────────────────────────────────────────────
function useWindowSize() {
  const [size, setSize] = useState({
    w: window.innerWidth,
    h: window.innerHeight,
  });
  useEffect(() => {
    const h = () => setSize({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener("resize", h);
    return () => window.removeEventListener("resize", h);
  }, []);
  return size;
}

// ── Cell ───────────────────────────────────────────────────────────────────
function Cell({ color, ghost, T, cs }) {
  return (
    <div
      style={{
        width: cs,
        height: cs,
        boxSizing: "border-box",
        border: `1px solid ${!color && !ghost ? T.cellBorder : ghost ? T.border : "rgba(255,255,255,0.2)"}`,
        borderRadius: 2,
        background: ghost ? T.accentBg : color ? color : T.cellEmpty,
        boxShadow: color
          ? `inset 0 1px 0 rgba(255,255,255,0.3),inset 0 -1px 0 rgba(0,0,0,0.2),0 0 4px ${color}55`
          : "none",
        position: "relative",
        transition: "background 0.04s",
      }}
    >
      {color && (
        <div
          style={{
            position: "absolute",
            top: 1,
            left: 1,
            right: 1,
            height: "34%",
            background: "rgba(255,255,255,0.22)",
            borderRadius: "1px 1px 0 0",
          }}
        />
      )}
    </div>
  );
}

// ── MiniPiece ──────────────────────────────────────────────────────────────
function MiniPiece({ pieceKey, cs = 20 }) {
  if (!pieceKey) return <div style={{ height: cs * 2 + 4 }} />;
  const { shape, color } = TETROMINOES[pieceKey];
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 2,
        alignItems: "center",
      }}
    >
      {shape.map((row, ri) => (
        <div key={ri} style={{ display: "flex", gap: 2 }}>
          {row.map((cell, ci) => (
            <div
              key={ci}
              style={{
                width: cs,
                height: cs,
                borderRadius: 2,
                background: cell ? color : "transparent",
                boxShadow: cell
                  ? `0 0 5px ${color}77,inset 0 1px 0 rgba(255,255,255,0.3)`
                  : "none",
              }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

// ── BoardView ──────────────────────────────────────────────────────────────
function BoardView({ board, piece, gY, T, cs }) {
  const cells = board.map((r) => [...r]);
  if (piece && gY !== null) {
    piece.shape.forEach((row, dy) =>
      row.forEach((cell, dx) => {
        const ny = gY + dy,
          nx = piece.x + dx;
        if (
          cell &&
          ny >= 0 &&
          ny < ROWS &&
          nx >= 0 &&
          nx < COLS &&
          cells[ny][nx] === EMPTY
        )
          cells[ny][nx] = "__ghost__";
      }),
    );
  }
  if (piece) {
    piece.shape.forEach((row, dy) =>
      row.forEach((cell, dx) => {
        const ny = piece.y + dy,
          nx = piece.x + dx;
        if (cell && ny >= 0 && ny < ROWS && nx >= 0 && nx < COLS)
          cells[ny][nx] = piece.color;
      }),
    );
  }
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: `repeat(${COLS}, ${cs}px)`,
        border: `2px solid ${T.border}`,
        borderRadius: 6,
        boxShadow: T.shadow,
        background: T.boardBg,
        overflow: "hidden",
      }}
    >
      {cells.flatMap((row, ri) =>
        row.map((cell, ci) => (
          <Cell
            key={`${ri}-${ci}`}
            color={cell === "__ghost__" ? null : cell || null}
            ghost={cell === "__ghost__"}
            T={T}
            cs={cs}
          />
        )),
      )}
    </div>
  );
}

// ── StatCard ───────────────────────────────────────────────────────────────
function StatCard({ label, value, T, accent, small }) {
  return (
    <div
      style={{
        background: accent ? T.scoreCard : T.surface,
        border: `1px solid ${accent ? T.accent + "44" : T.border}`,
        borderRadius: 8,
        padding: small ? "6px 10px" : "10px 14px",
      }}
    >
      <div
        style={{
          fontSize: small ? 7 : 8,
          letterSpacing: 3,
          color: T.textDim,
          marginBottom: 2,
        }}
      >
        {label}
      </div>
      <div
        style={{
          fontSize: small ? 12 : 15,
          fontWeight: 800,
          color: accent ? T.accent : T.text,
          textShadow: accent ? `0 0 10px ${T.accent}55` : "none",
        }}
      >
        {value}
      </div>
    </div>
  );
}

// ── Overlay ────────────────────────────────────────────────────────────────
function Overlay({ T, children }) {
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        zIndex: 10,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        background: T.overlayBg,
        backdropFilter: "blur(8px)",
        borderRadius: 6,
      }}
    >
      {children}
    </div>
  );
}

// ── OBtn ───────────────────────────────────────────────────────────────────
function OBtn({ children, onClick, T, secondary, small }) {
  const [hov, setHov] = useState(false);
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        background: secondary ? "transparent" : hov ? T.btnHoverBg : T.btnBg,
        border: `1.5px solid ${secondary ? T.border : T.btnBorder}`,
        color: secondary ? T.textMid : hov ? T.btnHoverText : T.btnText,
        fontFamily: "inherit",
        fontSize: small ? 9 : 11,
        letterSpacing: 3,
        fontWeight: 700,
        padding: small ? "7px 18px" : "11px 30px",
        borderRadius: 6,
        cursor: "pointer",
        textTransform: "uppercase",
        transition: "all 0.15s ease",
        boxShadow: !secondary && hov ? `0 4px 20px ${T.accent}44` : "none",
      }}
    >
      {children}
    </button>
  );
}

// ── IconBtn ────────────────────────────────────────────────────────────────
function IconBtn({ onClick, title, T, children }) {
  const [hov, setHov] = useState(false);
  return (
    <button
      onClick={onClick}
      title={title}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        background: hov ? T.surfaceHover : T.surface,
        border: `1.5px solid ${T.border}`,
        color: T.textMid,
        borderRadius: 6,
        width: 34,
        height: 34,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        cursor: "pointer",
        fontSize: 15,
        transition: "all 0.15s",
        flexShrink: 0,
      }}
    >
      {children}
    </button>
  );
}

// ── ThemeToggle ────────────────────────────────────────────────────────────
function ThemeToggle({ theme, setTheme, T }) {
  const [hov, setHov] = useState(false);
  return (
    <button
      onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        background: hov ? T.surfaceHover : T.surface,
        border: `1.5px solid ${T.border}`,
        borderRadius: 20,
        padding: "5px 14px",
        display: "flex",
        alignItems: "center",
        gap: 6,
        cursor: "pointer",
        color: T.textMid,
        transition: "all 0.2s",
        fontFamily: "inherit",
      }}
    >
      <span style={{ fontSize: 14 }}>{theme === "dark" ? "☀️" : "🌙"}</span>
      <span style={{ fontSize: 8, letterSpacing: 2, fontWeight: 700 }}>
        {theme === "dark" ? "LIGHT" : "DARK"}
      </span>
    </button>
  );
}

// ── TouchBtn — hold to repeat ──────────────────────────────────────────────
function TouchBtn({ icon, label, onClick, accent, repeat, btnW, btnH, T }) {
  const timerRef = useRef(null);
  const timeoutRef = useRef(null);
  const [active, setActive] = useState(false);

  const start = (e) => {
    e.preventDefault();
    setActive(true);
    onClick();
    navigator.vibrate?.(6);
    if (repeat) {
      timeoutRef.current = setTimeout(() => {
        timerRef.current = setInterval(() => {
          onClick();
          navigator.vibrate?.(3);
        }, 80);
      }, 260);
    }
  };
  const stop = () => {
    setActive(false);
    clearTimeout(timeoutRef.current);
    clearInterval(timerRef.current);
  };

  useEffect(
    () => () => {
      clearTimeout(timeoutRef.current);
      clearInterval(timerRef.current);
    },
    [],
  );

  return (
    <button
      onPointerDown={start}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      style={{
        width: btnW,
        height: btnH,
        borderRadius: 14,
        border: `2px solid ${active ? T.accent : accent ? T.accent + "88" : T.border}`,
        background: active
          ? accent
            ? T.accent
            : T.surfaceHover
          : accent
            ? T.accentBg
            : T.surface,
        color: active
          ? accent
            ? T.bg
            : T.accent
          : accent
            ? T.accent
            : T.textMid,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 3,
        cursor: "pointer",
        WebkitTapHighlightColor: "transparent",
        touchAction: "none",
        userSelect: "none",
        transition: "background 0.06s, color 0.06s, border-color 0.06s",
        boxShadow: active
          ? `0 0 22px ${T.accent}55`
          : accent
            ? `0 2px 10px ${T.accent}22`
            : "none",
        fontFamily: "inherit",
      }}
    >
      <span style={{ fontSize: Math.round(btnH * 0.38), lineHeight: 1 }}>
        {icon}
      </span>
      <span
        style={{ fontSize: 7, letterSpacing: 2, fontWeight: 700, opacity: 0.6 }}
      >
        {label}
      </span>
    </button>
  );
}

// ── TouchControls ──────────────────────────────────────────────────────────
function TouchControls({
  moveLeft,
  moveRight,
  softDrop,
  hardDrop,
  rotateCW,
  rotateCCW,
  T,
  boardW,
}) {
  const gap = 7;
  const btnW = Math.floor((boardW - gap * 2) / 3);
  const btnH = Math.max(52, Math.min(66, Math.floor(btnW * 0.56)));

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap,
        width: boardW,
        marginTop: 8,
      }}
    >
      {/* Row 1: CCW | Rotate CW | Hard Drop */}
      <div style={{ display: "flex", gap }}>
        <TouchBtn
          icon="↺"
          label="CCW"
          onClick={rotateCCW}
          accent={false}
          repeat={false}
          btnW={btnW}
          btnH={btnH}
          T={T}
        />
        <TouchBtn
          icon="↻"
          label="ROTATE"
          onClick={rotateCW}
          accent
          repeat={false}
          btnW={btnW}
          btnH={btnH}
          T={T}
        />
        <TouchBtn
          icon="⬇"
          label="DROP"
          onClick={hardDrop}
          accent
          repeat={false}
          btnW={btnW}
          btnH={btnH}
          T={T}
        />
      </div>
      {/* Row 2: Left | Soft Drop | Right */}
      <div style={{ display: "flex", gap }}>
        <TouchBtn
          icon="◀"
          label="LEFT"
          onClick={moveLeft}
          accent={false}
          repeat
          btnW={btnW}
          btnH={btnH}
          T={T}
        />
        <TouchBtn
          icon="▼"
          label="SOFT"
          onClick={softDrop}
          accent={false}
          repeat
          btnW={btnW}
          btnH={btnH}
          T={T}
        />
        <TouchBtn
          icon="▶"
          label="RIGHT"
          onClick={moveRight}
          accent={false}
          repeat
          btnW={btnW}
          btnH={btnH}
          T={T}
        />
      </div>
    </div>
  );
}

// ── Main ───────────────────────────────────────────────────────────────────
export default function Tetris() {
  // Read from localStorage on first load, fallback to dark
  const [theme, setThemeRaw] = useState(() => {
    try {
      return localStorage.getItem("tetrix-theme") || "dark";
    } catch {
      return "dark";
    }
  });

  // Wrap setter to also persist + update document
  const setTheme = (valOrFn) => {
    setThemeRaw((prev) => {
      const next = typeof valOrFn === "function" ? valOrFn(prev) : valOrFn;
      try {
        localStorage.setItem("tetrix-theme", next);
      } catch {}
      // Force html/body colors immediately so no flash
      const bg = next === "dark" ? "#0f172a" : "#f0f6ff";
      document.documentElement.style.background = bg;
      document.documentElement.style.colorScheme = next;
      document.body.style.background = bg;
      return next;
    });
  };

  // On mount: apply stored theme to document immediately
  useEffect(() => {
    const bg = theme === "dark" ? "#0f172a" : "#f0f6ff";
    document.documentElement.style.background = bg;
    document.documentElement.style.colorScheme = theme;
    document.body.style.background = bg;
  }, [theme]);

  const T = THEMES[theme];

  const { w: winW, h: winH } = useWindowSize();
  const isMobile = winW < 640;

  // Adaptive cell size: fit both width & height on mobile
  const csFromW = Math.floor((Math.min(winW, 520) - 28) / COLS);
  const csFromH = Math.floor((winH - 248) / ROWS); // 248px for header+stats+controls
  const cs = isMobile ? Math.max(16, Math.min(csFromW, csFromH)) : 28;
  const boardPxW = cs * COLS;

  // ── game state ────────────────────────────────────────────────────────
  const [board, setBoard] = useState(emptyBoard);
  const [piece, setPiece] = useState(null);
  const [nextKey, setNextKey] = useState(null);
  const [score, setScore] = useState(0);
  const [lines, setLines] = useState(0);
  const [level, setLevel] = useState(1);
  const [highScore, setHighScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [phase, setPhase] = useState("idle");
  const [countdown, setCountdown] = useState(3);
  const [flash, setFlash] = useState(false);
  const [totalTime, setTotalTime] = useState(0);
  const [danger, setDanger] = useState(false);
  const [floatPts, setFloatPts] = useState(null);

  const R = useRef({});
  R.current = {
    board,
    piece,
    level,
    phase,
    score,
    lines,
    nextKey,
    combo,
    highScore,
  };

  const dropTimer = useRef(null);
  const timeTimer = useRef(null);
  const cdTimer = useRef(null);

  // ── lock piece ────────────────────────────────────────────────────────
  const doLock = useCallback((b, p) => {
    const merged = merge(b, p);
    const { board: nb, cleared } = clearLines(merged);
    setDanger(nb.slice(0, 4).some((row) => row.some((c) => c !== EMPTY)));
    const newCombo = cleared > 0 ? R.current.combo + 1 : 0;
    setCombo(newCombo);
    const comboBonus = newCombo > 1 ? (newCombo - 1) * 50 : 0;
    const pts = cleared > 0 ? lineScore(cleared) + comboBonus : 0;
    const newScore = R.current.score + pts;
    const newLevel = Math.min(100, Math.floor(newScore / 100) + 1);
    const newLines = R.current.lines + cleared;
    if (pts > 0) {
      setFloatPts({ pts, ts: Date.now() });
      setTimeout(() => setFloatPts(null), 1200);
    }
    if (cleared > 0) {
      setFlash(true);
      setTimeout(() => setFlash(false), 200);
    }
    setScore(newScore);
    if (newScore > R.current.highScore) setHighScore(newScore);
    setLines(newLines);
    setLevel(newLevel);
    setBoard(nb);
    const nk = R.current.nextKey;
    const np = { key: nk, ...TETROMINOES[nk], x: 3, y: 0 };
    setNextKey(randomPiece().key);
    if (!isValid(nb, np)) {
      setPhase("gameover");
      clearInterval(dropTimer.current);
      clearInterval(timeTimer.current);
      setPiece(null);
    } else {
      setPiece(np);
      clearInterval(dropTimer.current);
      dropTimer.current = setInterval(() => {
        const { phase: ph, board: bb, piece: pp } = R.current;
        if (ph !== "playing" || !pp) return;
        if (isValid(bb, pp, 0, 1))
          setPiece((prev) => ({ ...prev, y: prev.y + 1 }));
        else doLock(bb, pp);
      }, levelSpeed(newLevel));
    }
  }, []);

  const startDrop = useCallback(() => {
    clearInterval(dropTimer.current);
    dropTimer.current = setInterval(() => {
      const { phase: ph, board: b, piece: p } = R.current;
      if (ph !== "playing" || !p) return;
      if (isValid(b, p, 0, 1)) setPiece((prev) => ({ ...prev, y: prev.y + 1 }));
      else doLock(b, p);
    }, levelSpeed(R.current.level));
  }, [doLock]);

  const startGame = useCallback(() => {
    clearInterval(dropTimer.current);
    clearInterval(timeTimer.current);
    clearInterval(cdTimer.current);
    setBoard(emptyBoard());
    setScore(0);
    setLines(0);
    setLevel(1);
    setCombo(0);
    setDanger(false);
    setTotalTime(0);
    setFloatPts(null);
    setPhase("countdown");
    setCountdown(3);
    const p = randomPiece(),
      n = randomPiece();
    setNextKey(n.key);
    setPiece(p);
    let c = 3;
    cdTimer.current = setInterval(() => {
      c--;
      setCountdown(c);
      if (c <= 0) {
        clearInterval(cdTimer.current);
        setPhase("playing");
        startDrop();
        timeTimer.current = setInterval(() => setTotalTime((t) => t + 1), 1000);
      }
    }, 900);
  }, [startDrop]);

  const pauseGame = useCallback(() => {
    if (R.current.phase === "playing") {
      setPhase("paused");
      clearInterval(dropTimer.current);
      clearInterval(timeTimer.current);
    } else if (R.current.phase === "paused") {
      setPhase("playing");
      startDrop();
      timeTimer.current = setInterval(() => setTotalTime((t) => t + 1), 1000);
    }
  }, [startDrop]);

  // ── action functions (keyboard + touch shared) ────────────────────────
  const moveLeft = useCallback(() => {
    const { phase: ph, board: b, piece: p } = R.current;
    if (ph !== "playing" || !p) return;
    if (isValid(b, p, -1, 0)) setPiece((prev) => ({ ...prev, x: prev.x - 1 }));
  }, []);

  const moveRight = useCallback(() => {
    const { phase: ph, board: b, piece: p } = R.current;
    if (ph !== "playing" || !p) return;
    if (isValid(b, p, 1, 0)) setPiece((prev) => ({ ...prev, x: prev.x + 1 }));
  }, []);

  const softDrop = useCallback(() => {
    const { phase: ph, board: b, piece: p } = R.current;
    if (ph !== "playing" || !p) return;
    if (isValid(b, p, 0, 1)) setPiece((prev) => ({ ...prev, y: prev.y + 1 }));
  }, []);

  const hardDrop = useCallback(() => {
    const { phase: ph, board: b, piece: p } = R.current;
    if (ph !== "playing" || !p) return;
    let dy = 0;
    while (isValid(b, p, 0, dy + 1)) dy++;
    doLock(b, { ...p, y: p.y + dy });
    clearInterval(dropTimer.current);
    startDrop();
  }, [doLock, startDrop]);

  const rotateCW = useCallback(() => {
    const { phase: ph, board: b, piece: p } = R.current;
    if (ph !== "playing" || !p) return;
    const r = rotateMat(p.shape);
    for (const k of [0, -1, 1, -2, 2]) {
      if (isValid(b, { ...p, shape: r }, k, 0)) {
        setPiece((prev) => ({ ...prev, shape: r, x: prev.x + k }));
        return;
      }
    }
  }, []);

  const rotateCCW = useCallback(() => {
    const { phase: ph, board: b, piece: p } = R.current;
    if (ph !== "playing" || !p) return;
    const r = rotateMat(rotateMat(rotateMat(p.shape)));
    for (const k of [0, 1, -1, 2, -2]) {
      if (isValid(b, { ...p, shape: r }, k, 0)) {
        setPiece((prev) => ({ ...prev, shape: r, x: prev.x + k }));
        return;
      }
    }
  }, []);

  // ── keyboard ──────────────────────────────────────────────────────────
  useEffect(() => {
    const onKey = (e) => {
      const { phase: ph } = R.current;
      if (e.key === "p" || e.key === "P" || e.key === "Escape") {
        if (ph === "playing" || ph === "paused") {
          pauseGame();
          return;
        }
      }
      if (ph !== "playing") return;
      switch (e.key) {
        case "ArrowLeft":
        case "a":
        case "A":
          e.preventDefault();
          moveLeft();
          break;
        case "ArrowRight":
        case "d":
        case "D":
          e.preventDefault();
          moveRight();
          break;
        case "ArrowDown":
        case "s":
        case "S":
          e.preventDefault();
          softDrop();
          break;
        case "ArrowUp":
        case "w":
        case "W":
        case "x":
        case "X":
          e.preventDefault();
          rotateCW();
          break;
        case "z":
        case "Z":
          e.preventDefault();
          rotateCCW();
          break;
        case " ":
          e.preventDefault();
          hardDrop();
          break;
        default:
          break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pauseGame, moveLeft, moveRight, softDrop, hardDrop, rotateCW, rotateCCW]);

  // ── mobile viewport meta ──────────────────────────────────────────────
  useEffect(() => {
    let vp = document.querySelector('meta[name="viewport"]');
    if (!vp) {
      vp = document.createElement("meta");
      vp.name = "viewport";
      document.head.appendChild(vp);
    }
    vp.content =
      "width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no";
  }, []);

  useEffect(
    () => () => {
      clearInterval(dropTimer.current);
      clearInterval(timeTimer.current);
      clearInterval(cdTimer.current);
    },
    [],
  );

  // ── computed ──────────────────────────────────────────────────────────
  const gY = piece && phase === "playing" ? ghostY(board, piece) : null;
  const levelPct = score % 100;
  const fmt = (s) =>
    `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  const W = 156;

  const CSS = `
    @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@400;600;700;900&display=swap');
    @keyframes pulse  { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.7;transform:scale(0.93)} }
    @keyframes flashIn{ 0%{opacity:1} 100%{opacity:0} }
    @keyframes danger { 0%,100%{box-shadow:none} 50%{box-shadow:0 0 24px rgba(239,68,68,0.35)} }
    @keyframes floatUp{ 0%{opacity:1;transform:translateY(0)} 100%{opacity:0;transform:translateY(-44px)} }
    @keyframes slideUp{ from{transform:translateY(14px);opacity:0} to{transform:translateY(0);opacity:1} }
    * { box-sizing:border-box; }
    *:not(button):not(span) { transition: background 0.25s ease, border-color 0.25s ease, color 0.2s ease, box-shadow 0.25s ease; }
    html,body { overscroll-behavior:none; -webkit-overflow-scrolling:touch; color-scheme:${theme}; transition: background 0.25s ease; }
    button { outline:none; }
  `;

  // ── shared: overlays ──────────────────────────────────────────────────
  const Overlays = () => (
    <>
      {phase === "idle" && (
        <Overlay T={T}>
          <div
            style={{
              fontSize: isMobile ? 24 : 32,
              fontWeight: 900,
              letterSpacing: 8,
              color: T.accent,
              textShadow: `0 0 20px ${T.accent}88`,
              marginBottom: 6,
            }}
          >
            TETRIX
          </div>
          <div
            style={{
              color: T.textDim,
              fontSize: 9,
              letterSpacing: 3,
              marginBottom: 24,
            }}
          >
            100 LEVELS · SCORE-BASED
          </div>
          <OBtn onClick={startGame} T={T}>
            START GAME
          </OBtn>
        </Overlay>
      )}
      {phase === "countdown" && (
        <Overlay T={T}>
          <div
            style={{
              fontSize: isMobile ? 56 : 80,
              fontWeight: 900,
              color: T.accent,
              textShadow: `0 0 40px ${T.accent}`,
              animation: "pulse 0.9s ease-in-out infinite",
            }}
          >
            {countdown}
          </div>
          <div
            style={{
              color: T.textDim,
              fontSize: 11,
              letterSpacing: 4,
              marginTop: 8,
            }}
          >
            GET READY
          </div>
        </Overlay>
      )}
      {phase === "paused" && (
        <Overlay T={T}>
          <div
            style={{
              fontSize: isMobile ? 20 : 26,
              fontWeight: 900,
              letterSpacing: 6,
              color: T.accent,
              marginBottom: 6,
            }}
          >
            PAUSED
          </div>
          <div
            style={{
              color: T.textMid,
              fontSize: 9,
              letterSpacing: 2,
              marginBottom: 22,
            }}
          >
            SCORE: {score.toLocaleString()} · LVL {level}
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 10,
              alignItems: "center",
            }}
          >
            <OBtn onClick={pauseGame} T={T}>
              ▶ RESUME
            </OBtn>
            <OBtn onClick={startGame} T={T} secondary small>
              ↺ RESTART
            </OBtn>
          </div>
        </Overlay>
      )}
      {phase === "gameover" && (
        <Overlay T={T}>
          <div
            style={{
              fontSize: isMobile ? 16 : 20,
              fontWeight: 900,
              letterSpacing: 4,
              color: T.danger,
              marginBottom: 4,
            }}
          >
            GAME OVER
          </div>
          <div
            style={{
              color: T.textDim,
              fontSize: 8,
              letterSpacing: 3,
              marginBottom: 4,
            }}
          >
            FINAL SCORE
          </div>
          <div
            style={{
              fontSize: isMobile ? 26 : 30,
              fontWeight: 900,
              color: T.accent,
              marginBottom: 2,
              textShadow: `0 0 14px ${T.accent}88`,
            }}
          >
            {score.toLocaleString()}
          </div>
          <div
            style={{
              color: T.textMid,
              fontSize: 9,
              letterSpacing: 2,
              marginBottom: 20,
            }}
          >
            LVL {level} · {lines} LINES · {fmt(totalTime)}
          </div>
          <OBtn onClick={startGame} T={T}>
            PLAY AGAIN
          </OBtn>
        </Overlay>
      )}
    </>
  );

  // ── shared: board element ─────────────────────────────────────────────
  const BoardEl = () => (
    <div style={{ position: "relative" }}>
      <BoardView board={board} piece={piece} gY={gY} T={T} cs={cs} />
      {flash && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 6,
            borderRadius: 6,
            background: T.flashColor,
            pointerEvents: "none",
            animation: "flashIn 0.2s ease forwards",
          }}
        />
      )}
      {floatPts && (
        <div
          key={floatPts.ts}
          style={{
            position: "absolute",
            top: 20,
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 8,
            pointerEvents: "none",
            color: T.accent,
            fontWeight: 900,
            fontSize: 22,
            textShadow: `0 0 10px ${T.accent}`,
            animation: "floatUp 1.2s ease forwards",
          }}
        >
          +{floatPts.pts}
        </div>
      )}
      <Overlays />
    </div>
  );

  // ════════════════════════════════════════════════
  // ── MOBILE LAYOUT ────────────────────────────────
  // ════════════════════════════════════════════════
  if (isMobile) {
    return (
      <div
        style={{
          height: "100dvh",
          background: T.bg,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          fontFamily: "'Orbitron','Courier New',monospace",
          userSelect: "none",
          touchAction: "none",
          overflow: "hidden",
          transition: "background 0.3s ease",
        }}
      >
        <style>{CSS}</style>

        {/* ── Mobile Header ── */}
        <div
          style={{
            width: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "10px 14px 6px",
            flexShrink: 0,
          }}
        >
          <div
            style={{
              fontSize: 14,
              fontWeight: 900,
              letterSpacing: 5,
              color: T.accent,
              textShadow: `0 0 14px ${T.accent}66`,
            }}
          >
            ✦ TETRIX
          </div>
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            {(phase === "playing" || phase === "paused") && (
              <IconBtn
                onClick={pauseGame}
                title={phase === "playing" ? "Pause" : "Resume"}
                T={T}
              >
                {phase === "playing" ? "⏸" : "▶"}
              </IconBtn>
            )}
            <ThemeToggle theme={theme} setTheme={setTheme} T={T} />
          </div>
        </div>

        {/* ── Mobile Stats Row ── */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr 1fr auto",
            gap: 6,
            width: boardPxW,
            marginBottom: 6,
            flexShrink: 0,
          }}
        >
          <StatCard
            label="SCORE"
            value={score.toLocaleString()}
            T={T}
            accent
            small
          />
          <StatCard label="LEVEL" value={level} T={T} small />
          <StatCard label="LINES" value={lines} T={T} small />
          {/* Next piece box */}
          <div
            style={{
              background: T.surface,
              border: `1px solid ${T.border}`,
              borderRadius: 8,
              padding: "5px 8px",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              minWidth: 48,
            }}
          >
            <div
              style={{
                fontSize: 6,
                letterSpacing: 2,
                color: T.textDim,
                marginBottom: 4,
                fontWeight: 700,
              }}
            >
              NEXT
            </div>
            <MiniPiece pieceKey={nextKey} cs={12} />
          </div>
        </div>

        {/* ── Alerts: combo / danger ── */}
        {(combo > 1 || danger) && (
          <div
            style={{
              display: "flex",
              gap: 6,
              marginBottom: 5,
              width: boardPxW,
              flexShrink: 0,
            }}
          >
            {combo > 1 && (
              <div
                style={{
                  background: T.accentBg,
                  border: `1px solid ${T.accent}44`,
                  borderRadius: 6,
                  padding: "3px 8px",
                  color: T.accent2,
                  fontSize: 8,
                  letterSpacing: 2,
                  fontWeight: 700,
                  animation: "pulse 0.5s ease-in-out infinite",
                  flex: 1,
                  textAlign: "center",
                }}
              >
                🔥 COMBO ×{combo}
              </div>
            )}
            {danger && (
              <div
                style={{
                  background: T.dangerBg,
                  border: `1px solid ${T.danger}55`,
                  borderRadius: 6,
                  padding: "3px 8px",
                  color: T.danger,
                  fontSize: 8,
                  letterSpacing: 2,
                  fontWeight: 700,
                  animation: "pulse 0.6s ease-in-out infinite",
                  flex: 1,
                  textAlign: "center",
                }}
              >
                ⚠ DANGER
              </div>
            )}
          </div>
        )}

        {/* ── Board ── */}
        <div style={{ flexShrink: 0 }}>
          <BoardEl />
        </div>

        {/* ── Touch Controls ── */}
        <div style={{ flexShrink: 0, paddingBottom: 6 }}>
          <TouchControls
            moveLeft={moveLeft}
            moveRight={moveRight}
            softDrop={softDrop}
            hardDrop={hardDrop}
            rotateCW={rotateCW}
            rotateCCW={rotateCCW}
            T={T}
            boardW={boardPxW}
          />
        </div>
      </div>
    );
  }

  // ════════════════════════════════════════════════
  // ── DESKTOP LAYOUT (unchanged) ───────────────────
  // ════════════════════════════════════════════════
  return (
    <div
      style={{
        minHeight: "100vh",
        background: T.bg,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: "'Orbitron','Courier New',monospace",
        userSelect: "none",
        transition: "background 0.3s ease",
        padding: "12px 0",
      }}
    >
      <style>{CSS}</style>

      {/* Top bar */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          width: "100%",
          maxWidth: 750,
          padding: "0 12px 10px",
          animation: "slideUp 0.4s ease",
        }}
      >
        <div
          style={{
            fontSize: 17,
            fontWeight: 900,
            letterSpacing: 6,
            color: T.accent,
            textShadow: `0 0 14px ${T.accent}66`,
          }}
        >
          ✦ TETRIX
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          {(phase === "playing" || phase === "paused") && (
            <IconBtn
              onClick={pauseGame}
              title={phase === "playing" ? "Pause (P)" : "Resume (P)"}
              T={T}
            >
              {phase === "playing" ? "⏸" : "▶"}
            </IconBtn>
          )}
          <ThemeToggle theme={theme} setTheme={setTheme} T={T} />
        </div>
      </div>

      {/* Game layout */}
      <div
        style={{
          display: "flex",
          gap: 14,
          alignItems: "flex-start",
          animation: "slideUp 0.5s ease",
        }}
      >
        {/* LEFT */}
        <div
          style={{
            width: W,
            display: "flex",
            flexDirection: "column",
            gap: 10,
          }}
        >
          <StatCard label="SCORE" value={score.toLocaleString()} T={T} accent />
          <StatCard label="BEST" value={highScore.toLocaleString()} T={T} />
          <StatCard label="LINES" value={lines} T={T} />
          <StatCard label="TIME" value={fmt(totalTime)} T={T} />
          {combo > 1 && (
            <div
              style={{
                background: T.accentBg,
                border: `1px solid ${T.accent}44`,
                borderRadius: 8,
                padding: "8px 12px",
                color: T.accent2,
                fontSize: 11,
                letterSpacing: 2,
                textAlign: "center",
                fontWeight: 700,
                animation: "pulse 0.5s ease-in-out infinite",
              }}
            >
              🔥 COMBO ×{combo}
            </div>
          )}
          <div
            style={{
              background: T.surface,
              border: `1px solid ${T.border}`,
              borderRadius: 8,
              padding: "10px 12px",
              color: T.textDim,
              fontSize: 8.5,
              lineHeight: 2,
              letterSpacing: 1,
            }}
          >
            <div
              style={{
                color: T.accent,
                fontSize: 8,
                marginBottom: 4,
                letterSpacing: 2,
                fontWeight: 700,
              }}
            >
              CONTROLS
            </div>
            {[
              ["← → / A D", "Move"],
              ["↑ W X", "Rotate CW"],
              ["Z", "Rotate CCW"],
              ["↓ S", "Soft Drop"],
              ["SPACE", "Hard Drop"],
              ["P / ESC", "Pause"],
            ].map(([k, v]) => (
              <div
                key={k}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 6,
                }}
              >
                <span style={{ color: T.text, fontWeight: 600 }}>{k}</span>
                <span>{v}</span>
              </div>
            ))}
          </div>
        </div>

        {/* BOARD */}
        <BoardEl />

        {/* RIGHT */}
        <div
          style={{
            width: W,
            display: "flex",
            flexDirection: "column",
            gap: 10,
          }}
        >
          <div
            style={{
              background: T.levelCard,
              border: `1.5px solid ${danger ? T.danger + "66" : T.accent + "44"}`,
              borderRadius: 8,
              padding: "12px 14px",
              animation: danger ? "danger 0.8s ease-in-out infinite" : "none",
              transition: "border-color 0.3s",
            }}
          >
            <div
              style={{
                fontSize: 8,
                letterSpacing: 3,
                color: T.textDim,
                marginBottom: 2,
              }}
            >
              LEVEL
            </div>
            <div
              style={{
                fontSize: 42,
                fontWeight: 900,
                lineHeight: 1,
                color: danger ? T.danger : T.accent,
                textShadow: `0 0 14px ${danger ? T.danger : T.accent}66`,
                transition: "color 0.3s",
              }}
            >
              {level}
            </div>
            <div style={{ color: T.textDim, fontSize: 8, marginTop: 4 }}>
              / 100
            </div>
            <div
              style={{
                marginTop: 10,
                height: 4,
                background: T.border,
                borderRadius: 2,
              }}
            >
              <div
                style={{
                  height: "100%",
                  borderRadius: 2,
                  width: `${levelPct}%`,
                  background: `linear-gradient(90deg,${T.accent},${T.accent2})`,
                  transition: "width 0.3s ease",
                  boxShadow: `0 0 6px ${T.accent}88`,
                }}
              />
            </div>
            <div style={{ color: T.textDim, fontSize: 8, marginTop: 4 }}>
              {100 - levelPct} pts to next level
            </div>
          </div>

          <div
            style={{
              background: T.surface,
              border: `1px solid ${T.border}`,
              borderRadius: 8,
              padding: "12px 14px",
            }}
          >
            <div
              style={{
                fontSize: 8,
                letterSpacing: 3,
                color: T.textDim,
                marginBottom: 10,
              }}
            >
              NEXT PIECE
            </div>
            <div style={{ display: "flex", justifyContent: "center" }}>
              <MiniPiece pieceKey={nextKey} cs={20} />
            </div>
          </div>

          <div
            style={{
              background: T.surface,
              border: `1px solid ${T.border}`,
              borderRadius: 8,
              padding: "10px 14px",
            }}
          >
            <div
              style={{
                fontSize: 8,
                letterSpacing: 3,
                color: T.textDim,
                marginBottom: 8,
              }}
            >
              SPEED
            </div>
            <div style={{ height: 4, background: T.border, borderRadius: 2 }}>
              <div
                style={{
                  height: "100%",
                  borderRadius: 2,
                  width: `${((level - 1) / 99) * 100}%`,
                  background: "linear-gradient(90deg,#22c55e,#ef4444)",
                  transition: "width 0.5s ease",
                }}
              />
            </div>
            <div style={{ color: T.textDim, fontSize: 8, marginTop: 4 }}>
              {Math.round(levelSpeed(level))}ms / drop
            </div>
          </div>

          {danger && (
            <div
              style={{
                background: T.dangerBg,
                border: `1px solid ${T.danger}55`,
                borderRadius: 8,
                padding: "8px 14px",
                color: T.danger,
                fontSize: 10,
                letterSpacing: 3,
                textAlign: "center",
                fontWeight: 700,
                animation: "pulse 0.6s ease-in-out infinite",
              }}
            >
              ⚠ DANGER
            </div>
          )}

          <div
            style={{
              background: T.surface,
              border: `1px solid ${T.border}`,
              borderRadius: 8,
              padding: "10px 12px",
              color: T.textDim,
              fontSize: 8.5,
              lineHeight: 2,
              letterSpacing: 1,
            }}
          >
            <div
              style={{
                color: T.accent,
                fontSize: 8,
                marginBottom: 4,
                letterSpacing: 2,
                fontWeight: 700,
              }}
            >
              SCORING
            </div>
            {[
              ["1 LINE", "100 pts"],
              ["2 LINES", "300 pts"],
              ["3 LINES", "500 pts"],
              ["TETRIS", "800 pts"],
              ["COMBO ×N", "+50 pts"],
              ["100 pts", "= 1 level"],
            ].map(([k, v]) => (
              <div
                key={k}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 4,
                }}
              >
                <span>{k}</span>
                <span style={{ color: T.text, fontWeight: 600 }}>{v}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
