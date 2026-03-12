// ================================================================
// MatchyOut — Friendship Compatibility Test
// Main Application Logic
// ================================================================

// ================================================================
// STATE MANAGEMENT
// ================================================================
const AppState = {
  mode: null,           // 'preference' | 'knowledge'
  questionCount: 10,
  playerName: null,
  playerNumber: null,   // 1 | 2
  roomCode: null,
  questions: [],
  currentIndex: 0,
  answers: {},          // { questionId: optionId }
  partnerProgress: 0,
  result: null,

  reset() {
    this.mode = null;
    this.questionCount = 10;
    this.playerName = null;
    this.playerNumber = null;
    this.roomCode = null;
    this.questions = [];
    this.currentIndex = 0;
    this.answers = {};
    this.partnerProgress = 0;
    this.result = null;
  },
};

// ================================================================
// ROUTER — Screen navigation
// ================================================================
const Router = {
  current: null,

  go(screenId) {
    // Hide current screen
    if (this.current) {
      const prev = document.getElementById(this.current);
      if (prev) prev.classList.remove('active');
    }

    // Show new screen
    const next = document.getElementById(screenId);
    if (next) {
      next.classList.add('active');
      this.current = screenId;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      console.error(`Screen not found: ${screenId}`);
    }
  },
};

// ================================================================
// ROOM MANAGER — localStorage-based room sync
// ================================================================
const RoomManager = {
  KEY_PREFIX: 'matchyout_room_',

  generateCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    return code;
  },

  createRoom(code, data) {
    const roomData = {
      ...data,
      createdAt: Date.now(),
      expiresAt: Date.now() + 3600000, // 1 hour
    };
    localStorage.setItem(this.KEY_PREFIX + code, JSON.stringify(roomData));
    return roomData;
  },

  getRoom(code) {
    try {
      const raw = localStorage.getItem(this.KEY_PREFIX + code.toUpperCase());
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (Date.now() > data.expiresAt) {
        this.deleteRoom(code);
        return null;
      }
      return data;
    } catch {
      return null;
    }
  },

  updateRoom(code, updates) {
    const room = this.getRoom(code);
    if (!room) return null;
    const updated = { ...room, ...updates };
    localStorage.setItem(this.KEY_PREFIX + code.toUpperCase(), JSON.stringify(updated));
    return updated;
  },

  deleteRoom(code) {
    localStorage.removeItem(this.KEY_PREFIX + code.toUpperCase());
  },

  // Save player's answers and watch for partner completion
  submitAnswers(code, playerNum, answers) {
    const key = `player${playerNum}Answers`;
    const doneKey = `player${playerNum}Done`;
    this.updateRoom(code, { [key]: answers, [doneKey]: true });
  },

  pollForPartner(code, playerNum, callback, interval = 1500) {
    const partnerNum = playerNum === 1 ? 2 : 1;
    const doneKey = `player${partnerNum}Done`;

    const timer = setInterval(() => {
      const room = this.getRoom(code);
      if (!room) {
        clearInterval(timer);
        callback(null, 'room_expired');
        return;
      }

      // Update partner progress display
      const progressKey = `player${partnerNum}Progress`;
      if (room[progressKey] !== undefined) {
        AppState.partnerProgress = room[progressKey];
        updatePartnerProgressDisplay();
      }

      if (room[doneKey]) {
        clearInterval(timer);
        callback(room);
      }
    }, interval);

    return timer;
  },

  updateProgress(code, playerNum, questionIndex) {
    this.updateRoom(code, { [`player${playerNum}Progress`]: questionIndex + 1 });
  },
};

