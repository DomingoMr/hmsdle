import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import rawDataset from './data/hsm-characters.json';
import rawMelodies from './data/hsm-songs.json';
import { GuessBoard } from './components/GuessBoard';
import { SearchCombobox } from './components/SearchCombobox';
import { Home, ModeButton } from './components/Home';
import { EmojiDisplay } from './components/EmojiDisplay';
import { SilhouetteDisplay } from './components/SilhouetteDisplay';
import { SongDisplay } from './components/SongDisplay';
import { ReportModal } from './components/ReportModal';
import { getDailyCharacter, getDailyEmojiCharacter, getDailySilhouetteCharacter, getDailySong, getGameDateString } from './lib/game';
import { calculateScore, GameMode } from './lib/ranking';
import { RankingSection } from './components/RankingSection';
import { RankingModal } from './components/RankingModal';
import { normalizeCharacters } from './lib/normalize';
import type { DisneyCharacter, DisneyMelody, RawDataset } from './types';

const CLASSIC_STORAGE_KEY = 'hsm-daily-state-v1';
const EMOJI_STORAGE_KEY = 'hsm-emoji-state-v1';
const SILHOUETTE_STORAGE_KEY = 'hsm-silhouette-state-v1';
const SONG_STORAGE_KEY = 'hsm-song-state-v1';
const USERNAME_STORAGE_KEY = 'hsm-username-v1';
const SCORES_STORAGE_KEY = 'hsm-scores-v1';
const PLAYERID_STORAGE_KEY = 'hsm-player-id-v1';

function formatDate(): string {
  return new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

type DailyStoredState = {
  date: string;
  guessIds: string[];
};

type SongStoredState = {
  date: string;
  guessedSongIds: string[];
  hasWon: boolean;
};

function loadStoredGuesses(characters: DisneyCharacter[], storageKey: string): DisneyCharacter[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as DailyStoredState;
    if (parsed.date !== getGameDateString()) return [];
    return (parsed.guessIds ?? [])
      .map((id) => characters.find((c) => c.id === id))
      .filter(Boolean) as DisneyCharacter[];
  } catch {
    return [];
  }
}

function loadStoredSongState(): SongStoredState {
  if (typeof window === 'undefined') return { date: '', guessedSongIds: [], hasWon: false };
  try {
    const raw = localStorage.getItem(SONG_STORAGE_KEY);
    if (!raw) return { date: getGameDateString(), guessedSongIds: [], hasWon: false };
    const parsed = JSON.parse(raw) as SongStoredState;
    if (parsed.date !== getGameDateString()) return { date: getGameDateString(), guessedSongIds: [], hasWon: false };
    return parsed;
  } catch {
    return { date: getGameDateString(), guessedSongIds: [], hasWon: false };
  }
}

type ViewType = 'home' | 'classic' | 'emoji' | 'silhouette' | 'song';
const VALID_VIEWS: ViewType[] = ['classic', 'emoji', 'silhouette', 'song'];

const MODE_SEQUENCE: { id: ViewType; name: string; icon: string | React.ReactNode; subtitle: string }[] = [
  { id: 'classic', name: 'Classic', icon: '🐾', subtitle: 'Get clues with every try' },
  { id: 'emoji', name: 'Emoji', icon: '🏀', subtitle: 'Guess with a set of emojis' },
  { id: 'silhouette', name: 'Silhouette', icon: '🎭', subtitle: 'Whose silhouette is this?' },
  { id: 'song', name: 'Song', icon: '🎤', subtitle: 'Guess the song!' },
  {
    id: 'ouag' as any,
    name: 'Once Upon A Guess',
    icon: <img src="/icon_ouag.png" alt="Once Upon A Guess" style={{ width: '80%', height: '80%', objectFit: 'contain', filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))' }} />,
    subtitle: 'Try our Disney Classic guessing game!',
  },
  { id: 'home', name: 'X', icon: '❓', subtitle: 'Coming soon!' }, // 'home' or a future view
];

