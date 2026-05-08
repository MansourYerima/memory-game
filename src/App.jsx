import { useState, useEffect, useCallback } from 'react'

const EMOJIS = ['🦊','🐬','🌙','⚡','🍄','🔥','🎯','💎','🌺','🦋','🎸','🚀','🌊','🍀','🎭','🐉']

function shuffle(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function createCards(count = 8) {
  const selected = EMOJIS.slice(0, count)
  const pairs = [...selected, ...selected].map((emoji, i) => ({
    id: i,
    emoji,
    flipped: false,
    matched: false,
  }))
  return shuffle(pairs)
}

function useMemoryGame(pairCount = 8) {
  const [cards, setCards] = useState(() => createCards(pairCount))
  const [selected, setSelected] = useState([])
  const [currentPlayer, setCurrentPlayer] = useState(0)
  const [scores, setScores] = useState([0, 0])
  const [locked, setLocked] = useState(false)
  const [lastResult, setLastResult] = useState(null) // 'match' | 'miss'
  const [gameOver, setGameOver] = useState(false)
  const [names, setNames] = useState(['Joueur 1', 'Joueur 2'])

  const totalPairs = pairCount
  const matchedCount = cards.filter(c => c.matched).length / 2

  useEffect(() => {
    if (matchedCount === totalPairs && totalPairs > 0) {
      setGameOver(true)
    }
  }, [matchedCount, totalPairs])

  const flip = useCallback((id) => {
    if (locked) return
    const card = cards.find(c => c.id === id)
    if (!card || card.flipped || card.matched) return
    if (selected.length === 1 && selected[0].id === id) return

    const newSelected = [...selected, card]
    setCards(prev => prev.map(c => c.id === id ? { ...c, flipped: true } : c))

    if (newSelected.length === 2) {
      setLocked(true)
      const [a, b] = newSelected
      if (a.emoji === b.emoji) {
        setLastResult('match')
        setTimeout(() => {
          setCards(prev => prev.map(c =>
            c.id === a.id || c.id === b.id ? { ...c, matched: true, flipped: true } : c
          ))
          setScores(prev => {
            const s = [...prev]
            s[currentPlayer]++
            return s
          })
          setSelected([])
          setLocked(false)
          setLastResult(null)
        }, 600)
      } else {
        setLastResult('miss')
        setTimeout(() => {
          setCards(prev => prev.map(c =>
            c.id === a.id || c.id === b.id ? { ...c, flipped: false } : c
          ))
          setSelected([])
          setCurrentPlayer(p => 1 - p)
          setLocked(false)
          setLastResult(null)
        }, 1000)
      }
      setSelected([])
    } else {
      setSelected(newSelected)
    }
  }, [cards, selected, locked, currentPlayer])

  const restart = useCallback(() => {
    setCards(createCards(pairCount))
    setSelected([])
    setCurrentPlayer(0)
    setScores([0, 0])
    setLocked(false)
    setLastResult(null)
    setGameOver(false)
  }, [pairCount])

  return { cards, currentPlayer, scores, flip, restart, gameOver, lastResult, names, setNames, totalPairs, matchedCount }
}

function Card({ card, onClick }) {
  return (
    <div
      className={`card-container ${card.flipped || card.matched ? 'is-flipped' : ''} ${card.matched ? 'is-matched' : ''}`}
      onClick={() => onClick(card.id)}
      role="button"
      aria-label={card.flipped || card.matched ? `Carte ${card.emoji}` : 'Carte cachée'}
    >
      <div className="card-inner">
        <div className="card-back">
          <span className="card-back-icon">✦</span>
        </div>
        <div className="card-front">
          <span>{card.emoji}</span>
        </div>
      </div>
    </div>
  )
}

function ScoreBoard({ names, scores, currentPlayer, gameOver, lastResult }) {
  return (
    <div className="scoreboard">
      {[0, 1].map(i => (
        <div
          key={i}
          className={`player-card ${currentPlayer === i && !gameOver ? 'active' : ''} ${i === 0 ? 'p1' : 'p2'}`}
        >
          <div className="player-name">{names[i]}</div>
          <div className="player-score">{scores[i]}</div>
          <div className="player-label">paire{scores[i] !== 1 ? 's' : ''}</div>
          {currentPlayer === i && !gameOver && (
            <div className="turn-indicator">
              {lastResult === 'match' ? '✓ Encore !' : lastResult === 'miss' ? '✗' : '▶ À toi'}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

function GameOver({ scores, names, restart }) {
  const tie = scores[0] === scores[1]
  const winner = tie ? null : scores[0] > scores[1] ? 0 : 1
  return (
    <div className="game-over-overlay">
      <div className="game-over-card">
        <div className="game-over-trophy">🏆</div>
        {tie
          ? <h2>Égalité parfaite !</h2>
          : <h2>{names[winner]} gagne !</h2>
        }
        <div className="game-over-scores">
          {names.map((name, i) => (
            <div key={i} className={`go-score ${i === 0 ? 'p1' : 'p2'}`}>
              <span>{name}</span>
              <strong>{scores[i]}</strong>
            </div>
          ))}
        </div>
        <button className="btn-restart" onClick={restart}>Rejouer</button>
      </div>
    </div>
  )
}

export default function App() {
  const { cards, currentPlayer, scores, flip, restart, gameOver, lastResult, names, setNames, totalPairs, matchedCount } = useMemoryGame(8)
  const [editingNames, setEditingNames] = useState(false)

  return (
    <div className="app" style={{ position: 'relative', zIndex: 1 }}>
      <header className="header">
        <h1 className="title">MEMORY</h1>
        <div className="progress-bar-wrap">
          <div className="progress-bar" style={{ width: `${(matchedCount / totalPairs) * 100}%` }} />
        </div>
        <p className="subtitle">{matchedCount}/{totalPairs} paires trouvées</p>
      </header>

      <ScoreBoard
        names={names}
        scores={scores}
        currentPlayer={currentPlayer}
        gameOver={gameOver}
        lastResult={lastResult}
      />

      <main className="board">
        {cards.map(card => (
          <Card key={card.id} card={card} onClick={flip} />
        ))}
      </main>

      <div className="footer-actions">
        <button className="btn-secondary" onClick={restart}>↺ Nouvelle partie</button>
        <button className="btn-secondary" onClick={() => setEditingNames(true)}>✎ Noms</button>
      </div>

      {editingNames && (
        <div className="modal-overlay" onClick={() => setEditingNames(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h3>Noms des joueurs</h3>
            {[0, 1].map(i => (
              <div key={i} className={`name-field ${i === 0 ? 'p1' : 'p2'}`}>
                <label>Joueur {i + 1}</label>
                <input
                  value={names[i]}
                  onChange={e => {
                    const n = [...names]
                    n[i] = e.target.value
                    setNames(n)
                  }}
                  maxLength={16}
                />
              </div>
            ))}
            <button className="btn-primary" onClick={() => setEditingNames(false)}>OK</button>
          </div>
        </div>
      )}

      {gameOver && (
        <GameOver scores={scores} names={names} restart={restart} />
      )}

      <style>{`
        .app {
          min-height: 100vh;
          display: flex;
          flex-direction: column;
          align-items: center;
          padding: 2rem 1rem 3rem;
          gap: 1.5rem;
        }

        .header {
          text-align: center;
        }

        .title {
          font-family: 'Syne', sans-serif;
          font-weight: 800;
          font-size: clamp(2.5rem, 8vw, 4.5rem);
          letter-spacing: 0.3em;
          background: linear-gradient(135deg, #B5D4F4 0%, #f0ede8 50%, #F5C4B3 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
          line-height: 1;
          margin-bottom: 0.75rem;
        }

        .progress-bar-wrap {
          width: min(320px, 80vw);
          height: 3px;
          background: rgba(255,255,255,0.08);
          border-radius: 99px;
          overflow: hidden;
          margin: 0 auto 0.4rem;
        }

        .progress-bar {
          height: 100%;
          background: linear-gradient(90deg, var(--p1-mid), var(--p2-mid));
          border-radius: 99px;
          transition: width 0.5s ease;
        }

        .subtitle {
          font-family: 'Space Mono', monospace;
          font-size: 0.75rem;
          color: var(--text-muted);
          letter-spacing: 0.1em;
        }

        .scoreboard {
          display: flex;
          gap: 1rem;
          width: 100%;
          max-width: 560px;
        }

        .player-card {
          flex: 1;
          border-radius: var(--radius);
          padding: 1rem 1.25rem;
          border: 1px solid var(--border);
          background: var(--surface);
          position: relative;
          transition: border-color 0.3s, box-shadow 0.3s;
        }

        .player-card.p1.active {
          border-color: rgba(55,138,221,0.5);
          box-shadow: 0 0 20px rgba(55,138,221,0.12);
        }

        .player-card.p2.active {
          border-color: rgba(216,90,48,0.5);
          box-shadow: 0 0 20px rgba(216,90,48,0.12);
        }

        .player-name {
          font-size: 0.8rem;
          font-weight: 600;
          letter-spacing: 0.05em;
          text-transform: uppercase;
          color: var(--text-muted);
          margin-bottom: 0.25rem;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .player-card.p1.active .player-name { color: var(--p1-mid); }
        .player-card.p2.active .player-name { color: var(--p2-mid); }

        .player-score {
          font-family: 'Space Mono', monospace;
          font-size: 2.5rem;
          font-weight: 700;
          line-height: 1;
        }

        .player-card.p1 .player-score { color: var(--p1-mid); }
        .player-card.p2 .player-score { color: var(--p2-mid); }

        .player-label {
          font-size: 0.7rem;
          color: var(--text-muted);
          letter-spacing: 0.05em;
        }

        .turn-indicator {
          position: absolute;
          top: 0.75rem;
          right: 0.75rem;
          font-size: 0.65rem;
          font-weight: 700;
          letter-spacing: 0.05em;
          text-transform: uppercase;
          padding: 0.2rem 0.5rem;
          border-radius: 4px;
          background: var(--surface2);
          color: var(--text-muted);
        }

        .board {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 0.75rem;
          width: 100%;
          max-width: 560px;
        }

        @media (max-width: 400px) {
          .board { grid-template-columns: repeat(4, 1fr); gap: 0.5rem; }
        }

        .card-container {
          aspect-ratio: 3/4;
          cursor: pointer;
          perspective: 800px;
          border-radius: 10px;
        }

        .card-container:hover:not(.is-flipped):not(.is-matched) .card-inner {
          transform: rotateY(8deg) scale(1.04);
        }

        .card-inner {
          width: 100%;
          height: 100%;
          position: relative;
          transform-style: preserve-3d;
          transition: transform 0.45s cubic-bezier(0.34, 1.56, 0.64, 1);
          border-radius: 10px;
        }

        .is-flipped .card-inner, .is-matched .card-inner {
          transform: rotateY(180deg);
        }

        .card-back, .card-front {
          position: absolute;
          inset: 0;
          backface-visibility: hidden;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          border: 1px solid var(--border);
        }

        .card-back {
          background: var(--card-back);
          background-image:
            repeating-linear-gradient(45deg, rgba(255,255,255,0.015) 0px, rgba(255,255,255,0.015) 1px, transparent 1px, transparent 8px),
            repeating-linear-gradient(-45deg, rgba(255,255,255,0.015) 0px, rgba(255,255,255,0.015) 1px, transparent 1px, transparent 8px);
        }

        .card-back-icon {
          font-size: 1.5rem;
          color: rgba(255,255,255,0.1);
          user-select: none;
        }

        .card-front {
          background: var(--surface2);
          transform: rotateY(180deg);
          font-size: clamp(1.5rem, 5vw, 2.5rem);
        }

        .is-matched .card-front {
          background: rgba(55, 138, 221, 0.08);
          border-color: rgba(55, 138, 221, 0.3);
        }

        .is-matched .card-inner {
          animation: matchPop 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
        }

        @keyframes matchPop {
          0%   { transform: rotateY(180deg) scale(1); }
          50%  { transform: rotateY(180deg) scale(1.12); }
          100% { transform: rotateY(180deg) scale(1); }
        }

        .footer-actions {
          display: flex;
          gap: 0.75rem;
        }

        .btn-secondary {
          background: var(--surface);
          color: var(--text-muted);
          border: 1px solid var(--border);
          border-radius: 8px;
          padding: 0.5rem 1rem;
          font-family: 'Syne', sans-serif;
          font-size: 0.8rem;
          font-weight: 600;
          cursor: pointer;
          letter-spacing: 0.03em;
          transition: all 0.2s;
        }

        .btn-secondary:hover {
          color: var(--text);
          border-color: rgba(255,255,255,0.2);
          background: var(--surface2);
        }

        .modal-overlay {
          position: fixed;
          inset: 0;
          background: rgba(0,0,0,0.6);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 100;
          backdrop-filter: blur(4px);
        }

        .modal {
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 16px;
          padding: 2rem;
          width: min(360px, 90vw);
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }

        .modal h3 {
          font-size: 1.1rem;
          font-weight: 800;
          letter-spacing: 0.05em;
          text-transform: uppercase;
          color: var(--text);
        }

        .name-field {
          display: flex;
          flex-direction: column;
          gap: 0.4rem;
        }

        .name-field label {
          font-size: 0.75rem;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }

        .name-field.p1 label { color: var(--p1-mid); }
        .name-field.p2 label { color: var(--p2-mid); }

        .name-field input {
          background: var(--surface2);
          border: 1px solid var(--border);
          border-radius: 8px;
          padding: 0.6rem 0.75rem;
          color: var(--text);
          font-family: 'Syne', sans-serif;
          font-size: 0.9rem;
          outline: none;
          transition: border-color 0.2s;
        }

        .name-field input:focus {
          border-color: rgba(255,255,255,0.25);
        }

        .btn-primary {
          margin-top: 0.5rem;
          background: rgba(255,255,255,0.06);
          color: var(--text);
          border: 1px solid rgba(255,255,255,0.12);
          border-radius: 8px;
          padding: 0.65rem 1.5rem;
          font-family: 'Syne', sans-serif;
          font-size: 0.9rem;
          font-weight: 700;
          cursor: pointer;
          letter-spacing: 0.05em;
          transition: all 0.2s;
          align-self: flex-end;
        }

        .btn-primary:hover {
          background: rgba(255,255,255,0.1);
        }

        .game-over-overlay {
          position: fixed;
          inset: 0;
          background: rgba(0,0,0,0.75);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 200;
          backdrop-filter: blur(8px);
          animation: fadeIn 0.4s ease;
        }

        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        .game-over-card {
          background: var(--surface);
          border: 1px solid rgba(255,255,255,0.12);
          border-radius: 20px;
          padding: 2.5rem 2rem;
          text-align: center;
          width: min(360px, 90vw);
          animation: slideUp 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
        }

        @keyframes slideUp {
          from { transform: translateY(40px) scale(0.9); opacity: 0; }
          to { transform: translateY(0) scale(1); opacity: 1; }
        }

        .game-over-trophy {
          font-size: 4rem;
          margin-bottom: 1rem;
          animation: bounceIn 0.6s 0.2s cubic-bezier(0.34, 1.56, 0.64, 1) both;
        }

        @keyframes bounceIn {
          from { transform: scale(0); }
          to { transform: scale(1); }
        }

        .game-over-card h2 {
          font-size: 1.6rem;
          font-weight: 800;
          margin-bottom: 1.5rem;
          letter-spacing: 0.02em;
        }

        .game-over-scores {
          display: flex;
          gap: 1rem;
          margin-bottom: 2rem;
        }

        .go-score {
          flex: 1;
          padding: 1rem;
          border-radius: 10px;
          border: 1px solid var(--border);
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0.25rem;
        }

        .go-score span {
          font-size: 0.75rem;
          color: var(--text-muted);
          text-transform: uppercase;
          letter-spacing: 0.05em;
          font-weight: 600;
        }

        .go-score strong {
          font-family: 'Space Mono', monospace;
          font-size: 2rem;
        }

        .go-score.p1 strong { color: var(--p1-mid); }
        .go-score.p2 strong { color: var(--p2-mid); }

        .btn-restart {
          background: linear-gradient(135deg, rgba(55,138,221,0.2), rgba(216,90,48,0.2));
          border: 1px solid rgba(255,255,255,0.15);
          color: var(--text);
          border-radius: 10px;
          padding: 0.75rem 2.5rem;
          font-family: 'Syne', sans-serif;
          font-size: 1rem;
          font-weight: 700;
          cursor: pointer;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          transition: all 0.2s;
        }

        .btn-restart:hover {
          background: linear-gradient(135deg, rgba(55,138,221,0.35), rgba(216,90,48,0.35));
          transform: scale(1.03);
        }
      `}</style>
    </div>
  )
}