// ================================================================
// SCORING ENGINE
// ================================================================
const ScoringEngine = {
  preference(answers1, answers2, questions) {
    let totalPoints = 0;
    let maxPoints = 0;
    const breakdown = [];

    for (const question of questions) {
      const weight = question.weight ?? 1;
      const maxForQ = 10 * weight;
      maxPoints += maxForQ;

      const a1 = answers1[question.id];
      const a2 = answers2[question.id];
      const isMatch = a1 === a2;
      const points = isMatch ? maxForQ : 0;
      totalPoints += points;

      breakdown.push({
        questionId: question.id,
        questionText: question.text,
        player1Answer: question.options.find((o) => o.id === a1),
        player2Answer: question.options.find((o) => o.id === a2),
        isMatch,
        points,
        maxPoints: maxForQ,
      });
    }

    return {
      rawScore: Math.round((totalPoints / maxPoints) * 100),
      breakdown,
    };
  },

  knowledge(subjectAnswers, guesserAnswers, questions) {
    let correct = 0;
    const breakdown = [];

    for (const question of questions) {
      const actual = subjectAnswers[question.id];
      const guessed = guesserAnswers[question.id];
      const isCorrect = actual === guessed;
      if (isCorrect) correct++;

      breakdown.push({
        questionId: question.id,
        questionText: question.text,
        player1Answer: question.options.find((o) => o.id === actual),
        player2Answer: question.options.find((o) => o.id === guessed),
        isMatch: isCorrect,
        points: isCorrect ? 10 : 0,
        maxPoints: 10,
      });
    }

    return {
      rawScore: Math.round((correct / questions.length) * 100),
      breakdown,
    };
  },

  calculate(mode, answers1, answers2, questions) {
    if (mode === 'preference') {
      return this.preference(answers1, answers2, questions);
    } else {
      // Knowledge: player 1 is subject, player 2 is guesser
      return this.knowledge(answers1, answers2, questions);
    }
  },
};

// ================================================================
// CONFETTI
// ================================================================
function launchConfetti(count = 60) {
  const container = document.getElementById('confettiContainer');
  if (!container) return;
  container.innerHTML = '';

  const colors = ['#8B5CF6', '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#06B6D4', '#F472B6'];

  for (let i = 0; i < count; i++) {
    const piece = document.createElement('div');
    piece.className = 'confetti-piece';
    piece.style.cssText = `
      left: ${Math.random() * 100}%;
      top: -10px;
      background: ${colors[Math.floor(Math.random() * colors.length)]};
      width: ${6 + Math.random() * 8}px;
      height: ${6 + Math.random() * 8}px;
      border-radius: ${Math.random() > 0.5 ? '50%' : '2px'};
      animation-duration: ${1.5 + Math.random() * 2}s;
      animation-delay: ${Math.random() * 0.5}s;
    `;
    container.appendChild(piece);
  }

  setTimeout(() => { container.innerHTML = ''; }, 4000);
}

// ================================================================
// TOAST NOTIFICATIONS
// ================================================================
function showToast(message, type = 'info', duration = 3000) {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const icons = { info: '💬', success: '✅', error: '❌' };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${icons[type]}</span> <span>${message}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, duration);
}

// ================================================================
// LANDING SCREEN — Mode selection
// ================================================================
function initLandingScreen() {
  // Create floating emojis
  const floatingContainer = document.getElementById('floatingEmojis');
  if (floatingContainer) {
    const emojis = ['💫', '✨', '🌟', '💕', '🎯', '🌈', '💜', '🎲', '🔮', '💎'];
    emojis.forEach((emoji, i) => {
      const el = document.createElement('div');
      el.className = 'float-emoji';
      el.textContent = emoji;
      el.style.cssText = `
        left: ${10 + (i * 9)}%;
        animation-duration: ${8 + Math.random() * 8}s;
        animation-delay: ${-Math.random() * 8}s;
        font-size: ${1.5 + Math.random()}rem;
      `;
      floatingContainer.appendChild(el);
    });
  }

  // Mode cards
  document.querySelectorAll('.mode-card').forEach((card) => {
    card.addEventListener('click', () => {
      document.querySelectorAll('.mode-card').forEach((c) => c.classList.remove('selected'));
      card.classList.add('selected');
      AppState.mode = card.dataset.mode;
    });
  });

  // Start button
  document.getElementById('btnStartLanding').addEventListener('click', () => {
    if (!AppState.mode) {
      showToast('Pilih mode dulu ya! 😊', 'error');
      document.querySelector('.mode-cards').style.animation = 'shake 0.3s ease';
      setTimeout(() => document.querySelector('.mode-cards').style.animation = '', 300);
      return;
    }
    Router.go('screen-setup');
    initSetupScreen();
  });

  // Join button
  document.getElementById('btnJoinLanding').addEventListener('click', () => {
    Router.go('screen-join');
    initJoinScreen();
  });
}