export default function App() {
  const [gameDate, setGameDate] = useState(() => getGameDateString());
  const [view, setView] = useState<ViewType>(() => {
    if (typeof window === 'undefined') return 'home';
    const hash = window.location.hash.replace('#', '') as ViewType;
    if (VALID_VIEWS.includes(hash)) return hash;
    return 'home';
  });

  useEffect(() => {
    const onHashChange = () => {
      const hash = window.location.hash.replace('#', '') as ViewType;
      if (VALID_VIEWS.includes(hash)) {
        setView(hash);
      } else {
        setView('home');
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigateTo = (newView: ViewType) => {
    if (newView === 'home') {
      window.history.pushState(null, '', window.location.pathname);
    } else {
      window.location.hash = newView;
    }
    setView(newView);
  };

  const dataset = rawDataset as RawDataset;
  const characters = useMemo(() => normalizeCharacters(dataset), [dataset]);
  const melodies = rawMelodies as DisneyMelody[];

  const classicSecret = useMemo(() => getDailyCharacter(characters), [characters, gameDate]);
  const emojiSecret = useMemo(() => getDailyEmojiCharacter(characters), [characters, gameDate]);
  const silhouetteSecret = useMemo(() => getDailySilhouetteCharacter(characters), [characters, gameDate]);
  const songSecret = useMemo(() => getDailySong(melodies), [melodies, gameDate]);

  const [classicGuesses, setClassicGuesses] = useState<DisneyCharacter[]>(() => loadStoredGuesses(characters, CLASSIC_STORAGE_KEY));
  const [emojiGuesses, setEmojiGuesses] = useState<DisneyCharacter[]>(() => loadStoredGuesses(characters, EMOJI_STORAGE_KEY));
  const [silhouetteGuesses, setSilhouetteGuesses] = useState<DisneyCharacter[]>(() => loadStoredGuesses(characters, SILHOUETTE_STORAGE_KEY));

  const initSongState = loadStoredSongState();
  const [songGuessedIds, setSongGuessedIds] = useState<string[]>(initSongState.guessedSongIds);
  const [songHasWon, setSongHasWon] = useState<boolean>(initSongState.hasWon);
  const [songHintRevealed, setSongHintRevealed] = useState(false);

  // Derive full song objects from IDs
  const songGuessedSongs = useMemo(
    () => songGuessedIds.map((id) => melodies.find((m) => m.id === id)).filter(Boolean) as DisneyMelody[],
    [songGuessedIds, melodies],
  );

  const [userName, setUserName] = useState<string | null>(() => localStorage.getItem(USERNAME_STORAGE_KEY));
  const [playerId] = useState<string>(() => {
    if (typeof window === 'undefined') return 'mock-id';
    let id = localStorage.getItem(PLAYERID_STORAGE_KEY);
    if (!id) {
      id = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2, 15);
      localStorage.setItem(PLAYERID_STORAGE_KEY, id);
    }
    return id;
  });
  const [dailyScores, setDailyScores] = useState<Record<string, number>>(() => {
    const raw = localStorage.getItem(SCORES_STORAGE_KEY);
    if (!raw) return {};
    try {
      const parsed = JSON.parse(raw);
      if (parsed.date !== getGameDateString()) return {};
      return parsed.scores || {};
    } catch { return {}; }
  });
  const [isRankingOpen, setIsRankingOpen] = useState(false);

  useEffect(() => {
    const refreshDate = () => {
      const currentDate = getGameDateString();
      setGameDate((prevDate) => (prevDate === currentDate ? prevDate : currentDate));
    };

    const timer = window.setInterval(refreshDate, 60_000);
    window.addEventListener('focus', refreshDate);
    document.addEventListener('visibilitychange', refreshDate);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', refreshDate);
      document.removeEventListener('visibilitychange', refreshDate);
    };
  }, []);

  useEffect(() => {
    setClassicGuesses(loadStoredGuesses(characters, CLASSIC_STORAGE_KEY));
    setEmojiGuesses(loadStoredGuesses(characters, EMOJI_STORAGE_KEY));
    setSilhouetteGuesses(loadStoredGuesses(characters, SILHOUETTE_STORAGE_KEY));

    const nextSongState = loadStoredSongState();
    setSongGuessedIds(nextSongState.guessedSongIds);
    setSongHasWon(nextSongState.hasWon);
    setSongHintRevealed(false);
    setHintRevealed(false);
    setStatus('');

    const rawScores = localStorage.getItem(SCORES_STORAGE_KEY);
    if (!rawScores) {
      setDailyScores({});
      return;
    }
    try {
      const parsed = JSON.parse(rawScores);
      setDailyScores(parsed.date === gameDate ? parsed.scores || {} : {});
    } catch {
      setDailyScores({});
    }
  }, [characters, gameDate]);

  const isEmojiMode = view === 'emoji';
  const isSilhouetteMode = view === 'silhouette';
  const isSongMode = view === 'song';

  const secret = isEmojiMode ? emojiSecret : (isSilhouetteMode ? silhouetteSecret : classicSecret);
  const guesses = isEmojiMode ? emojiGuesses : (isSilhouetteMode ? silhouetteGuesses : classicGuesses);
  const setGuesses = isEmojiMode ? setEmojiGuesses : (isSilhouetteMode ? setSilhouetteGuesses : setClassicGuesses);

  const [status, setStatus] = useState('');
  const [hintRevealed, setHintRevealed] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isReportOpen, setIsReportOpen] = useState(false);
  const nextModeRef = useRef<HTMLDivElement>(null);

  const guessedIds = useMemo(() => new Set(guesses.map((g) => g.id)), [guesses]);
  const hasWon = guesses.some((g) => g.id === secret.id);

  // Sync Classic Guesses to Storage
  useEffect(() => {
    localStorage.setItem(CLASSIC_STORAGE_KEY, JSON.stringify({
      date: gameDate,
      guessIds: classicGuesses.map((g) => g.id),
    }));
  }, [classicGuesses, gameDate]);

  // Sync Emoji Guesses to Storage
  useEffect(() => {
    localStorage.setItem(EMOJI_STORAGE_KEY, JSON.stringify({
      date: gameDate,
      guessIds: emojiGuesses.map((g) => g.id),
    }));
  }, [emojiGuesses, gameDate]);

  // Sync Silhouette Guesses to Storage
  useEffect(() => {
    localStorage.setItem(SILHOUETTE_STORAGE_KEY, JSON.stringify({
      date: gameDate,
      guessIds: silhouetteGuesses.map((g) => g.id),
    }));
  }, [silhouetteGuesses, gameDate]);

  // Sync Song state to Storage
  useEffect(() => {
    localStorage.setItem(SONG_STORAGE_KEY, JSON.stringify({
      date: gameDate,
      guessedSongIds: songGuessedIds,
      hasWon: songHasWon,
    }));
  }, [songGuessedIds, songHasWon, gameDate]);

  // Sync Scores to Storage
  useEffect(() => {
    localStorage.setItem(SCORES_STORAGE_KEY, JSON.stringify({
      date: gameDate,
      scores: dailyScores,
    }));
  }, [dailyScores, gameDate]);

  // Sync Username
  useEffect(() => {
    if (userName) localStorage.setItem(USERNAME_STORAGE_KEY, userName);
  }, [userName]);

  useEffect(() => {
    if (hasWon) {
      setStatus(`We're All In This Together! You found ${secret.name} in ${guesses.length} guess${guesses.length === 1 ? '' : 'es'}!`);
      // Auto-scroll to next mode button with more delay for smoothness
      setTimeout(() => {
        nextModeRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 3000);
    } else {
      setStatus('');
    }
  }, [hasWon, secret.name, guesses.length, view]);

  useEffect(() => {
    if (songHasWon) {
      // Auto-scroll to next mode button for song mode with more delay
      setTimeout(() => {
        nextModeRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 3000);
    }
  }, [songHasWon]);

  function handleSongGuess(song: DisneyMelody) {
    if (songHasWon || songGuessedIds.includes(song.id)) return;
    const nextIds = [...songGuessedIds, song.id];
    setSongGuessedIds(nextIds);
    if (song.id === songSecret.id) {
      setSongHasWon(true);
      if (!dailyScores['song']) {
        setDailyScores(prev => ({ ...prev, song: calculateScore(nextIds.length) }));
      }
    }
  }

  function handleGuess(character: DisneyCharacter) {
    if (hasWon || guessedIds.has(character.id)) return;
    const nextGuesses = [...guesses, character];
    setGuesses(nextGuesses);
    if (character.id === secret.id) {
      const modeKey = isEmojiMode ? 'emoji' : (isSilhouetteMode ? 'silhouette' : 'classic');
      if (!dailyScores[modeKey]) {
        setDailyScores(prev => ({ ...prev, [modeKey]: calculateScore(nextGuesses.length) }));
      }
    }
  }

  const getModeLabel = () => {
    if (isEmojiMode) return 'Emoji';
    if (isSilhouetteMode) return 'Silhouette';
    if (isSongMode) return 'Song';
    return 'Classic';
  };

  const characterHint = useMemo(() => {
    const checks: Array<{ label: string; solved: boolean; value: string }> = [
      { label: 'Role', solved: guesses.some((g) => g.role === secret.role), value: secret.role },
      { label: 'Status', solved: guesses.some((g) => g.status === secret.status), value: secret.status },
      { label: 'Gender', solved: guesses.some((g) => g.gender === secret.gender), value: secret.gender },
      { label: 'Team', solved: guesses.some((g) => g.team === secret.team), value: secret.team },
      { label: 'Height', solved: guesses.some((g) => g.height === secret.height), value: secret.height },
      {
        label: 'Movies',
        solved: guesses.some((g) => g.movies.length === secret.movies.length),
        value: `${secret.movies.length}`,
      },
    ];
    const pending = checks.find((item) => !item.solved);
    if (pending) return pending;
    return { label: 'Specialty', solved: false, value: secret.specialty };
  }, [guesses, secret]);

  const songHint = useMemo(() => {
    const title = songSecret.metadata.titles.en_US.trim().toLowerCase();
    const clues = songSecret.gameplay?.text_clues ?? [];
    const masked = clues.find((clue) => clue.trim().toLowerCase() !== title && clue.includes('_'));
    if (masked) return masked;
    const nonTitle = clues.find((clue) => clue.trim().toLowerCase() !== title);
    return nonTitle ?? clues[0] ?? 'No clue available.';
  }, [songSecret]);

  return (
    <div className="page-shell">
      <div className="page-overlay" aria-hidden="true" />

      {view === 'home' ? (
        <Home
          onSelectMode={(mode) => navigateTo(mode)}
          onOpenReport={() => setIsReportOpen(true)}
          onOpenRanking={() => setIsRankingOpen(true)}
        />
      ) : (
        <main className="game-stage">
          <header className="game-topbar">
            <div className="game-back-wrap">
              <button className="new-game-button" type="button" onClick={() => navigateTo('home')}>
                🐾 East High
              </button>
            </div>
            <div className="game-title-wrap">
              <div className="game-title">
                <img src="/logo.png" alt="Hsmdle - The daily High School Musical guessing challenge" className="game-logo" />
              </div>
            </div>
            <div className="game-report-wrap" style={{ gridColumn: 3, justifySelf: 'end', alignSelf: 'start' }}>
              <button
                className="glow-icon-btn"
                onClick={() => setIsReportOpen(true)}
                aria-label="Report Bug"
                data-tooltip="Report Bug"
              >
                <span>📩</span>
              </button>
              <button
                className="glow-icon-btn"
                onClick={() => setIsRankingOpen(true)}
                aria-label="Ranking"
                data-tooltip="Ranking"
              >
                <span>🏆</span>
              </button>
              <a
                href="https://ko-fi.com/yensid"
                target="_blank"
                rel="noopener noreferrer"
                className="glow-icon-btn"
                aria-label="Support us"
                data-tooltip="Support us"
              >
                <span>☕</span>
              </a>
            </div>
          </header>

          {isSongMode ? (
            <section className="game-panel">
              <SongDisplay
                secret={songSecret}
                guessedSongIds={songGuessedIds}
                guessedSongs={songGuessedSongs}
                onGuess={handleSongGuess}
                hasWon={songHasWon}
                hintRevealed={songHintRevealed}
                onHintReveal={() => setSongHintRevealed(true)}
              />


              {songHasWon && (
                <div className="next-mode-section" ref={nextModeRef} style={{ width: '100%', marginTop: '40px', display: 'flex', flexDirection: 'column', gap: '16px', alignItems: 'center', paddingBottom: '40px' }}>
                  {songHasWon && (
                    <RankingSection
                      mode="song"
                      score={dailyScores['song'] || 0}
                      savedName={userName}
                      onSaveName={setUserName}
                      playerId={playerId}
                      allScores={dailyScores}
                    />
                  )}
                  <h3 style={{ color: 'var(--blue-200)', fontSize: '0.9rem', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Next Challenge</h3>
                  {(() => {
                    const currentIndex = MODE_SEQUENCE.findIndex((m) => m.id === view);
                    const nextMode = MODE_SEQUENCE[currentIndex + 1];
                    if (!nextMode) return null;
                    const isOuag = nextMode.id === ('ouag' as any);
                    return (
                      <div style={{ width: 'min(400px, 100%)' }}>
                        <ModeButton
                          id={nextMode.id}
                          name={nextMode.name}
                          subtitle={nextMode.subtitle}
                          icon={nextMode.icon}
                          active={true}
                          onClick={() => {
                            if (isOuag) {
                              window.location.href = 'https://www.onceuponaguess.com';
                            } else {
                              navigateTo(nextMode.id);
                            }
                          }}
                        />
                      </div>
                    );
                  })()}
                </div>
              )}
            </section>

          ) : (
            <section className="game-panel">
              {isEmojiMode && (
                <EmojiDisplay secret={secret} guesses={guesses} hasWon={hasWon} />
              )}
              {isSilhouetteMode && (
                <SilhouetteDisplay
                  secret={secret}
                  guesses={guesses}
                  hasWon={hasWon}
                />
              )}
              <SearchCombobox characters={characters} guessedIds={guessedIds} onGuess={handleGuess} onOpenChange={setIsSearchOpen} disabled={hasWon} />


              {guesses.length >= (isSilhouetteMode || isEmojiMode ? 5 : 4) && !hasWon && (
                <div className="hint-trigger-wrap" style={isSearchOpen ? { visibility: 'hidden' } : undefined}>
                  <button
                    className={`hint-trigger-btn${hintRevealed ? ' hint-trigger-btn--revealed' : ''}`}
                    onClick={() => setHintRevealed(true)}
                    type="button"
                    disabled={hintRevealed}
                  >
                    <span className="hint-trigger-sparkle">✨</span>
                    <span>{hintRevealed ? 'Hint revealed!' : 'Magical Hint'}</span>
                    <span className="hint-trigger-sparkle">✨</span>
                  </button>
                </div>
              )}

              {status ? <div className="win-banner">{status}</div> : null}
              <GuessBoard guesses={guesses} secret={secret} />

              {hasWon && (
                <div className="next-mode-section" ref={nextModeRef} style={{ width: '100%', marginTop: '40px', display: 'flex', flexDirection: 'column', gap: '16px', alignItems: 'center' }}>
                  {hasWon && (
                    <RankingSection
                      mode={isEmojiMode ? 'emoji' : (isSilhouetteMode ? 'silhouette' : 'classic')}
                      score={dailyScores[isEmojiMode ? 'emoji' : (isSilhouetteMode ? 'silhouette' : 'classic')] || 0}
                      savedName={userName}
                      onSaveName={setUserName}
                      playerId={playerId}
                      allScores={dailyScores}
                    />
                  )}
                  <h3 style={{ color: 'var(--blue-200)', fontSize: '0.9rem', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Next Challenge</h3>
                  {(() => {
                    const currentIndex = MODE_SEQUENCE.findIndex((m) => m.id === view);
                    const nextMode = MODE_SEQUENCE[currentIndex + 1];
                    if (!nextMode) return null;
                    return (
                      <div style={{ width: 'min(400px, 100%)' }}>
                        <ModeButton
                          id={nextMode.id}
                          name={nextMode.name}
                          subtitle={nextMode.subtitle}
                          icon={nextMode.icon}
                          active={true}
                          onClick={() => navigateTo(nextMode.id)}
                        />
                      </div>
                    );
                  })()}
                </div>
              )}
            </section>
          )}

          <AnimatePresence>
            {hintRevealed && !hasWon && !isSongMode && (
              <motion.div
                className="hint-modal-overlay"
                onClick={() => setHintRevealed(false)}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <motion.div
                  className="hint-modal-content"
                  onClick={(e) => e.stopPropagation()}
                  initial={{ opacity: 0, scale: 0.9, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9, y: 20 }}
                  transition={{ type: 'spring', bounce: 0.4 }}
                >
                  <button className="hint-modal-close" onClick={() => setHintRevealed(false)} aria-label="Close hint">&times;</button>
                  <h3 className="hint-modal-title">✨ Magical Hint ✨</h3>
                  <p className="hint-modal-subtitle">Unsolved character trait:</p>
                  <div className="hint-modal-movie">{characterHint.label}: {characterHint.value}</div>
                </motion.div>
              </motion.div>
            )}
            {songHintRevealed && !songHasWon && isSongMode && (
              <motion.div
                className="hint-modal-overlay"
                onClick={() => setSongHintRevealed(false)}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <motion.div
                  className="hint-modal-content"
                  onClick={(e) => e.stopPropagation()}
                  initial={{ opacity: 0, scale: 0.9, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9, y: 20 }}
                  transition={{ type: 'spring', bounce: 0.4 }}
                >
                  <button className="hint-modal-close" onClick={() => setSongHintRevealed(false)} aria-label="Close hint">&times;</button>
                  <h3 className="hint-modal-title">✨ Magical Hint ✨</h3>
                  <p className="hint-modal-subtitle">Song fragment:</p>
                  <div className="hint-modal-movie">{songHint}</div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      )}
      <ReportModal isOpen={isReportOpen} onClose={() => setIsReportOpen(false)} />
      <RankingModal
        isOpen={isRankingOpen}
        onClose={() => setIsRankingOpen(false)}
        userName={userName}
        playerId={playerId}
      />
    </div>
  );
}
