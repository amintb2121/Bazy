/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import AndroidFrame from './components/AndroidFrame';
import BallGame from './components/BallGame';

export default function App() {
  const [isMuted, setIsMuted] = useState(false);
  const [highScore, setHighScore] = useState(0);

  // Home key resets state back to splash screen by triggering a fast reload or dispatching
  const handleHomeClick = () => {
    // Simply dispatch a custom synthetic event to let the game component reset itself to 'menu'
    window.location.reload();
  };

  const handleHighScoreChange = (newScore: number) => {
    setHighScore(newScore);
  };

  const toggleMute = () => {
    setIsMuted((prev) => !prev);
  };

  return (
    <main className="w-full min-h-screen bg-neutral-950 text-white selection:bg-white selection:text-black">
      <AndroidFrame
        highScore={highScore}
        isMuted={isMuted}
        toggleMute={toggleMute}
        onHomeClick={handleHomeClick}
      >
        <BallGame
          isMuted={isMuted}
          toggleMute={toggleMute}
          onHighScoreChange={handleHighScoreChange}
        />
      </AndroidFrame>
    </main>
  );
}