// ================================================================
// SETUP SCREEN — Create room
// ================================================================
function initSetupScreen() {
  // Back
  document.getElementById('btnSetupBack').addEventListener('click', () => {
    Router.go('screen-landing');
  });

  // Question count
  document.querySelectorAll('.count-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.count-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      AppState.questionCount = parseInt(btn.dataset.count);
    });
  });

  // Create session
  document.getElementById('btnCreateSession').addEventListener('click', () => {
    const nameInput = document.getElementById('inputPlayerName');
    const name = nameInput.value.trim();

    if (!name) {
      nameInput.focus();
      showToast('Masukkan nama kamu dulu! 😊', 'error');
      return;
    }
    if (name.length < 2) {
      showToast('Nama minimal 2 karakter ya!', 'error');
      return;
    }

    AppState.playerName = name;
    AppState.playerNumber = 1;
    AppState.questions = getQuestions(AppState.mode, AppState.questionCount);

    // Generate unique room code
    let code;
    do {
      code = RoomManager.generateCode();
    } while (RoomManager.getRoom(code));

    AppState.roomCode = code;

    // Create room in localStorage
    RoomManager.createRoom(code, {
      mode: AppState.mode,
      questionCount: AppState.questionCount,
      questionIds: AppState.questions.map((q) => q.id),
      player1Name: name,
      player1Done: false,
      player2Done: false,
    });

    Router.go('screen-waiting-room');
    initWaitingRoomScreen();
  });
}

// ================================================================
// WAITING ROOM SCREEN
// ================================================================
function initWaitingRoomScreen() {
  const codeEl = document.getElementById('displayRoomCode');
  const player1NameEl = document.getElementById('waitingPlayer1Name');

  codeEl.textContent = AppState.roomCode;
  player1NameEl.textContent = AppState.playerName;

  // Copy room code
  document.getElementById('btnCopyCode').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(AppState.roomCode);
      showToast('Room code disalin! 📋', 'success');
    } catch {
      showToast(`Room code: ${AppState.roomCode}`, 'info');
    }
  });

  // Copy link
  document.getElementById('btnCopyLink').addEventListener('click', async () => {
    // Build URL with room code param
    const url = `${location.href.split('?')[0]}?join=${AppState.roomCode}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast('Link disalin! Kirim ke temanmu 🔗', 'success');
    } catch {
      showToast('Salin room code: ' + AppState.roomCode, 'info');
    }
  });

  // Share WhatsApp
  document.getElementById('btnShareWhatsApp').addEventListener('click', () => {
    const url = `${location.href.split('?')[0]}?join=${AppState.roomCode}`;
    const text = encodeURIComponent(`Hei! Ayo tes seberapa kenal kita! 🎯\nRoom code: *${AppState.roomCode}*\n\nBuka link ini: ${url}`);
    window.open(`https://wa.me/?text=${text}`, '_blank');
  });

  // Poll for Player 2 join
  const pollTimer = setInterval(() => {
    const room = RoomManager.getRoom(AppState.roomCode);
    if (room && room.player2Name) {
      clearInterval(pollTimer);
      showToast(`${room.player2Name} sudah join! 🎉`, 'success');
      document.getElementById('waitingStatus').textContent = `${room.player2Name} sudah join!`;
      document.getElementById('btnStartGame').classList.remove('hidden');
      document.getElementById('waitingPlayer2Name').textContent = room.player2Name;
      document.getElementById('waitingPlayer2Status').textContent = '✅';
    }
  }, 1000);

  // Start game
  document.getElementById('btnStartGame').addEventListener('click', () => {
    Router.go('screen-questions');
    initQuestionScreen();
  });

  // Cancel room
  document.getElementById('btnCancelRoom').addEventListener('click', () => {
    RoomManager.deleteRoom(AppState.roomCode);
    AppState.reset();
    Router.go('screen-landing');
    initLandingScreen();
  });
}

