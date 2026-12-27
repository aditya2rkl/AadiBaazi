/*!
 * main.js —— 页面装配：画布缩放、输入绑定、HUD 更新与主循环。
 */
(function () {
  'use strict';

  const NB = window.NB;
  const C = NB.Config;
  const U = NB.Utils;

  const stage = document.getElementById('stage');
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d', { alpha: false });

  const els = {
    score: document.getElementById('stat-score'),
    scoreLabel: document.getElementById('stat-score-label'),
    score2: document.getElementById('stat-score2'),
    score2Wrap: document.getElementById('stat-score2-wrap'),
    level: document.getElementById('stat-level'),
    lives: document.getElementById('stat-lives'),
    livesLabel: document.getElementById('stat-lives-label'),
    lives2: document.getElementById('stat-lives2'),
    lives2Wrap: document.getElementById('stat-lives2-wrap'),
    best: document.getElementById('stat-best'),
    overlay: document.getElementById('overlay'),
    eyebrow: document.getElementById('panel-eyebrow'),
    title: document.getElementById('panel-title'),
    text: document.getElementById('panel-text'),
    keys: document.getElementById('panel-keys'),
    action: document.getElementById('panel-action'),
    versus: document.getElementById('panel-versus'),
    hint: document.getElementById('panel-hint'),
    toast: document.getElementById('toast'),
    sound: document.getElementById('btn-sound'),
    pause: document.getElementById('btn-pause'),
  };

  /* --------------------------------- 画布缩放 -------------------------------- */

  let dpr = 1;

  function resizeCanvas() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(C.WIDTH * dpr);
    canvas.height = Math.round(C.HEIGHT * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /* ---------------------------------- 游戏 ---------------------------------- */

  const game = new NB.Game(canvas, {
    onStateChange: renderPanel,
    onToast: showToast,
    onBest(best) {
      els.best.textContent = U.formatScore(best);
    },
  });

  /* --------------------------------- 界面面板 -------------------------------- */

  function renderPanel(state) {
    const versus = game.mode === 'versus';
    const clearAll = state === 'gameover' || state === 'win';
    const levelNo = (game.levelIndex % NB.Levels.count) + 1;
    const scoreLine = versus
      ? `P1 ${U.formatScore(game.score)}　:　${U.formatScore(game.score2)} P2`
      : '';

    const panels = {
      menu: {
        eyebrow: 'NEON BREAKER',
        title: 'Neon Breaker',
        text: 'Catch the ball and break every brick. Hit it with the paddle edges to change the angle.',
        keys: true,
        action: 'Play',
      },
      paused: {
        eyebrow: 'PAUSED',
        title: 'Paused',
        text: 'Take a breather.',
        keys: false,
        action: 'Carry on',
      },
      levelclear: {
        eyebrow: `Level ${levelNo}: ${game.levelName}`,
        title: 'Level clear',
        text: versus
          ? `${scoreLine}. Get ready for the next level.`
          : `Score ${U.formatScore(game.score)}. Get ready for level ${game.levelIndex + 2}.`,
        keys: false,
        action: 'Next level',
      },
      gameover: {
        eyebrow: versus ? 'MATCH OVER' : 'GAME OVER',
        title: versus ? `${game.winner === 2 ? 'P2' : 'P1'} wins` : 'Game over',
        text: versus
          ? `${game.winner === 2 ? 'P2' : 'P1'} wins. ${scoreLine}`
          : `Score ${U.formatScore(game.score)}　·　Best ${U.formatScore(game.best)}`,
        keys: false,
        action: 'Play again',
      },
      win: {
        eyebrow: 'ALL CLEAR',
        title: 'You beat every level!',
        text: `Final score ${U.formatScore(game.score)}　·　Best ${U.formatScore(game.best)}`,
        keys: false,
        action: 'Play again',
      },
    };

    const panel = panels[state];
    if (!panel) {
      els.overlay.classList.add('is-hidden');
      els.pause.textContent = state === 'paused' ? '▶' : '⏸';
      els.versus.hidden = true;
      return;
    }

    els.eyebrow.textContent = panel.eyebrow;
    els.title.textContent = panel.title;
    els.text.textContent = panel.text;
    els.keys.hidden = !panel.keys;
    els.action.textContent = panel.action;
    els.overlay.dataset.state = state;
    els.overlay.classList.remove('is-hidden');
    els.pause.textContent = state === 'paused' ? '▶' : '⏸';

    // 模式切换按钮只在菜单与结算界面出现，标签按当前模式互斥
    els.versus.hidden = !(state === 'menu' || clearAll);
    els.versus.textContent = versus ? 'One player' : 'Two players';
    els.hint.textContent = versus
      ? 'P1: A / D or mouse　·　P2: ← / →'
      : 'Catch falling letters for power-ups.';
  }

  let toastTimer = null;

  function showToast(text) {
    els.toast.textContent = text;
    els.toast.classList.add('is-visible');
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => els.toast.classList.remove('is-visible'), 1600);
  }

  /* ---------------------------------- HUD ---------------------------------- */

  const hudCache = {};

  function syncHud() {
    const versus = game.mode === 'versus';

    if (hudCache.mode !== game.mode) {
      hudCache.mode = game.mode;
      els.scoreLabel.textContent = versus ? 'P1 score' : 'Score';
      els.livesLabel.textContent = versus ? 'P1 lives' : 'Lives';
      els.score2Wrap.hidden = !versus;
      els.lives2Wrap.hidden = !versus;
    }

    if (hudCache.score !== game.score) {
      hudCache.score = game.score;
      els.score.textContent = U.formatScore(game.score);
    }

    if (versus && hudCache.score2 !== game.score2) {
      hudCache.score2 = game.score2;
      els.score2.textContent = U.formatScore(game.score2);
    }

    const levelText = `${(game.levelIndex % NB.Levels.count) + 1} / ${NB.Levels.count}`;
    if (hudCache.level !== levelText) {
      hudCache.level = levelText;
      els.level.textContent = levelText;
    }

    if (hudCache.lives !== game.lives) {
      hudCache.lives = game.lives;
      els.lives.textContent = game.lives > 0 ? '●'.repeat(Math.min(game.lives, 6)) : '○';
    }

    if (versus && hudCache.lives2 !== game.lives2) {
      hudCache.lives2 = game.lives2;
      els.lives2.textContent = game.lives2 > 0 ? '●'.repeat(Math.min(game.lives2, 6)) : '○';
    }

    if (hudCache.best !== game.best) {
      hudCache.best = game.best;
      els.best.textContent = U.formatScore(game.best);
    }
  }

  /* --------------------------------- 输入绑定 -------------------------------- */

  NB.Input.attach(stage, canvas, {
    onMove(logicalX) {
      game.paddle.setPointer(logicalX);
    },
    onDirection(direction, player) {
      // 双人：A/D 给下方玩家，方向键给上方玩家；单人：两套键都控制同一块挡板
      if (game.mode === 'versus' && player === 2) game.paddle2Dir = direction;
      else game.paddleDir = direction;
    },
    onAction(player) {
      game.launch(player);
    },
    onPause() {
      game.togglePause();
    },
    onMute() {
      toggleSound();
    },
  });

  function toggleSound() {
    const enabled = !game.sound.enabled;
    game.sound.setEnabled(enabled);
    NB.Storage.setSoundEnabled(enabled);
    els.sound.textContent = enabled ? '🔊' : '🔇';
    els.sound.setAttribute('aria-pressed', String(enabled));
  }

  els.sound.addEventListener('click', toggleSound);
  els.pause.addEventListener('click', () => game.togglePause());
  els.action.addEventListener('click', () => {
    game.sound.ensure();
    if (game.state === 'menu') game.startRun('solo');
    else if (game.state === 'gameover' || game.state === 'win') game.startRun(game.mode);
    else game.launch(1);
  });
  els.versus.addEventListener('click', () => {
    game.sound.ensure();
    const next = game.mode === 'versus' ? 'solo' : 'versus';
    game.startRun(next);
    if (next === 'versus') showToast('P1: A / D or mouse　·　P2: ← / →');
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && (game.state === 'playing' || game.state === 'ready')) game.togglePause();
  });

  window.addEventListener('resize', resizeCanvas);

  /* --------------------------------- 主循环 --------------------------------- */

  let lastFrame = performance.now();

  function frame(now) {
    // 切到后台再切回来时 dt 会很大，这里做个上限，避免球瞬移穿墙
    const dt = Math.min((now - lastFrame) / 1000, 0.033);
    lastFrame = now;

    game.update(dt);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    game.render();
    syncHud();

    requestAnimationFrame(frame);
  }

  /* --------------------------------- 初始化 --------------------------------- */

  resizeCanvas();

  const soundEnabled = NB.Storage.getSoundEnabled();
  game.sound.setEnabled(soundEnabled);
  els.sound.textContent = soundEnabled ? '🔊' : '🔇';
  els.sound.setAttribute('aria-pressed', String(soundEnabled));

  els.best.textContent = U.formatScore(game.best);
  renderPanel(game.state);

  // 调试挂钩：打开控制台输入 NB.game 就能查看/修改当前对局
  NB.game = game;

  requestAnimationFrame(frame);
})();
