import { useEffect } from "react";
import { useStore } from "./store.js";
import Home from "./components/Home.js";
import Lobby from "./components/Lobby.js";
import Game from "./components/Game.js";
import GameOver from "./components/GameOver.js";

export default function App() {
  const appPhase = useStore((s) => s.appPhase);
  const errorMsg = useStore((s) => s.errorMsg);
  const resetError = useStore((s) => s.resetError);
  const tryReconnect = useStore((s) => s.tryReconnect);

  useEffect(() => {
    tryReconnect();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4">
      {errorMsg && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-red-600 text-white px-6 py-3 rounded-lg shadow-lg flex items-center gap-3">
          <span>{errorMsg}</span>
          <button onClick={resetError} className="text-white/70 hover:text-white text-lg leading-none">×</button>
        </div>
      )}

      {appPhase === "home" && <Home />}
      {appPhase === "lobby" && <Lobby />}
      {appPhase === "game" && <Game />}
      {appPhase === "game_over" && <GameOver />}
    </div>
  );
}
