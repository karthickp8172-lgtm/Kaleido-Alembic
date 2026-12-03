import { InputManager } from './input.js';
import { Renderer } from './renderer.js';
import { UIManager } from './ui.js';
import { Game } from './game.js';
import { LEVEL_ONE_TUTORIAL, LEVEL_TWO_DUAL_TARGET } from './levels.js';

/**
 * Application bootstrap with error-safe state initialization.
 */
function bootstrap() {
  let ui = null;

  try {
    const canvas = document.getElementById('game-canvas');
    if (!(canvas instanceof HTMLCanvasElement)) {
      throw new Error('Could not locate the #game-canvas element.');
    }

    const renderer = new Renderer(canvas);
    const input = new InputManager(canvas);

    let game = null;
    ui = new UIManager({
      onButtonClick: () => game?.sound.playButtonClick(),
      onPlay: () => game?.playFromMenu(),
      onOpenDaily: () => game?.openDailyChallenge(),
      onStartDaily: () => game?.startDailyChallenge(),
      onPlayLevel1: () => game?.enterGame(LEVEL_ONE_TUTORIAL.id, { classic: true }),
      onPlayLevel2: () => game?.enterGame(LEVEL_TWO_DUAL_TARGET.id, { classic: true }),
      onPlayLevel1Variation: () => game?.startNewVariation(LEVEL_ONE_TUTORIAL.id),
      onPlayLevel2Variation: () => game?.startNewVariation(LEVEL_TWO_DUAL_TARGET.id),
      onNewPuzzle: () => game?.startNewVariation(),
      onReset: () => game?.enterGame(),
      onPause: () => game?.pauseGame(),
      onResume: () => game?.resumeGame(),
      onCycleCharge: () => game?.cycleSelectedNodeCharge(),
      onSelectNext: () => game?.cycleSelectableEntity(),
      onRotateAxis: () => game?.rotateActiveTargetAxis(),
      onSwitchTarget: () => game?.switchActiveTarget(),
      onSkipTutorial: () => game?.skipTutorial(),
      onContinueLevel: () => game?.continueToNextLevel(),
      onOpenLevelSelect: () => game?.openLevelSelect(),
      onOpenRecords: (levelId) => game?.openLevelRecords(levelId),
      onToggleGhost: () => game?.toggleGhost(),
      onWatchReplay: (replayId, levelId) => game?.watchReplay(replayId, levelId),
      onReplayPlayPause: () => game?.toggleReplayPlayPause(),
      onReplayRestart: () => game?.restartReplay(),
      onReplaySeek: (ratio) => game?.seekReplay(ratio),
      onReplayExit: () => game?.exitReplay(),
      onOpenAchievements: () => game?.openAchievements(),
      onOpenCodex: (entryId) => game?.openCodex(entryId),
      onSelectCodexEntry: (entryId) => game?.selectCodexEntry(entryId),
      onToggleCodexFavorite: (entryId) => game?.toggleCodexFavorite(entryId),
      onDismissCodexHint: () => game?.dismissContextualCodexHint(),
      onSelectTheme: (themeId) => game?.selectGlassTheme(themeId),
      onDismissToast: () => game?.dismissAchievementToast(),
      onOpenSettings: () => game?.openSettings(),
      onOpenCredits: () => game?.openCredits(),
      onOpenHelp: () => game?.openHelp(),
      onCloseOverlay: () => game?.closeHelp(),
      onUpdateSettings: (partial) => game?.updateSettings(partial),
      onSelectControlPreset: (presetId) => game?.selectControlPreset(presetId),
      onRemapKey: (action, code) => game?.remapKeyBinding(action, code),
      onRestoreDefaultSettings: () => game?.restoreDefaultSettings(),
      onResetProgress: (options) => game?.resetSavedProgress(options),
      onReturnToMenu: () => game?.returnToMenu(),
    });

    game = new Game({ canvas, renderer, input, ui });
    game.start();
  } catch (error) {
    console.error('[Kaleido Alembic] Initialization failed:', error);
    const message = error instanceof Error ? error.message : 'Unexpected initialization failure.';

    if (ui) {
      ui.showFatalError(message);
    } else {
      const fallback = document.getElementById('error-fallback');
      const errorText = document.getElementById('error-message');
      if (errorText) {
        errorText.textContent = message;
      }
      fallback?.classList.remove('is-hidden');
    }
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
} else {
  bootstrap();
}
