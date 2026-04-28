import { motion } from 'framer-motion';
import type { DisneyCharacter } from '../types';

interface SilhouetteDisplayProps {
  secret: DisneyCharacter;
  guesses: DisneyCharacter[];
  hasWon: boolean;
}

export function SilhouetteDisplay({ secret, guesses, hasWon }: SilhouetteDisplayProps) {
  const attempts = guesses.length;

  // Initial distortion softened for better recognizability
  // Max attempts for progression: 5
  const maxProgression = 5;
  const progress = Math.min(attempts, maxProgression);

  const blurValue = hasWon ? 0 : Math.max(11 - progress * 2.2, 0);
  const grayscaleValue = hasWon ? 0 : Math.max(65 - progress * 13, 0);
  const brightnessValue = hasWon ? 1 : 0.72 + (progress * 0.056);

  const filterString = `blur(${blurValue}px) grayscale(${grayscaleValue}%) brightness(${brightnessValue})`;

  return (
    <div className="silhouette-header">
      <h2 className="silhouette-title">Who is in the East High spotlight?</h2>


      <motion.div
        className="silhouette-card"
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
      >
        <img
          src={`/silhouettes/${secret.silhouettePath}`}
          alt="Character silhouette"
          className="silhouette-img"
          style={{ filter: filterString }}
        />
      </motion.div>
    </div>
  );
}