// ================================================================
// JOIN SCREEN — Player 2
// ================================================================
function initJoinScreen() {
  document.getElementById('btnJoinBack').addEventListener('click', () => {
    Router.go('screen-landing');
  });

  // Pre-fill room code from URL
  const params = new URLSearchParams(location.search);
  const urlCode = params.get('join');
  if (urlCode) {
    document.getElementById('inputRoomCode').value = urlCode.toUpperCase();
  }

  // Room code input auto-uppercase
  document.getElementById('inputRoomCode').addEventListener('input', (e) => {
    e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
  });

  document.getElementById('btnJoinSession').addEventListener('click', () => {
    const codeInput = document.getElementById('inputRoomCode');
    const nameInput = document.getElementById('inputJoinName');
    const code = codeInput.value.trim().toUpperCase();
    const name = nameInput.value.trim();

    if (!code || code.length !== 6) {
      showToast('Room code harus 6 karakter!', 'error');
      codeInput.focus();
      return;
    }
    if (!name || name.length < 2) {
      showToast('Masukkan nama kamu dulu!', 'error');
      nameInput.focus();
      return;
    }

    const room = RoomManager.getRoom(code);
    if (!room) {
      showToast('Room code tidak ditemukan atau sudah expired! 😅', 'error');
      return;
    }
    if (room.player2Name) {
      showToast('Room ini sudah penuh! 😅', 'error');
      return;
    }

    // Join the room
    AppState.playerName = name;
    AppState.playerNumber = 2;
    AppState.roomCode = code;
    AppState.mode = room.mode;
    AppState.questionCount = room.questionCount;

    // Load same questions as Player 1
    AppState.questions = room.questionIds
      .map((id) => QUESTIONS[room.mode].find((q) => q.id === id))
      .filter(Boolean);

    RoomManager.updateRoom(code, { player2Name: name });

    showToast(`Bergabung dengan ${room.player1Name}! 🎉`, 'success');
    Router.go('screen-questions');
    initQuestionScreen();
  });
}

// ================================================================
// QUESTION SCREEN
// ================================================================
function initQuestionScreen() {
  AppState.currentIndex = 0;
  renderQuestion();

  // For Player 2: start polling for Player 1 actual answers (we need them for scoring)
  // Both players answer simultaneously and submit when done
}

function renderQuestion() {
  const q = AppState.questions[AppState.currentIndex];
  if (!q) return;

  const total = AppState.questions.length;
  const current = AppState.currentIndex + 1;

  // Update header info
  document.getElementById('questionPlayerName').textContent = AppState.playerName;
  document.getElementById('questionModeLabel').textContent =
    AppState.mode === 'preference' ? '✨ Mode Preferensi' : '🧠 Mode Saling Kenal';

  // Progress
  const pct = ((current - 1) / total) * 100;
  document.getElementById('progressFill').style.width = `${pct}%`;
  document.getElementById('progressLabel').textContent = `Pertanyaan ${current} dari ${total}`;
  document.getElementById('progressPct').textContent = `${Math.round(pct)}%`;

  // Partner progress
  updatePartnerProgressDisplay();

  // Question content
  document.getElementById('qNumber').textContent = `Pertanyaan ${current}`;
  document.getElementById('qCategory').textContent = getCategoryLabel(q.category);
  document.getElementById('qText').textContent = q.text;

  // Options
  const optionsContainer = document.getElementById('answerOptions');
  optionsContainer.innerHTML = '';

  q.options.forEach((opt) => {
    const btn = document.createElement('button');
    btn.className = 'answer-option';
    btn.dataset.optionId = opt.id;
    btn.innerHTML = `
      <span class="option-emoji">${opt.emoji}</span>
      <span class="option-label">${opt.label}</span>
    `;

    // Restore if already answered
    if (AppState.answers[q.id] === opt.id) {
      btn.classList.add('selected');
    }

    btn.addEventListener('click', () => selectAnswer(q.id, opt.id, btn));
    optionsContainer.appendChild(btn);
  });

  // Animate in
  document.getElementById('questionCard').style.animation = 'none';
  requestAnimationFrame(() => {
    document.getElementById('questionCard').style.animation = 'screenIn 0.35s cubic-bezier(0.34, 1.56, 0.64, 1)';
  });
}

