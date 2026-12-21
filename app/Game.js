"use client";

import { useEffect, useRef, useState } from "react";
import FloorMap from "./FloorMap";
import Scanner from "./Scanner";
import { GIFT_BOOTH, STOPS } from "./stops";
import { completeStop, getActivePlayer, markCollected, signOut, startPlayer } from "./storage";

const isDev = process.env.NODE_ENV === "development";

// `code` comes from a stall's link (/s/<code>); it is missing on the first page.
export default function Game({ code }) {
  const [ready, setReady] = useState(false);
  const [player, setPlayer] = useState(null);
  const [scanned, setScanned] = useState(code?.toLowerCase() ?? null);

  const refresh = () => setPlayer(getActivePlayer());

  // localStorage only exists in the browser, so read it after mount.
  useEffect(() => {
    refresh();
    setReady(true);
    // Each QR scan can open a new tab, so keep older tabs in step.
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, []);

  function openStall(stallCode) {
    // Update the link too, so a refresh keeps the question open.
    window.history.replaceState(null, "", `/s/${stallCode}`);
    setScanned(stallCode);
  }

  function changePlayer() {
    signOut();
    window.history.replaceState(null, "", "/");
    setScanned(null);
    refresh();
  }

  const scannedStop = STOPS.find((s) => s.code === scanned);
  const unknownCode = Boolean(scanned) && !scannedStop;

  function renderScreen() {
    if (!player) return <StartScreen onStart={refresh} />;
    if (player.code) {
      return (
        <GiftScreen
          player={player}
          onCollected={() => {
            markCollected(player.id);
            refresh();
          }}
          onNextPlayer={changePlayer}
        />
      );
    }

    const next = STOPS.find((s) => !player.done.includes(s.id));
    const isFirst = player.done.length === 0;
    // The first question opens straight after the ID; later ones need a scan.
    if (scannedStop === next || (isFirst && !scanned)) {
      return (
        <QuestionScreen
          key={next.id}
          stop={next}
          number={player.done.length + 1}
          onCorrect={() => {
            completeStop(player.id, next.id, STOPS.length);
            refresh();
          }}
        />
      );
    }
    return (
      <LocationScreen
        done={player.done}
        next={next}
        wrongStall={scannedStop && !player.done.includes(scannedStop.id) ? scannedStop : null}
        onScan={openStall}
      />
    );
  }

  return (
    <main className="app">
      <header className="top">
        <span className="brand">Treasure Hunt</span>
        {player && !player.code && (
          <button className="link" onClick={changePlayer}>
            ID {player.id} (Not you?)
          </button>
        )}
      </header>
      {ready && player && <Progress count={player.done.length} />}
      {ready && unknownCode && !player?.code && (
        <p className="notice" role="alert">
          QR code not recognised. Please scan it again.
        </p>
      )}
      {ready && renderScreen()}
    </main>
  );
}

function Progress({ count }) {
  return (
    <div className="progress" role="img" aria-label={`${count} of ${STOPS.length} stalls complete`}>
      {STOPS.map((s, i) => (
        <span key={s.id} className={i < count ? "filled" : ""} />
      ))}
    </div>
  );
}

function StartScreen({ onStart }) {
  const [id, setId] = useState("");
  const [error, setError] = useState(null);

  function submit(e) {
    e.preventDefault();
    const problem = startPlayer(id);
    setError(problem);
    if (!problem) onStart();
  }

  return (
    <section className="screen">
      <h1>Find all {STOPS.length} stalls. Win a gift.</h1>
      <ol className="how">
        <li>Answer the question at each stall.</li>
        <li>Follow the map to the next one and scan its QR code.</li>
        <li>Finish all {STOPS.length} and collect your gift at the {GIFT_BOOTH.name}.</li>
      </ol>
      <form onSubmit={submit} noValidate>
        <label htmlFor="player-id">Your ID number</label>
        <input
          id="player-id"
          inputMode="numeric"
          autoComplete="off"
          maxLength={6}
          placeholder="12345"
          value={id}
          onChange={(e) => {
            setId(e.target.value);
            setError(null);
          }}
          aria-invalid={Boolean(error)}
          aria-describedby="id-error"
        />
        <p id="id-error" className="error" role="alert">
          {error}
        </p>
        <button className="primary">Start the hunt</button>
      </form>
    </section>
  );
}

function QuestionScreen({ stop, number, onCorrect }) {
  const [wrong, setWrong] = useState([]);
  const [solved, setSolved] = useState(false);
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  function choose(i) {
    if (solved) return;
    if (i !== stop.answer) {
      setWrong([...wrong, i]);
      return;
    }
    setSolved(true);
    timer.current = setTimeout(onCorrect, 900); // let the green tick show first
  }

  return (
    <section className="screen">
      <p className="step">
        {stop.name}, question {number} of {STOPS.length}
      </p>
      <h1>{stop.question}</h1>
      <div className="options">
        {stop.options.map((text, i) => {
          const state = wrong.includes(i) ? "wrong" : solved && i === stop.answer ? "right" : "";
          return (
            <button
              key={text}
              className={`option ${state}`}
              disabled={state === "wrong"}
              onClick={() => choose(i)}
            >
              <span className="letter">
                {state === "wrong" ? "✕" : state === "right" ? "✓" : "ABCD"[i]}
              </span>
              {text}
            </button>
          );
        })}
      </div>
      <p className={solved ? "feedback good" : "feedback"} role="status">
        {solved ? "Correct! Well done." : wrong.length > 0 ? "Not quite. Try another answer." : ""}
      </p>
    </section>
  );
}

function LocationScreen({ done, next, wrongStall, onScan }) {
  const [scanning, setScanning] = useState(false);
  const from = wrongStall || STOPS.find((s) => s.id === done[done.length - 1]);
  return (
    <section className="screen">
      {wrongStall && <p className="notice">{wrongStall.name} comes later in the hunt.</p>}
      {!wrongStall && done.length > 0 && <p className="step">{done.length} of {STOPS.length} complete</p>}
      <h1>Go to {next.name}</h1>
      <FloorMap done={done} from={from} to={next} />
      <p>Follow the route to {next.name}, then scan the QR code there.</p>
      <button className="primary" onClick={() => setScanning(true)}>
        Scan QR code
      </button>
      {scanning && (
        <Scanner target={next} onFound={onScan} onClose={() => setScanning(false)} />
      )}
      {isDev && (
        <button className="dev" onClick={() => onScan(next.code)}>
          Dev only: simulate scanning {next.name}
        </button>
      )}
    </section>
  );
}

function GiftScreen({ player, onCollected, onNextPlayer }) {
  const [confirming, setConfirming] = useState(false);

  if (player.collectedAt) {
    return (
      <section className="screen">
        <h1>Gift collected</h1>
        <p>
          ID {player.id} received a gift on {new Date(player.collectedAt).toLocaleString("en-GB")}.
          This code can’t be used again.
        </p>
        <div className="code used">{player.code}</div>
        <button className="primary" onClick={onNextPlayer}>
          Start a new player
        </button>
      </section>
    );
  }

  return (
    <>
      <div className="confetti" aria-hidden="true">
        {Array.from({ length: 18 }, (_, i) => (
          <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 9) * 0.18}s` }} />
        ))}
      </div>
      <section className="screen">
        <h1>Congratulations! You finished the hunt.</h1>
        <p>Show this code to the staff at the {GIFT_BOOTH.name} to get your gift.</p>
        <div className="code">{player.code}</div>
        <p className="step">Player ID {player.id}</p>
        <FloorMap done={player.done} from={STOPS[STOPS.length - 1]} to={GIFT_BOOTH} />
        <div className="staff">
          {confirming ? (
            <>
              <p>Staff: has the gift been handed over? This can’t be undone.</p>
              <div className="row">
                <button className="secondary" onClick={() => setConfirming(false)}>
                  Not yet
                </button>
                <button className="primary" onClick={onCollected}>
                  Yes, gift given
                </button>
              </div>
            </>
          ) : (
            <button className="secondary" onClick={() => setConfirming(true)}>
              Staff only: mark gift as given
            </button>
          )}
        </div>
      </section>
    </>
  );
}