function getCategoryLabel(category) {
  const labels = {
    food: '🍜 Makanan & Minuman',
    lifestyle: '🌿 Gaya Hidup',
    values: '💎 Nilai & Kepribadian',
    fun: '🎉 Fun & Seru',
  };
  return labels[category] || category;
}

function selectAnswer(questionId, optionId, btn) {
  // Mark selected
  document.querySelectorAll('.answer-option').forEach((b) => b.classList.remove('selected'));
  btn.classList.add('selected');

  // Save answer
  AppState.answers[questionId] = optionId;

  // Update progress in room
  if (AppState.roomCode) {
    RoomManager.updateProgress(AppState.roomCode, AppState.playerNumber, AppState.currentIndex);
  }

  // Auto-advance after short delay
  setTimeout(() => {
    if (AppState.currentIndex < AppState.questions.length - 1) {
      AppState.currentIndex++;
      renderQuestion();
    } else {
      // Done with questions!
      submitAnswers();
    }
  }, 600);
}

function updatePartnerProgressDisplay() {
  const partnerFill = document.getElementById('partnerProgressFill');
  if (partnerFill) {
    const pct = (AppState.partnerProgress / AppState.questions.length) * 100;
    partnerFill.style.width = `${Math.min(pct, 100)}%`;
  }

  const partnerText = document.getElementById('partnerProgressText');
  if (partnerText) {
    const room = AppState.roomCode ? RoomManager.getRoom(AppState.roomCode) : null;
    const partnerName = room
      ? AppState.playerNumber === 1 ? room.player2Name : room.player1Name
      : 'Teman';
    partnerText.textContent = `${partnerName || 'Teman'}: ${AppState.partnerProgress}/${AppState.questions.length}`;
  }
}

// ================================================================
// SUBMIT ANSWERS
// ================================================================
function submitAnswers() {
  RoomManager.submitAnswers(AppState.roomCode, AppState.playerNumber, AppState.answers);

  Router.go('screen-waiting-partner');
  initWaitingPartnerScreen();
}

// ================================================================
// WAITING FOR PARTNER SCREEN
// ================================================================
function initWaitingPartnerScreen() {
  const room = RoomManager.getRoom(AppState.roomCode);
  const partnerNum = AppState.playerNumber === 1 ? 2 : 1;
  const partnerName = room
    ? AppState.playerNumber === 1 ? room.player2Name : room.player1Name
    : 'Teman';

  document.getElementById('waitingPartnerName').textContent = partnerName || 'Teman';
  document.getElementById('myNameDone').textContent = AppState.playerName;

  // Start polling for partner
  const pollTimer = RoomManager.pollForPartner(
    AppState.roomCode,
    AppState.playerNumber,
    (completedRoom, error) => {
      if (error) {
        showToast('Room expired! Coba lagi ya.', 'error');
        AppState.reset();
        Router.go('screen-landing');
        return;
      }
      // Both done! Calculate result
      processResults(completedRoom);
    }
  );

  // Watch for partner progress
  const progressTimer = setInterval(() => {
    const r = RoomManager.getRoom(AppState.roomCode);
    if (!r) { clearInterval(progressTimer); return; }

    const partnerProgress = r[`player${partnerNum}Progress`] || 0;
    AppState.partnerProgress = partnerProgress;

    const total = AppState.questions.length;
    const pct = Math.round((partnerProgress / total) * 100);

    const bar = document.getElementById('partnerWaitingBar');
    const txt = document.getElementById('partnerWaitingText');
    if (bar) bar.style.width = `${pct}%`;
    if (txt) txt.textContent = `${partnerName || 'teman'} di pertanyaan ${partnerProgress} dari ${total}...`;

    if (r[`player${partnerNum}Done`]) clearInterval(progressTimer);
  }, 1000);
}

// ================================================================
// PROCESS RESULTS & REVEAL
// ================================================================
function processResults(room) {
  const answers1 = room.player1Answers;
  const answers2 = room.player2Answers;

  const result = ScoringEngine.calculate(
    AppState.mode,
    answers1,
    answers2,
    AppState.questions
  );

  result.archetype = mapScoreToArchetype(result.rawScore);
  result.players = {
    player1: room.player1Name,
    player2: room.player2Name,
  };

  AppState.result = result;

  Router.go('screen-reveal');
  initRevealScreen();
}

// ================================================================
// REVEAL SCREEN — Animated per-question reveal
// ================================================================
function initRevealScreen() {
  const { rawScore, breakdown, archetype, players } = AppState.result;
  let revealedCount = 0;
  let currentDisplayScore = 0;

  const scoreEl = document.getElementById('revealScore');
  const revealList = document.getElementById('revealList');
  const archLabel = document.getElementById('revealArchetypeLabel');

  scoreEl.textContent = '0%';
  revealList.innerHTML = '';

  if (archLabel) {
    archLabel.textContent = `${archetype.emoji} ${archetype.name}`;
    archLabel.style.color = archetype.color;
  }

  // Reveal one by one
  function revealNext() {
    if (revealedCount >= breakdown.length) {
      // All revealed — show archetype, confetti if good score
      setTimeout(() => {
        document.getElementById('btnSeeFullResult').classList.remove('hidden');
        if (rawScore >= 70) launchConfetti(80);
      }, 600);
      return;
    }

    const item = breakdown[revealedCount];
    revealedCount++;

    // Update running score
    const runningScore = Math.round(
      breakdown.slice(0, revealedCount).reduce((sum, q) => sum + q.points, 0) /
      breakdown.reduce((sum, q) => sum + q.maxPoints, 0) * 100
    );

    if (runningScore !== currentDisplayScore) {
      currentDisplayScore = runningScore;
      scoreEl.textContent = `${currentDisplayScore}%`;
      scoreEl.classList.add('bump');
      setTimeout(() => scoreEl.classList.remove('bump'), 300);
    }

    // Render reveal item
    const div = document.createElement('div');
    div.className = `reveal-item ${item.isMatch ? 'match' : 'mismatch'}`;
    div.style.animationDelay = '0ms';

    const p1Ans = item.player1Answer ? `${item.player1Answer.emoji} ${item.player1Answer.label}` : '—';
    const p2Ans = item.player2Answer ? `${item.player2Answer.emoji} ${item.player2Answer.label}` : '—';

    div.innerHTML = `
      <span class="reveal-icon">${item.isMatch ? '✅' : '❌'}</span>
      <div class="reveal-content">
        <div class="reveal-question">${item.questionText}</div>
        <div class="reveal-answers" style="font-size:0.8rem;">
          <span style="color: var(--accent-purple);">${AppState.result.players.player1 || 'P1'}</span>: ${p1Ans}
          ${!item.isMatch ? `&nbsp;·&nbsp;<span style="color: var(--accent-blue);">${AppState.result.players.player2 || 'P2'}</span>: ${p2Ans}` : ''}
        </div>
      </div>
    `;

    revealList.appendChild(div);
    revealList.scrollTop = revealList.scrollHeight;

    // Play mini confetti for match
    if (item.isMatch && revealedCount <= 5) {
      launchConfetti(15);
    }

    setTimeout(revealNext, 750);
  }

  // Start reveal
  setTimeout(revealNext, 500);

  // Skip button
  document.getElementById('btnSkipReveal').addEventListener('click', () => {
    // Show all at once
    revealList.innerHTML = '';
    breakdown.forEach((item) => {
      const p1Ans = item.player1Answer ? `${item.player1Answer.emoji} ${item.player1Answer.label}` : '—';
      const p2Ans = item.player2Answer ? `${item.player2Answer.emoji} ${item.player2Answer.label}` : '—';

      const div = document.createElement('div');
      div.className = `reveal-item ${item.isMatch ? 'match' : 'mismatch'}`;
      div.style.animation = 'none';
      div.style.opacity = '1';
      div.innerHTML = `
        <span class="reveal-icon">${item.isMatch ? '✅' : '❌'}</span>
        <div class="reveal-content">
          <div class="reveal-question">${item.questionText}</div>
          <div class="reveal-answers" style="font-size:0.8rem;">
            <span style="color: var(--accent-purple);">${AppState.result.players.player1 || 'P1'}</span>: ${p1Ans}
            ${!item.isMatch ? `&nbsp;·&nbsp;<span style="color: var(--accent-blue);">${AppState.result.players.player2 || 'P2'}</span>: ${p2Ans}` : ''}
          </div>
        </div>
      `;
      revealList.appendChild(div);
    });

    scoreEl.textContent = `${rawScore}%`;
    revealedCount = breakdown.length;
    document.getElementById('btnSeeFullResult').classList.remove('hidden');
    if (rawScore >= 70) launchConfetti(80);
  });

  // See result button
  document.getElementById('btnSeeFullResult').addEventListener('click', () => {
    Router.go('screen-result');
    initResultScreen();
  });
}

// ================================================================
// RESULT SCREEN
// ================================================================
function initResultScreen() {
  const { rawScore, archetype, breakdown, players } = AppState.result;

  // Score ring animation
  const circumference = 2 * Math.PI * 54; // r=54
  const ringFill = document.getElementById('scoreRingFill');
  const scorePercentEl = document.getElementById('scorePercent');

  if (ringFill) {
    ringFill.style.strokeDasharray = circumference;
    ringFill.style.strokeDashoffset = circumference;

    setTimeout(() => {
      const offset = circumference - (rawScore / 100) * circumference;
      ringFill.style.strokeDashoffset = offset;
    }, 200);
  }

  if (scorePercentEl) {
    // Animated counter
    let count = 0;
    const duration = 1200;
    const step = rawScore / (duration / 16);
    const counter = setInterval(() => {
      count = Math.min(count + step, rawScore);
      scorePercentEl.textContent = `${Math.round(count)}%`;
      if (count >= rawScore) clearInterval(counter);
    }, 16);
  }

  // Player names
  const p1 = players.player1 || 'Player 1';
  const p2 = players.player2 || 'Player 2';
  document.getElementById('resultPlayer1Name').textContent = p1;
  document.getElementById('resultPlayer2Name').textContent = p2;

  // Archetype
  document.getElementById('archetypeEmoji').textContent = archetype.emoji;
  document.getElementById('archetypeName').textContent = archetype.name;
  document.getElementById('archetypeShort').textContent = archetype.shortDesc;
  document.getElementById('archetypeLong').textContent = archetype.longDesc;

  // Set archetype card gradient
  const archetypeCard = document.getElementById('archetypeCard');
  if (archetypeCard) {
    archetypeCard.style.background = `
      linear-gradient(145deg, 
        rgba(${hexToRgb(archetype.gradientFrom)}, 0.15) 0%, 
        rgba(${hexToRgb(archetype.gradientTo)}, 0.05) 100%
      )
    `;
    archetypeCard.style.borderColor = archetype.color + '33';
  }

  // Breakdown summary (category stats)
  renderBreakdownSummary(breakdown, p1, p2);

  // Share card
  buildShareCard(rawScore, archetype, p1, p2);

  // Buttons
  document.getElementById('btnPlayAgain').addEventListener('click', () => {
    const roomCode = AppState.roomCode;
    if (roomCode) RoomManager.deleteRoom(roomCode);
    AppState.reset();
    Router.go('screen-landing');
    initLandingScreen();
  });

  document.getElementById('btnShareResult').addEventListener('click', () => {
    document.getElementById('shareModal').classList.remove('hidden');
  });

  document.getElementById('btnCloseShare').addEventListener('click', () => {
    document.getElementById('shareModal').classList.add('hidden');
  });

  document.getElementById('btnCopyShareText').addEventListener('click', async () => {
    const text = `Aku dan ${AppState.playerNumber === 1 ? p2 : p1} baru tes kecocokan di MatchyOut!\n\nHasilnya: ${rawScore}% — ${archetype.name} ${archetype.emoji}\n\n${archetype.shortDesc}`;
    try {
      await navigator.clipboard.writeText(text);
      showToast('Teks disalin! 📋', 'success');
    } catch {
      showToast('Gagal menyalin', 'error');
    }
  });

  document.getElementById('btnShareWA').addEventListener('click', () => {
    const friend = AppState.playerNumber === 1 ? p2 : p1;
    const text = encodeURIComponent(
      `🎯 Hasil test kecocokan aku & ${friend} di MatchyOut!\n\n` +
      `${rawScore}% — ${archetype.name} ${archetype.emoji}\n` +
      `"${archetype.shortDesc}"\n\n` +
      `Mau coba juga? Buka MatchyOut! 🌟`
    );
    window.open(`https://wa.me/?text=${text}`, '_blank');
  });

  // Confetti if good score
  if (rawScore >= 75) {
    setTimeout(() => launchConfetti(100), 500);
  }
}

function renderBreakdownSummary(breakdown, p1, p2) {
  const container = document.getElementById('breakdownContainer');
  if (!container) return;
  container.innerHTML = '';

  breakdown.forEach((item) => {
    const p1Ans = item.player1Answer ? `${item.player1Answer.emoji} ${item.player1Answer.label}` : '—';
    const p2Ans = item.player2Answer ? `${item.player2Answer.emoji} ${item.player2Answer.label}` : '—';

    const div = document.createElement('div');
    div.style.cssText = `
      display: flex;
      align-items: flex-start;
      gap: 12px;
      padding: 12px 16px;
      border-radius: 12px;
      border: 1px solid ${item.isMatch ? 'rgba(16,185,129,0.2)' : 'rgba(239,68,68,0.2)'};
      background: ${item.isMatch ? 'rgba(16,185,129,0.06)' : 'rgba(239,68,68,0.06)'};
    `;

    div.innerHTML = `
      <span style="font-size:1.2rem;flex-shrink:0">${item.isMatch ? '✅' : '❌'}</span>
      <div style="flex:1;min-width:0">
        <div style="font-size:0.78rem;color:var(--text-muted);margin-bottom:4px;line-height:1.3">${item.questionText}</div>
        <div style="font-size:0.82rem;font-weight:600;color:var(--text-primary)">
          <span style="color:var(--accent-purple)">${p1}</span>: ${p1Ans}
        </div>
        ${!item.isMatch ? `<div style="font-size:0.82rem;font-weight:600;color:var(--text-secondary)"><span style="color:var(--accent-blue)">${p2}</span>: ${p2Ans}</div>` : ''}
      </div>
    `;

    container.appendChild(div);
  });
}

function buildShareCard(score, archetype, p1, p2) {
  const card = document.getElementById('shareCardPreview');
  if (!card) return;

  card.style.background = `linear-gradient(135deg, ${archetype.gradientFrom}33 0%, ${archetype.gradientTo}22 100%), linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)`;

  card.innerHTML = `
    <div style="font-size:0.65rem;letter-spacing:0.15em;text-transform:uppercase;color:rgba(255,255,255,0.4);margin-bottom:12px;">MatchyOut — Friendship Test</div>
    <div style="font-size:3.5rem;margin-bottom:8px">${archetype.emoji}</div>
    <div style="font-size:1.4rem;font-family:'Outfit',sans-serif;font-weight:800;color:white;margin-bottom:4px">${score}%</div>
    <div style="font-size:0.9rem;font-weight:700;color:${archetype.color};margin-bottom:12px">${archetype.name}</div>
    <div style="font-size:0.78rem;color:rgba(255,255,255,0.6);margin-bottom:16px;line-height:1.5">"${archetype.shortDesc}"</div>
    <div style="display:flex;align-items:center;justify-content:center;gap:8px">
      <div style="background:rgba(255,255,255,0.1);border-radius:20px;padding:4px 12px;font-size:0.75rem;font-weight:600">💜 ${p1}</div>
      <span style="font-size:0.7rem;color:rgba(255,255,255,0.4)">×</span>
      <div style="background:rgba(255,255,255,0.1);border-radius:20px;padding:4px 12px;font-size:0.75rem;font-weight:600">💙 ${p2}</div>
    </div>
  `;
}

// ================================================================
// UTILITY HELPERS
// ================================================================
function hexToRgb(hex) {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}`
    : '139, 92, 246';
}

// ================================================================
// APP INIT
// ================================================================
function init() {
  // Check URL for join param
  const params = new URLSearchParams(location.search);
  const joinCode = params.get('join');

  // Start on landing
  Router.go('screen-landing');
  initLandingScreen();

  // If there's a join code, prepare join screen auto-redirect
  if (joinCode) {
    setTimeout(() => {
      Router.go('screen-join');
      initJoinScreen();
    }, 100);
  }
}

// Run when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
