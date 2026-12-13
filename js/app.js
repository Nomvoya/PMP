(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ---------- Progres ---------- */
const MODULES = {
    1: ['pengertian', 'tujuan', 'landasan', 'regulasi', 'kuis'],
    2: ['hvr', 'tahap', 'temukan', 'risiko', 'kendali', 'near', 'kuis'],
    3: ['apd-lihat', 'apd-latihan', 'kuis'],
    4: ['prosedur', 'skenario', 'kuis']
};
const STORE = 'k3-bongkar-muat-progress';
const QUIZ_STORE = 'k3-bongkar-muat-quiz-results';
const READ_STORE = 'k3-bongkar-muat-read-items';
const SIM_STORE = 'k3-bongkar-muat-sim';

let progress = (() => { try { const p = JSON.parse(localStorage.getItem(STORE)); if (p && typeof p === 'object') return p; } catch (e) {} return {}; })();
const save = () => { try { localStorage.setItem(STORE, JSON.stringify(progress)); } catch (e) {} };

let readItems = (() => { try { const r = JSON.parse(localStorage.getItem(READ_STORE)); if (r && typeof r === 'object') return r; } catch (e) {} return {}; })();
const getReadItems = bucket => Array.isArray(readItems[bucket]) ? readItems[bucket] : [];
const saveReadItem = (bucket, id) => {
    const list = readItems[bucket] = Array.isArray(readItems[bucket]) ? readItems[bucket] : [];
    if (!list.includes(id)) {
        list.push(id);
        try { localStorage.setItem(READ_STORE, JSON.stringify(readItems)); } catch (e) {}
    }
};

const getSimStats = () => {
    try {
        const s = JSON.parse(localStorage.getItem(SIM_STORE));
        if (s && typeof s === 'object') return s;
    } catch (e) {}
    return {};
};
const updateSimStats = patch => {
    const cur = getSimStats();
    const next = Object.assign({}, cur, patch);
    try { localStorage.setItem(SIM_STORE, JSON.stringify(next)); } catch (e) {}
    updateScoreUI();
};

let quizResults = (() => { try { const r = JSON.parse(localStorage.getItem(QUIZ_STORE)); if (r && typeof r === 'object') return r; } catch (e) {} return {}; })();
const saveQuizResult = (key, score, total, passed) => {
    if (!key) return;
    const previous = quizResults[key] || { attempts: 0, bestScore: 0, bestTotal: total, bestPassed: false };
    const prevBest = Number.isFinite(previous.bestScore) ? previous.bestScore : (previous.score || 0);
    const bestScore = Math.max(prevBest, score);
    const bestPassed = Boolean(previous.bestPassed || previous.passed || passed);
    quizResults[key] = {
        score,
        total,
        passed,
        bestScore,
        bestTotal: total,
        bestPassed,
        attempts: (previous.attempts || 0) + 1
    };
    try { localStorage.setItem(QUIZ_STORE, JSON.stringify(quizResults)); } catch (e) {}
    updateScoreUI();
};

function getGamificationScore() {
    // 1. Poin Materi & Latihan Interaktif (15 poin per langkah non-kuis yang selesai)
    let learningSteps = 0;
    [1, 2, 3, 4].forEach(m => {
        const steps = (progress[m] || []).filter(k => k !== 'kuis' && MODULES[m].includes(k));
        learningSteps += steps.length;
    });
    const learningPoints = learningSteps * 15;

    // 2. Poin Kuis (M1-M4: 20 poin/benar, Kuis Akhir: 25 poin/benar — pakai skor terbaik)
    const modQuizKeys = ['m1', 'm2', 'm3', 'm4'];
    let quizPoints = 0;
    let totalCorrect = 0;
    let totalAnswered = 0;
    modQuizKeys.forEach(key => {
        const r = quizResults[key];
        if (r && r.total) {
            const best = Number.isFinite(r.bestScore) ? r.bestScore : (r.score || 0);
            quizPoints += best * 20;
            totalCorrect += best;
            totalAnswered += r.total;
        }
    });
    const finalRes = quizResults.final;
    if (finalRes && finalRes.total) {
        const best = Number.isFinite(finalRes.bestScore) ? finalRes.bestScore : (finalRes.score || 0);
        quizPoints += best * 25;
        totalCorrect += best;
        totalAnswered += finalRes.total;
    }

    // 3. Bonus Poin Simulasi (K3 Walk + Skenario Satu Shift di Gudang)
    const sim = getSimStats();
    const walkLevels = Math.min(5, sim.walkLevelsDone || 0);
    const walkScore = Math.min(100, sim.walkBestScore || 0);
    const walkPoints = walkLevels * 10 + Math.round(walkScore * 0.5);
    const scenDone = Boolean(sim.scenarioDone || (progress[4] || []).includes('skenario'));
    const scenHp = Math.min(3, sim.scenarioBestHp || 0);
    const scenPoints = scenDone ? (25 + scenHp * 10) : 0;
    const simPoints = walkPoints + scenPoints;

    // 4. Skill Tree 4 Cabang Kompetensi RPG (0–100%)
    const quizPct = key => {
        const r = quizResults[key];
        if (!r || !r.total) return 0;
        const best = Number.isFinite(r.bestScore) ? r.bestScore : (r.score || 0);
        return Math.min(100, Math.round((best / r.total) * 100));
    };
    const skillReg = Math.round(pct(1) * 0.5 + quizPct('m1') * 0.5);
    const skillRisk = Math.round(pct(2) * 0.5 + quizPct('m2') * 0.5);
    const skillApd = Math.round(pct(3) * 0.5 + quizPct('m3') * 0.5);
    const walkPct = Math.round((walkLevels / 5) * 60 + (walkScore / 100) * 40);
    const skillOps = Math.round(pct(4) * 0.4 + quizPct('m4') * 0.35 + walkPct * 0.25);

    const skills = [
        { id: 'reg', code: 'INT', name: 'Regulasi & Prinsip K3', val: skillReg, color: '#3262ad', role: 'Ahli Regulasi K3' },
        { id: 'risk', code: 'PER', name: 'Deteksi & Kendali Risiko', val: skillRisk, color: '#f58b22', role: 'Analis Risiko Lapangan' },
        { id: 'apd', code: 'DEF', name: 'Disiplin & Proteksi APD', val: skillApd, color: '#2f9a56', role: 'Spesialis Proteksi APD' },
        { id: 'ops', code: 'AGI', name: 'Eksekusi & Simulasi K3', val: skillOps, color: '#203d70', role: 'Komandan Operasi Aman' }
    ];

    const avgSkill = Math.round(skills.reduce((s, k) => s + k.val, 0) / skills.length);
    const topSkill = skills.slice().sort((a, b) => b.val - a.val)[0];
    let specTitle = 'Calon Praktisi K3';
    if (avgSkill >= 85 && skills.every(s => s.val >= 75)) specTitle = 'Spesialis K3 Terpadu';
    else if (topSkill.val >= 20) specTitle = topSkill.role;

    const accuracy = totalAnswered ? Math.round((totalCorrect / totalAnswered) * 100) : 0;

    return {
        total: learningPoints + quizPoints + simPoints,
        learningPoints,
        quizPoints,
        simPoints,
        walkLevels,
        walkScore,
        accuracy,
        modules: [1, 2, 3, 4].filter(m => isComplete(m)).length,
        quizzes: [...modQuizKeys, 'final'].filter(key => quizResults[key]).length,
        skills,
        specTitle
    };
}

function getSkillTier(val) {
    if (val >= 85) return 'Lv.3 Ahli';
    if (val >= 55) return 'Lv.2 Terampil';
    if (val >= 20) return 'Lv.1 Siaga';
    return 'Lv.0 Dasar';
}

function initScorePopup() {
    if (!document.getElementById('score-dialog')) {
        const dialog = document.createElement('dialog');
        dialog.id = 'score-dialog';
        dialog.setAttribute('aria-labelledby', 'score-dialog-title');
        dialog.innerHTML = `
            <div class="dlg score-dlg rpg-dlg">
                <div class="dlg-head">
                    <h2 id="score-dialog-title">Profil Kompetensi &amp; Poin K3</h2>
                    <button class="dlg-close" type="button" id="score-dialog-close" aria-label="Tutup">&times;</button>
                </div>

                <div class="rpg-hero">
                    <div class="rpg-hero-left">
                        <span class="rpg-eyebrow">Spesialisasi Dominan</span>
                        <strong id="score-popup-level">Calon Praktisi K3</strong>
                    </div>
                    <div class="rpg-xp-pill">
                        <strong id="score-popup-total">0</strong>
                        <span>POIN</span>
                    </div>
                </div>

                <div class="rpg-kda-grid" aria-label="Ringkasan performa K3">
                    <div class="rpg-kda-box"><strong id="score-popup-acc">0%</strong><span>Akurasi Kuis</span></div>
                    <div class="rpg-kda-box"><strong id="score-popup-modules">0/4</strong><span>Modul Tuntas</span></div>
                    <div class="rpg-kda-box"><strong id="score-popup-sim-badge">+0</strong><span>Bonus Simulasi</span></div>
                </div>

                <div class="rpg-skill-section">
                    <div class="rpg-section-head">
                        <span>Skill Tree Kompetensi K3</span>
                        <small id="score-popup-walk-meta">K3 Walk: 0/5 Level</small>
                    </div>
                    <div class="rpg-skill-list" id="rpg-skill-list"></div>
                </div>

                <div class="score-popup-breakdown">
                    <div><span>Materi &amp; latihan dibaca</span><strong id="score-popup-module-points">0 poin</strong></div>
                    <div><span>Kuis modul &amp; kuis akhir</span><strong id="score-popup-quiz-points">0 poin</strong></div>
                    <div><span>Bonus simulasi (K3 Walk &amp; Shift)</span><strong id="score-popup-sim-points">+0 poin</strong></div>
                </div>
            </div>
        `;
        document.body.appendChild(dialog);
        $('#score-dialog-close').addEventListener('click', () => dialog.close());
        dialog.addEventListener('click', event => {
            if (event.target === dialog) dialog.close();
        });
    }
}

function updateScoreUI() {
    const score = getGamificationScore();

    $$('.score-trophy-button').forEach(button => {
        button.setAttribute('aria-label', `Profil K3: ${score.total} poin (${score.specTitle})`);
        button.title = `${score.specTitle} · ${score.total} poin`;
        const value = $('[data-score-value]', button);
        if (value) value.textContent = score.total;
    });

    const popupTotal = $('#score-popup-total');
    if (popupTotal) {
        popupTotal.textContent = score.total;
        $('#score-popup-level').textContent = score.specTitle;
        $('#score-popup-acc').textContent = `${score.accuracy}%`;
        $('#score-popup-modules').textContent = `${score.modules}/4`;
        $('#score-popup-sim-badge').textContent = `+${score.simPoints}`;
        $('#score-popup-module-points').textContent = `${score.learningPoints} poin`;
        $('#score-popup-quiz-points').textContent = `${score.quizPoints} poin`;
        $('#score-popup-sim-points').textContent = `+${score.simPoints} poin`;
        const walkMeta = $('#score-popup-walk-meta');
        if (walkMeta) walkMeta.textContent = `K3 Walk: ${score.walkLevels}/5 Level (${score.walkScore} skor)`;

        const list = $('#rpg-skill-list');
        if (list) {
            list.innerHTML = score.skills.map(s => `
                <div class="rpg-skill-row">
                    <span class="rpg-skill-code" style="background:${s.color}">${s.code}</span>
                    <div class="rpg-skill-body">
                        <div class="rpg-skill-top">
                            <strong>${s.name}</strong>
                            <span>${getSkillTier(s.val)} &middot; ${s.val}%</span>
                        </div>
                        <div class="rpg-skill-bar"><i style="width:${s.val}%;background:${s.color}"></i></div>
                    </div>
                </div>
            `).join('');
        }
    }
}

function initScoreUI() {
    initScorePopup();

    $$('.app-bar .app-nav').forEach(nav => {
        if (nav.querySelector('.score-trophy-button')) return;
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'score-trophy-button';
        button.innerHTML = '<span class="score-trophy-icon" aria-hidden="true">🏆</span><strong data-score-value>0</strong>';
        button.addEventListener('click', () => {
            updateScoreUI();
            const dialog = document.getElementById('score-dialog');
            if (dialog && !dialog.open) dialog.showModal();
        });
        nav.appendChild(button);
    });
    updateScoreUI();
}
const done = m => (progress[m] || []).filter(k => MODULES[m].includes(k)).length;
const pct = m => Math.round(100 * done(m) / MODULES[m].length);
const isComplete = m => done(m) === MODULES[m].length;

/* ---------- Update Progres Header Modul Real-Time ---------- */
function updateModuleProgressUI() {
    [1, 2, 3, 4].forEach(m => {
        const p = pct(m);
        $$(`[data-mod-pct="${m}"]`).forEach(el => el.textContent = p + '%');
        $$(`[data-mod-fill="${m}"]`).forEach(el => el.style.width = p + '%');
    });
}

function mark(m, k) {
    const a = progress[m] = progress[m] || [];
    if (!a.includes(k)) { 
        a.push(k); 
        save(); 
        renderMenu(); 
    }
    updateModuleProgressUI();
    updateScoreUI();
}

/* ---------- Logika Penguncian Modul Linear ---------- */
function renderMenu() {
    let completed = 0;
    let prevComplete = true; // Modul 1 selalu terbuka pertama kali

    $$('.module-card').forEach(card => {
        const m = parseInt(card.dataset.module, 10);
        const p = pct(m);
        const full = isComplete(m);
        if (full) completed++;

        const pctEl = $('[data-pct]', card); if (pctEl) pctEl.textContent = p + '%';
        const fillEl = $('[data-fill]', card); if (fillEl) fillEl.style.width = p + '%';
        const badgeEl = $('.badge-done', card); if (badgeEl) badgeEl.hidden = !full;
        
        const btnEl = $('.btn', card);
        if (btnEl) {
            if (m === 1 || prevComplete) {
                btnEl.disabled = false;
                btnEl.textContent = full ? 'Ulangi' : (p > 0 ? 'Lanjutkan' : 'Buka');
            } else {
                btnEl.disabled = true;
                btnEl.textContent = 'Terkunci 🔒';
            }
        }
        prevComplete = full;
    });

    const ot = $('#overall-text'); if (ot) ot.textContent = `Progres keseluruhan: ${completed} dari 4 modul`;
    const of = $('#overall-fill'); if (of) of.style.width = (completed * 25) + '%';
    
    // Kuis Akhir tetap mensyaratkan semua modul selesai.
    const fin = $('#btn-final');
    if (fin) {
        fin.disabled = completed < 4;
        fin.textContent = completed < 4 ? 'Kuis Akhir (terkunci 🔒)' : 'Mulai Kuis Akhir';
        if (completed === 4) fin.classList.add('hint-pulse');
        else fin.classList.remove('hint-pulse');
    }

    const simBtn = $('.sim-card .btn');
    if (simBtn) {
        simBtn.disabled = false;
        simBtn.textContent = 'Main K3 Walk';
    }
}

/* ---------- Navigasi File ---------- */
const SCENE_FILE_MAP = {
    'scene-01': 'index.html',
    'scene-02': 'beranda.html',
    'scene-17': 'beranda.html#scene-17',
    'scene-17b': 'beranda.html#scene-17b',
    'scene-18': 'beranda.html#scene-18',
    'scene-03': 'modul1.html',
    'scene-03b': 'modul1.html#scene-03b',
    'scene-04': 'modul1.html#scene-04',
    'scene-04b': 'modul1.html#scene-04b',
    'scene-05': 'modul1.html#scene-05',
    'scene-06': 'modul2.html',
    'scene-07': 'modul2.html#scene-07',
    'scene-08': 'modul2.html#scene-08',
    'scene-09': 'modul2.html#scene-09',
    'scene-10': 'modul2.html#scene-10',
    'scene-11': 'modul2.html#scene-11',
    'scene-11b': 'modul2.html#scene-11b',
    'scene-12': 'modul3.html',
    'scene-13': 'modul3.html#scene-13',
    'scene-13q': 'modul3.html#scene-13q',
    'scene-14': 'modul4.html',
    'scene-15': 'modul4.html#scene-15',
    'scene-16': 'modul4.html#scene-16',
    'scene-16q': 'modul4.html#scene-16q',
    'scene-game': 'game.html'
};

const onEnter = {};
const sceneHistory = [];
let isNavigatingBack = false;

function goTo(id) {
    const target = document.getElementById(id);
    if (target && target.classList.contains('scene')) {
        const cur = document.querySelector('.scene.active');
        if (!isNavigatingBack && cur && cur.id !== id) {
            sceneHistory.push(cur.id);
        }
        if (cur && cur.id !== id) {
            cur.querySelectorAll('video').forEach(video => video.pause());
            cur.querySelectorAll('iframe[data-src]').forEach(frame => {
                if (frame.getAttribute('src') !== 'about:blank') {
                    frame.setAttribute('src', 'about:blank');
                }
            });
        }
        $$('.scene').forEach(s => s.classList.toggle('active', s.id === id));
        window.scrollTo(0, 0);
        if (onEnter[id]) onEnter[id]();
        updateModuleProgressUI();
    } else {
        const dest = SCENE_FILE_MAP[id] || 'beranda.html';
        window.location.href = dest;
    }
}

function goBack() {
    if (sceneHistory.length > 0) {
        const prev = sceneHistory.pop();
        isNavigatingBack = true;
        goTo(prev);
        isNavigatingBack = false;
    } else {
        goTo('scene-02');
    }
}

$$('.app-bar .brand').forEach(brand => {
    brand.setAttribute('role', 'link');
    brand.setAttribute('tabindex', '0');
    brand.setAttribute('aria-label', 'Kembali ke Pilih Modul');
});

/* ---------- Konfigurasi Dialog Persiapan Kuis (Sesuai Desain K3 Walk) ---------- */
const QUIZ_PREP_CONFIG = {
    'scene-05': {
        title: 'K3 BONGKAR MUAT',
        subtitle: 'LEVEL 1: EVALUASI PRINSIP DASAR K3',
        head: 'Petunjuk Kuis',
        rules: [
            'Pilih <b>1 jawaban paling tepat</b> dari 5 soal pilihan ganda seputar prinsip dasar K3.',
            '<b>Baca pertanyaan dengan teliti</b> sebelum mengonfirmasi pilihan jawaban Anda.',
            '<b>Pembahasan dan koreksi</b> akan langsung ditampilkan setelah memilih jawaban.'
        ],
        btnStart: 'MULAI KUIS',
        btnBack: 'Kembali ke Materi'
    },
    'scene-11b': {
        title: 'K3 BONGKAR MUAT',
        subtitle: 'LEVEL 2: EVALUASI BAHAYA & RISIKO',
        head: 'Petunjuk Kuis',
        rules: [
            'Terdiri dari <b>5 soal evaluasi</b> seputar bahaya, penilaian risiko, dan tindakan darurat.',
            'Analisis setiap <b>kondisi di area bongkar muat</b> sebelum menentukan tindakan.',
            'Selesaikan kuis ini untuk <b>menuntaskan capaian Modul 2</b>.'
        ],
        btnStart: 'MULAI KUIS',
        btnBack: 'Kembali ke Materi'
    },
    'scene-15': {
        title: 'K3 BONGKAR MUAT',
        subtitle: 'LEVEL 4: KUIS SKENARIO AMAN',
        head: 'Petunjuk Skenario',
        rules: [
            'Anda akan menghadapi <b>skenario interaktif di dekat forklift yang bermanuver</b>.',
            'Tentukan <b>tindakan paling aman</b> sesuai 5 prosedur kerja baku.',
            'Keputusan Anda menentukan hasil: <b>tindakan aman atau insiden near-miss</b>.'
        ],
        btnStart: 'MULAI SKENARIO',
        btnBack: 'Kembali ke Materi'
    },
    'scene-13q': {
        title: 'K3 BONGKAR MUAT',
        subtitle: 'LEVEL 3: KUIS PILIHAN APD',
        head: 'Petunjuk Kuis',
        rules: [
            'Jawab <b>5 soal pilihan ganda</b> tentang APD wajib untuk pekerjaan bongkar muat.',
            'Pilih satu jawaban paling tepat pada setiap pertanyaan.',
            'Pembahasan akan muncul setelah kamu memilih jawaban.'
        ],
        btnStart: 'MULAI KUIS',
        btnBack: 'Kembali ke Latihan APD'
    },
    'scene-16q': {
        title: 'K3 BONGKAR MUAT',
        subtitle: 'LEVEL 4: KUIS FORMATIF MODUL 4',
        head: 'Petunjuk Kuis',
        rules: [
            'Jawab <b>5 soal pilihan ganda</b> tentang prosedur kerja aman bongkar muat.',
            'Pilih satu jawaban paling tepat pada setiap pertanyaan.',
            'Selesaikan kuis dengan minimal 3 jawaban benar untuk menuntaskan Modul 4.'
        ],
        btnStart: 'MULAI KUIS',
        btnBack: 'Kembali ke Skenario'
    },
    'scene-18': {
        title: 'K3 BONGKAR MUAT',
        subtitle: 'EVALUASI AKHIR KOMPREHENSIF',
        head: 'Petunjuk Kuis Akhir',
        rules: [
            'Evaluasi menyeluruh mencakup pemahaman dari <b>Modul 1 hingga Modul 4</b>.',
            'Jawab <b>10 soal</b> (4 studi kasus dari masing-masing modul &amp; 6 soal penerapan teori).',
            'Selesaikan dengan baik untuk mendapatkan <b>Lencana Pekerja Siaga K3</b>.'
        ],
        btnStart: 'MULAI KUIS AKHIR',
        btnBack: 'Kembali ke Beranda'
    }
};

let pendingQuiz = null;

function initQuizPrepModal() {
    if (document.getElementById('quiz-prep-modal')) return;

    const modal = document.createElement('div');
    modal.id = 'quiz-prep-modal';
    modal.className = 'quiz-prep-backdrop';
    modal.setAttribute('hidden', '');
    modal.innerHTML = `
        <div class="quiz-prep-card" role="dialog" aria-modal="true" aria-labelledby="quiz-prep-title">
            <button type="button" class="quiz-prep-close" id="quiz-prep-close" aria-label="Tutup dialog">&times;</button>
            <h1 class="quiz-prep-title" id="quiz-prep-title">K3 BONGKAR MUAT</h1>
            <p class="quiz-prep-kicker" id="quiz-prep-kicker">LEVEL 1: PRE-CHECK APD MANDIRI</p>
            
            <div class="quiz-prep-box">
                <p class="quiz-prep-box-head">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="4" width="14" height="17" rx="2.5"/><path d="M9 4V3h6v1M9 11h6M9 15h6"/></svg>
                    <span id="quiz-prep-inst-title">Petunjuk Kuis</span>
                </p>
                <div id="quiz-prep-rules" class="quiz-prep-rules"></div>
            </div>

            <button type="button" class="quiz-prep-btn-start" id="quiz-prep-btn-start">MULAI KUIS</button>
            <button type="button" class="quiz-prep-btn-back" id="quiz-prep-btn-back">Kembali ke Materi</button>
        </div>
    `;
    document.body.appendChild(modal);

    const closeBtn = document.getElementById('quiz-prep-close');
    if (closeBtn) closeBtn.addEventListener('click', closeQuizPrepModal);

    const backBtn = document.getElementById('quiz-prep-btn-back');
    if (backBtn) backBtn.addEventListener('click', closeQuizPrepModal);

    const startBtn = document.getElementById('quiz-prep-btn-start');
    if (startBtn) {
        startBtn.addEventListener('click', () => {
            if (!pendingQuiz) return;
            const target = pendingQuiz.target;
            const markData = pendingQuiz.mark;
            closeQuizPrepModal();
            if (markData) {
                const [m, k] = markData.split(':');
                mark(m, k);
            }
            goTo(target);
        });
    }

    modal.addEventListener('click', e => {
        if (e.target === modal) closeQuizPrepModal();
    });

    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && modal.classList.contains('active')) {
            closeQuizPrepModal();
        }
    });
}

function openQuizPrepModal(targetScene, markData) {
    const cfg = QUIZ_PREP_CONFIG[targetScene];
    if (!cfg) {
        if (markData) { const [m, k] = markData.split(':'); mark(m, k); }
        goTo(targetScene);
        return;
    }

    initQuizPrepModal();

    pendingQuiz = { target: targetScene, mark: markData };

    const modal = document.getElementById('quiz-prep-modal');
    if (!modal) return;

    // Pause video jika sedang aktif berputar
    const activeVideo = document.querySelector('video');
    if (activeVideo && !activeVideo.paused) {
        try { activeVideo.pause(); } catch (e) {}
    }

    const titleEl = document.getElementById('quiz-prep-title');
    const kickerEl = document.getElementById('quiz-prep-kicker');
    const instTitleEl = document.getElementById('quiz-prep-inst-title');
    const rulesEl = document.getElementById('quiz-prep-rules');
    const btnStart = document.getElementById('quiz-prep-btn-start');
    const btnBack = document.getElementById('quiz-prep-btn-back');

    if (titleEl) titleEl.innerHTML = cfg.title || 'K3 BONGKAR MUAT';
    if (kickerEl) kickerEl.textContent = cfg.subtitle || 'EVALUASI K3';
    if (instTitleEl) instTitleEl.textContent = cfg.head || 'Petunjuk Kuis';
    
    if (rulesEl && Array.isArray(cfg.rules)) {
        rulesEl.innerHTML = cfg.rules.map((r, i) => `
            <div class="quiz-prep-rule-item">
                <span class="quiz-prep-rule-num">${i + 1}.</span>
                <span class="quiz-prep-rule-text">${r}</span>
            </div>
        `).join('');
    }

    if (btnStart) btnStart.textContent = cfg.btnStart || 'MULAI KUIS';
    if (btnBack) btnBack.textContent = cfg.btnBack || 'Kembali ke Materi';

    modal.classList.add('active');
    modal.removeAttribute('hidden');
    document.body.style.overflow = 'hidden';
}

function closeQuizPrepModal() {
    const modal = document.getElementById('quiz-prep-modal');
    if (!modal) return;
    modal.classList.remove('active');
    setTimeout(() => {
        modal.setAttribute('hidden', '');
        document.body.style.overflow = '';
    }, 200);
    pendingQuiz = null;
}

/* ---------- Local User Profile & Login Modal ---------- */
const USER_STORE = 'k3_user_profile';
let pendingLoginCallback = null;

function getUserProfile() {
    try {
        const u = JSON.parse(localStorage.getItem(USER_STORE));
        if (u && typeof u === 'object' && u.name) return u;
    } catch (e) {}
    return null;
}

function saveUserProfile(profile) {
    try {
        localStorage.setItem(USER_STORE, JSON.stringify(profile));
    } catch (e) {}
    updateUserProfileUI();
}

function initLoginModal() {
    if (document.getElementById('login-modal')) return;

    const modal = document.createElement('div');
    modal.id = 'login-modal';
    modal.className = 'quiz-prep-backdrop';
    modal.setAttribute('hidden', '');
    modal.innerHTML = `
        <div class="quiz-prep-card login-card" role="dialog" aria-modal="true" aria-labelledby="login-title">
            <button type="button" class="quiz-prep-close" id="login-close" aria-label="Tutup dialog">&times;</button>
            <h1 class="quiz-prep-title" id="login-title">K3 <span>BONGKAR MUAT</span></h1>
            <p class="quiz-prep-kicker" id="login-kicker">DATA PESERTA &amp; SERTIFIKASI</p>
            
            <form id="login-form" class="login-form" style="width:100%" onsubmit="return false;">
                <div class="quiz-prep-box login-box">
                    <p class="quiz-prep-box-head">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2.5"/><path d="M15 8h2M15 12h2M7 16c0-1.5 1.5-2.5 3-2.5s3 1 3 2.5"/></svg>
                        <span>Identitas Pekerja</span>
                    </p>
                    <div class="login-fields">
                        <div class="login-field">
                            <label for="login-name">Nama Lengkap Pekerja * <small style="color:var(--muted);font-weight:normal">(Wajib untuk sertifikat)</small></label>
                            <input type="text" id="login-name" class="login-input" placeholder="Masukkan nama lengkap Anda" required autocomplete="name">
                            <span id="login-error" class="login-error" style="display:none;">Nama lengkap wajib diisi untuk penerbitan sertifikat.</span>
                        </div>
                        <div class="login-field">
                            <label for="login-id">Nomor Induk / NIK Karyawan <small style="color:var(--muted);font-weight:normal">(Opsional)</small></label>
                            <input type="text" id="login-id" class="login-input" placeholder="Contoh: PEG-2026-089">
                        </div>
                        <div class="login-field">
                            <label for="login-unit">Divisi / Unit Kerja</label>
                            <select id="login-unit" class="login-input login-select">
                                <option value="Operasional Bongkar Muat">Operasional Bongkar Muat</option>
                                <option value="Operator Forklift &amp; Alat Berat">Operator Forklift &amp; Alat Berat</option>
                                <option value="Logistik &amp; Pergudangan">Logistik &amp; Pergudangan</option>
                                <option value="Pengawas &amp; Tim K3">Pengawas &amp; Tim K3</option>
                                <option value="Umum / Tamu / Magang">Umum / Tamu / Magang</option>
                            </select>
                        </div>
                    </div>
                </div>

                <button type="submit" class="quiz-prep-btn-start" id="login-btn-submit">MASUK &amp; MULAI</button>
                <button type="button" class="quiz-prep-btn-back" id="login-btn-cancel">Batal</button>
            </form>
        </div>
    `;
    document.body.appendChild(modal);

    const closeBtn = document.getElementById('login-close');
    if (closeBtn) closeBtn.addEventListener('click', closeLoginModal);

    const cancelBtn = document.getElementById('login-btn-cancel');
    if (cancelBtn) cancelBtn.addEventListener('click', closeLoginModal);

    modal.addEventListener('click', e => {
        if (e.target === modal) closeLoginModal();
    });

    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && modal.classList.contains('active')) {
            closeLoginModal();
        }
    });

    const form = document.getElementById('login-form');
    if (form) {
        form.addEventListener('submit', handleLoginSubmit);
    }
}

function handleLoginSubmit(e) {
    if (e) e.preventDefault();
    const nameInput = document.getElementById('login-name');
    const idInput = document.getElementById('login-id');
    const unitInput = document.getElementById('login-unit');
    const errorEl = document.getElementById('login-error');

    const name = nameInput ? nameInput.value.trim() : '';
    if (!name) {
        if (errorEl) errorEl.style.display = 'block';
        if (nameInput) {
            nameInput.focus();
            nameInput.style.borderColor = 'var(--red)';
        }
        return;
    }

    if (errorEl) errorEl.style.display = 'none';
    if (nameInput) nameInput.style.borderColor = '';

    const id = idInput && idInput.value.trim() ? idInput.value.trim() : 'PEG-' + Math.floor(1000 + Math.random() * 9000);
    const unit = unitInput && unitInput.value ? unitInput.value : 'Operasional Bongkar Muat';
    const date = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });

    saveUserProfile({ name, id, unit, date });
    closeLoginModal();

    if (typeof pendingLoginCallback === 'function') {
        const cb = pendingLoginCallback;
        pendingLoginCallback = null;
        cb();
    } else {
        goTo('scene-02');
    }
}

function openLoginModal(callback) {
    initLoginModal();
    pendingLoginCallback = callback || null;

    const modal = document.getElementById('login-modal');
    if (!modal) return;

    const currentProfile = getUserProfile();
    const nameInput = document.getElementById('login-name');
    const idInput = document.getElementById('login-id');
    const unitInput = document.getElementById('login-unit');
    const errorEl = document.getElementById('login-error');
    const submitBtn = document.getElementById('login-btn-submit');

    if (errorEl) errorEl.style.display = 'none';
    if (nameInput) nameInput.style.borderColor = '';

    if (currentProfile) {
        if (nameInput) nameInput.value = currentProfile.name;
        if (idInput) idInput.value = currentProfile.id || '';
        if (unitInput && currentProfile.unit) unitInput.value = currentProfile.unit;
        if (submitBtn) submitBtn.textContent = 'LANJUTKAN & MULAI';
    } else {
        if (nameInput) nameInput.value = '';
        if (idInput) idInput.value = '';
        if (submitBtn) submitBtn.textContent = 'MASUK & MULAI';
    }

    modal.classList.add('active');
    modal.removeAttribute('hidden');
    document.body.style.overflow = 'hidden';

    setTimeout(() => {
        if (nameInput) nameInput.focus();
    }, 100);
}

function closeLoginModal() {
    const modal = document.getElementById('login-modal');
    if (!modal) return;
    modal.classList.remove('active');
    setTimeout(() => {
        modal.setAttribute('hidden', '');
        document.body.style.overflow = '';
    }, 200);
    pendingLoginCallback = null;
}

function updateUserProfileUI() {
    const profile = getUserProfile();
    const userName = profile ? profile.name : 'Pekerja K3';
    const userId = profile ? profile.id : 'PEG-2026';
    const userUnit = profile ? profile.unit : 'Operasional Bongkar Muat';
    const userDate = profile ? profile.date : new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });

    // Update greeting di beranda
    const greetingEl = document.getElementById('greeting-user-name');
    if (greetingEl) greetingEl.textContent = userName;

    // Update elemen sertifikat di Scene 17b
    const certName = document.getElementById('cert-user-name');
    if (certName) certName.textContent = userName;

    const certId = document.getElementById('cert-user-id');
    if (certId) certId.textContent = userId;

    const certUnit = document.getElementById('cert-user-unit');
    if (certUnit) certUnit.textContent = userUnit;

    const certDate = document.getElementById('cert-date');
    if (certDate) certDate.textContent = userDate;

    const certNo = document.getElementById('cert-no');
    if (certNo) {
        const hash = Math.abs(userName.split('').reduce((a, b) => { a = ((a << 5) - a) + b.charCodeAt(0); return a & a; }, 0));
        certNo.textContent = `K3-PEG/${new Date().getFullYear()}/${String(hash % 9000 + 1000)}`;
    }

    const menuName = document.getElementById('menu-profile-name');
    const menuId = document.getElementById('menu-profile-id');
    if (menuName) menuName.textContent = userName;
    if (menuId) menuId.textContent = profile?.id || 'Profil belum diisi';
}

function initSideMenu() {
    const appBars = document.querySelectorAll('.app-bar');
    if (!appBars.length) return;

    const menuIcon = `
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
             stroke="currentColor" stroke-width="2.6" stroke-linecap="round"
             stroke-linejoin="round" aria-hidden="true">
            <line x1="3" y1="6" x2="21" y2="6"></line>
            <line x1="3" y1="12" x2="21" y2="12"></line>
            <line x1="3" y1="18" x2="21" y2="18"></line>
        </svg>`;

    appBars.forEach(bar => {
        const nav = bar.querySelector('.app-nav');
        const brand = bar.querySelector('.brand');
        if (!nav) return;
        bar.classList.add('has-side-menu');
        let trigger = nav.querySelector('.btn-menu');
        if (!trigger) {
            trigger = document.createElement('button');
            trigger.className = 'btn btn-menu';
            nav.prepend(trigger);
        }
        if (brand) {
            brand.parentNode.insertBefore(trigger, brand);
        }
        trigger.removeAttribute('data-go');
        trigger.setAttribute('type', 'button');
        trigger.setAttribute('data-menu-toggle', '');
        trigger.setAttribute('title', 'Buka menu');
        trigger.setAttribute('aria-label', 'Buka menu');
        trigger.setAttribute('aria-expanded', 'false');
        trigger.innerHTML = menuIcon;
    });

    if (document.getElementById('side-menu')) return;

    const layer = document.createElement('div');
    layer.id = 'side-menu';
    layer.innerHTML = `
        <button class="side-menu-backdrop" type="button" data-menu-close aria-label="Tutup menu"></button>
        <aside class="side-menu-panel" role="dialog" aria-modal="true" aria-labelledby="side-menu-title">
            <div class="side-menu-head">
                <div>
                    <span class="side-menu-kicker">MENU UTAMA</span>
                    <h2 id="side-menu-title">K3 Bongkar Muat</h2>
                </div>
                <button class="side-menu-close" type="button" data-menu-close aria-label="Tutup menu">&times;</button>
            </div>
            <div class="side-menu-profile">
                <span class="side-menu-avatar" aria-hidden="true">K3</span>
                <div>
                    <strong id="menu-profile-name">Pekerja K3</strong>
                    <small id="menu-profile-id">Profil belum diisi</small>
                </div>
            </div>
            <nav class="side-menu-links" aria-label="Menu aplikasi">
                <button type="button" data-menu-action="home"><span aria-hidden="true">⌂</span> Beranda</button>
                <button type="button" data-menu-action="cover"><span aria-hidden="true">←</span> Cover / Mulai</button>
                <button type="button" data-menu-action="profile"><span aria-hidden="true">♙</span> Profil Peserta</button>
                <button type="button" data-menu-action="objectives"><span aria-hidden="true">◎</span> Tujuan</button>
                <button type="button" data-menu-action="map"><span aria-hidden="true">▦</span> Peta Belajar</button>
                <button type="button" data-menu-action="developers"><span aria-hidden="true">✦</span> Pengembang</button>
            </nav>
        </aside>`;
    document.body.appendChild(layer);

    const objectivesDialog = document.createElement('dialog');
    objectivesDialog.id = 'objectives-dialog';
    objectivesDialog.className = 'objectives-dialog';
    objectivesDialog.setAttribute('aria-labelledby', 'objectives-title');
    objectivesDialog.innerHTML = `
        <div class="dlg objectives-content">
            <div class="dlg-head">
                <h2 id="objectives-title">Tujuan</h2>
                <button class="dlg-close" type="button" aria-label="Tutup">&times;</button>
            </div>
            <section class="objectives-section" aria-labelledby="objectives-general-title">
                <h3 id="objectives-general-title">Tujuan Umum</h3>
                <p>Meningkatkan pemahaman dan kemampuan peserta dalam menerapkan prinsip keselamatan dan kesehatan kerja (K3) pada aktivitas bongkar muat.</p>
            </section>
            <section class="objectives-section" aria-labelledby="objectives-specific-title">
                <h3 id="objectives-specific-title">Tujuan Khusus</h3>
                <p>Setelah mengikuti pelatihan melalui multimedia interaktif ini, peserta diharapkan mampu:</p>
                <ol>
                    <li>Menjelaskan prinsip dasar K3 dalam aktivitas bongkar muat sesuai dengan prosedur keselamatan kerja.</li>
                    <li>Mengidentifikasi potensi bahaya yang dapat terjadi selama kegiatan bongkar muat.</li>
                    <li>Memilih alat pelindung diri (APD) yang sesuai dengan kondisi pekerjaan.</li>
                    <li>Memilih tindakan yang tepat sesuai dengan prosedur keselamatan kerja.</li>
                </ol>
            </section>
        </div>`;
    document.body.appendChild(objectivesDialog);
    objectivesDialog.querySelector('.dlg-close').addEventListener('click', () => objectivesDialog.close());
    objectivesDialog.addEventListener('click', event => {
        if (event.target === objectivesDialog) objectivesDialog.close();
    });

    const developers = [
        { name: 'Kamelia Haniardi', id: '11016124051', photo: 'assets/pengembang/kamelia.png', fxVideo: 'assets/pengembang/form/kamelia.webm' },
        { name: 'M. Haidar Syarif', id: '11016124093', photo: 'assets/pengembang/haidar.png', fxVideo: 'assets/pengembang/form/sauron-mascot-12s-loop.webm', isSauron: true },
        { name: 'M. Razan Al Hazmi', id: '11016124014', photo: 'assets/pengembang/razan.png', fxVideo: 'assets/pengembang/form/razan.webm' },
        { name: 'Riska Febriana', id: '11016124008', photo: 'assets/pengembang/riska.png', fxVideo: 'assets/pengembang/form/riska.webm' }
    ];
    const bestContributors = [
        { src: 'assets/best contributor/gemini.png', alt: 'Gemini', theme: 'gemini' },
        { src: 'assets/best contributor/claude.png', alt: 'Claude', theme: 'claude' },
        { src: 'assets/best contributor/chatgpt.png', alt: 'ChatGPT', theme: 'chatgpt' }
    ];
    const developersDialog = document.createElement('dialog');
    developersDialog.id = 'developers-dialog';
    developersDialog.setAttribute('aria-labelledby', 'developers-title');
    developersDialog.innerHTML = `
        <div class="dlg developer-dialog-content">
            <div class="dlg-head developer-dialog-head">
                <div>
                    <span class="dev-eyebrow" id="developers-eyebrow">Tim Penyusun</span>
                    <h2 id="developers-title">Pengembang</h2>
                </div>
                <button class="dlg-close" type="button" aria-label="Tutup">&times;</button>
            </div>
            <div class="dev-view-panel" id="dev-view-team">
                <div class="developer-grid">
                    ${developers.map(person => `
                        <article class="developer-card">
                            <div class="developer-photo${person.fxVideo ? ' has-dev-fx' : ''}${person.isSauron ? ' is-sauron-card' : ''}">
                                <img class="developer-photo-base" src="${person.photo}" alt="Foto ${person.name}" loading="lazy">
                                ${person.fxVideo ? `<video class="developer-fx-video" src="${person.fxVideo}" muted loop playsinline preload="auto" aria-hidden="true"></video>` : ''}
                            </div>
                            <h3>${person.name}</h3>
                            <p>${person.id}</p>
                        </article>
                    `).join('')}
                </div>
                <div class="dev-footer-bar">
                    <button type="button" class="dev-switch-btn is-contrib" id="btn-show-contributors">
                        <span class="dev-switch-spark" aria-hidden="true">&#10022;</span>
                        <span>Best Contributor</span>
                        <span class="dev-switch-arrow" aria-hidden="true">&rarr;</span>
                    </button>
                </div>
            </div>
            <div class="dev-view-panel" id="dev-view-contrib" hidden>
                <div class="contrib-showcase">
                    <p class="contrib-lead">Didukung oleh kontributor teknologi AI terbaik dalam pengembangan media ini.</p>
                    <div class="contrib-grid">
                        ${bestContributors.map(item => `
                            <div class="contrib-card is-${item.theme}" title="${item.alt}">
                                <div class="contrib-logo-wrap">
                                    <img src="${item.src}" alt="${item.alt}" loading="lazy">
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
                <div class="dev-footer-bar">
                    <button type="button" class="dev-switch-btn is-back" id="btn-show-team">
                        <span class="dev-switch-arrow" aria-hidden="true">&larr;</span>
                        <span>Kembali ke Pengembang</span>
                    </button>
                </div>
            </div>
        </div>`;
    document.body.appendChild(developersDialog);

    /* Siklus transformasi ke-4 Pengembang (4 detik foto -> 12 detik form WebM -> 4 detik foto)
       + Efek Suar / Searchlight Eye of Sauron di layer paling atas mengikuti arah pandang */
    const fxPhotoBoxes = Array.from(developersDialog.querySelectorAll('.developer-photo.has-dev-fx'));
    const fxVideos = Array.from(developersDialog.querySelectorAll('.developer-fx-video'));
    const sauronBox = developersDialog.querySelector('.developer-photo.is-sauron-card');
    const sauronVideo = sauronBox ? sauronBox.querySelector('.developer-fx-video') : null;
    const devEyebrow = developersDialog.querySelector('#developers-eyebrow');
    const devTitle = developersDialog.querySelector('#developers-title');
    const teamView = developersDialog.querySelector('#dev-view-team');
    const contribView = developersDialog.querySelector('#dev-view-contrib');
    const btnShowContrib = developersDialog.querySelector('#btn-show-contributors');
    const btnShowTeam = developersDialog.querySelector('#btn-show-team');

    const beaconCanvas = document.createElement('canvas');
    beaconCanvas.className = 'sauron-beacon-canvas';
    beaconCanvas.setAttribute('aria-hidden', 'true');
    developersDialog.appendChild(beaconCanvas);
    const beaconCtx = beaconCanvas.getContext('2d');

    /* Keyframe arah pandang persis dari sauron-mascot-12s-loop */
    const SAURON_DURATION = 12.0;
    const SAURON_GAZE = [
        { t: 0.0, x: 0.0, y: 0.0 },
        { t: 1.8, x: 0.0, y: 0.0 },
        { t: 2.35, x: -0.92, y: 0.68 },
        { t: 3.4, x: -0.92, y: 0.68 },
        { t: 4.15, x: 0.92, y: -0.68 },
        { t: 5.4, x: 0.92, y: -0.68 },
        { t: 6.0, x: 0.0, y: -0.92 },
        { t: 7.4, x: 0.0, y: -0.92 },
        { t: 7.95, x: 0.0, y: 0.88 },
        { t: 8.55, x: 0.0, y: 0.88 },
        { t: 9.0, x: -0.92, y: 0.05 },
        { t: 9.6, x: -0.92, y: 0.05 },
        { t: 10.25, x: 0.0, y: 0.0 },
        { t: 12.0, x: 0.0, y: 0.0 }
    ];
    const smooth5 = u => {
        const x = Math.max(0, Math.min(1, u));
        return x * x * x * (x * (x * 6 - 15) + 10);
    };
    const sampleSauronGaze = t => {
        const wt = ((t % SAURON_DURATION) + SAURON_DURATION) % SAURON_DURATION;
        for (let i = 0; i < SAURON_GAZE.length - 1; i++) {
            const k0 = SAURON_GAZE[i], k1 = SAURON_GAZE[i + 1];
            if (wt >= k0.t && wt <= k1.t) {
                const e = smooth5(k1.t > k0.t ? (wt - k0.t) / (k1.t - k0.t) : 0);
                return { x: k0.x + (k1.x - k0.x) * e, y: k0.y + (k1.y - k0.y) * e };
            }
        }
        return { x: 0, y: 0 };
    };

    let fxTimer = 0;
    let fxPauseTimer = 0;
    let beaconRaf = 0;
    let beaconAlpha = 0;
    let beaconTargetAlpha = 0;
    let fxStartMs = 0;

    fxVideos.forEach(v => {
        v.muted = true;
        v.loop = true;
        v.addEventListener('ended', () => {
            if (!developersDialog.open) return;
            v.currentTime = 0;
            v.play().catch(() => {});
        });
    });

    const resizeBeacon = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = window.innerWidth;
        const h = window.innerHeight;
        if (beaconCanvas.width !== Math.round(w * dpr) || beaconCanvas.height !== Math.round(h * dpr)) {
            beaconCanvas.width = Math.round(w * dpr);
            beaconCanvas.height = Math.round(h * dpr);
            beaconCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
    };

    const drawBeaconFrame = now => {
        beaconRaf = 0;
        if (!beaconCtx || !developersDialog.open) {
            if (beaconCtx) beaconCtx.clearRect(0, 0, beaconCanvas.width, beaconCanvas.height);
            return;
        }
        beaconAlpha += (beaconTargetAlpha - beaconAlpha) * 0.085;
        if (beaconAlpha < 0.008 && beaconTargetAlpha === 0) {
            beaconAlpha = 0;
            beaconCtx.clearRect(0, 0, beaconCanvas.width, beaconCanvas.height);
            return;
        }

        resizeBeacon();
        const w = window.innerWidth;
        const h = window.innerHeight;
        beaconCtx.clearRect(0, 0, w, h);

        if (sauronBox && teamView && !teamView.hidden) {
            const rect = sauronBox.getBoundingClientRect();
            const ox = rect.left + rect.width * 0.5;
            const oy = rect.top + rect.height * 0.48;

            const elapsed = sauronVideo && !Number.isNaN(sauronVideo.currentTime) && sauronVideo.currentTime > 0
                ? sauronVideo.currentTime
                : ((now - fxStartMs) / 1000);
            const gaze = sampleSauronGaze(elapsed);
            const mag = Math.min(1, Math.hypot(gaze.x, gaze.y));

            /* Target sorotan menyapu seluruh layar sesuai arah pandang mata */
            const tx = w * 0.5 + gaze.x * (w * 0.44);
            const ty = h * 0.5 + gaze.y * (h * 0.42);
            const dx = tx - ox;
            const dy = ty - oy;
            const angle = Math.atan2(dy, dx);
            const beamLen = Math.max(w, h) * (0.48 + mag * 0.55);

            /* 1. Selubung gelap ringan (dark tapi tidak terlalu gelap) dengan lubang cahaya di area sorotan */
            beaconCtx.save();
            beaconCtx.fillStyle = `rgba(10, 8, 18, ${(0.34 * beaconAlpha).toFixed(3)})`;
            beaconCtx.fillRect(0, 0, w, h);

            beaconCtx.globalCompositeOperation = 'destination-out';
            const spotR = (150 + mag * 90);
            const spotCut = beaconCtx.createRadialGradient(tx, ty, 12, tx, ty, spotR);
            spotCut.addColorStop(0, `rgba(0,0,0,${(0.75 * beaconAlpha).toFixed(3)})`);
            spotCut.addColorStop(0.55, `rgba(0,0,0,${(0.32 * beaconAlpha).toFixed(3)})`);
            spotCut.addColorStop(1, 'rgba(0,0,0,0)');
            beaconCtx.fillStyle = spotCut;
            beaconCtx.beginPath();
            beaconCtx.arc(tx, ty, spotR, 0, Math.PI * 2);
            beaconCtx.fill();

            /* Lubang terang kecil di sekitar mata Sauron sendiri */
            const eyeCut = beaconCtx.createRadialGradient(ox, oy, 10, ox, oy, rect.width * 0.95);
            eyeCut.addColorStop(0, `rgba(0,0,0,${(0.9 * beaconAlpha).toFixed(3)})`);
            eyeCut.addColorStop(1, 'rgba(0,0,0,0)');
            beaconCtx.fillStyle = eyeCut;
            beaconCtx.beginPath();
            beaconCtx.arc(ox, oy, rect.width * 0.95, 0, Math.PI * 2);
            beaconCtx.fill();
            beaconCtx.restore();

            /* 2. Pancaran Suar Cahaya (Volumetric Searchlight Cone) mengikuti arah mata */
            beaconCtx.save();
            beaconCtx.globalCompositeOperation = 'lighter';
            const pulse = 0.92 + 0.08 * Math.sin(now * 0.006);

            if (mag > 0.08) {
                const spread = 0.24 + (1 - mag) * 0.14;
                const x1 = ox + Math.cos(angle - spread) * beamLen;
                const y1 = oy + Math.sin(angle - spread) * beamLen;
                const x2 = ox + Math.cos(angle + spread) * beamLen;
                const y2 = oy + Math.sin(angle + spread) * beamLen;

                const coneGrad = beaconCtx.createLinearGradient(ox, oy, ox + Math.cos(angle) * beamLen, oy + Math.sin(angle) * beamLen);
                coneGrad.addColorStop(0, `rgba(255, 204, 48, ${(0.42 * beaconAlpha * pulse).toFixed(3)})`);
                coneGrad.addColorStop(0.35, `rgba(255, 140, 18, ${(0.24 * beaconAlpha * pulse).toFixed(3)})`);
                coneGrad.addColorStop(0.75, `rgba(255, 75, 40, ${(0.09 * beaconAlpha).toFixed(3)})`);
                coneGrad.addColorStop(1, 'rgba(255, 75, 40, 0)');

                beaconCtx.fillStyle = coneGrad;
                beaconCtx.beginPath();
                beaconCtx.moveTo(ox, oy);
                beaconCtx.lineTo(x1, y1);
                beaconCtx.lineTo(x2, y2);
                beaconCtx.closePath();
                beaconCtx.fill();

                /* Inti berkas cahaya lebih tajam di tengah suar */
                const coreSpread = spread * 0.36;
                const cx1 = ox + Math.cos(angle - coreSpread) * (beamLen * 0.82);
                const cy1 = oy + Math.sin(angle - coreSpread) * (beamLen * 0.82);
                const cx2 = ox + Math.cos(angle + coreSpread) * (beamLen * 0.82);
                const cy2 = oy + Math.sin(angle + coreSpread) * (beamLen * 0.82);
                const coreGrad = beaconCtx.createLinearGradient(ox, oy, ox + Math.cos(angle) * (beamLen * 0.82), oy + Math.sin(angle) * (beamLen * 0.82));
                coreGrad.addColorStop(0, `rgba(255, 232, 130, ${(0.36 * beaconAlpha * pulse).toFixed(3)})`);
                coreGrad.addColorStop(0.5, `rgba(255, 165, 36, ${(0.14 * beaconAlpha).toFixed(3)})`);
                coreGrad.addColorStop(1, 'rgba(255, 140, 0, 0)');
                beaconCtx.fillStyle = coreGrad;
                beaconCtx.beginPath();
                beaconCtx.moveTo(ox, oy);
                beaconCtx.lineTo(cx1, cy1);
                beaconCtx.lineTo(cx2, cy2);
                beaconCtx.closePath();
                beaconCtx.fill();
            }

            /* 3. Sorotan melingkar di titik yang sedang dipantau + pendar hangat di mata */
            const poolR = mag > 0.08 ? 165 : 210;
            const poolGrad = beaconCtx.createRadialGradient(tx, ty, 6, tx, ty, poolR);
            poolGrad.addColorStop(0, `rgba(255, 210, 82, ${(0.24 * beaconAlpha * pulse).toFixed(3)})`);
            poolGrad.addColorStop(0.45, `rgba(255, 136, 20, ${(0.12 * beaconAlpha).toFixed(3)})`);
            poolGrad.addColorStop(1, 'rgba(255, 80, 20, 0)');
            beaconCtx.fillStyle = poolGrad;
            beaconCtx.beginPath();
            beaconCtx.arc(tx, ty, poolR, 0, Math.PI * 2);
            beaconCtx.fill();

            const eyeGlow = beaconCtx.createRadialGradient(ox, oy, 4, ox, oy, rect.width * 0.85);
            eyeGlow.addColorStop(0, `rgba(255, 214, 70, ${(0.34 * beaconAlpha * pulse).toFixed(3)})`);
            eyeGlow.addColorStop(0.5, `rgba(255, 120, 18, ${(0.16 * beaconAlpha).toFixed(3)})`);
            eyeGlow.addColorStop(1, 'rgba(255, 75, 20, 0)');
            beaconCtx.fillStyle = eyeGlow;
            beaconCtx.beginPath();
            beaconCtx.arc(ox, oy, rect.width * 0.85, 0, Math.PI * 2);
            beaconCtx.fill();
            beaconCtx.restore();
        }

        beaconRaf = window.requestAnimationFrame(drawBeaconFrame);
    };

    const ensureBeaconLoop = () => {
        if (!beaconRaf) beaconRaf = window.requestAnimationFrame(drawBeaconFrame);
    };

    const stopDevFx = () => {
        if (fxTimer) {
            window.clearTimeout(fxTimer);
            fxTimer = 0;
        }
        if (fxPauseTimer) {
            window.clearTimeout(fxPauseTimer);
            fxPauseTimer = 0;
        }
        beaconTargetAlpha = 0;
        beaconAlpha = 0;
        if (beaconRaf) {
            window.cancelAnimationFrame(beaconRaf);
            beaconRaf = 0;
        }
        if (beaconCtx) beaconCtx.clearRect(0, 0, beaconCanvas.width, beaconCanvas.height);
        fxPhotoBoxes.forEach(b => b.classList.remove('is-fx-active'));
        fxVideos.forEach(v => {
            try { v.pause(); v.currentTime = 0; } catch (_) {}
        });
    };

    const startDevFx = () => {
        stopDevFx();
        if (!fxPhotoBoxes.length) return;
        const enterForm = () => {
            if (!developersDialog.open || (teamView && teamView.hidden)) return;
            fxStartMs = performance.now();
            fxVideos.forEach(v => {
                try {
                    v.muted = true;
                    v.loop = true;
                    v.currentTime = 0;
                    const p = v.play();
                    if (p && typeof p.catch === 'function') p.catch(() => {});
                } catch (_) {}
            });
            fxPhotoBoxes.forEach(b => b.classList.add('is-fx-active'));
            beaconTargetAlpha = 1;
            ensureBeaconLoop();
            fxTimer = window.setTimeout(returnToPhoto, 12000);
        };
        const returnToPhoto = () => {
            if (!developersDialog.open || (teamView && teamView.hidden)) return;
            fxPhotoBoxes.forEach(b => b.classList.remove('is-fx-active'));
            beaconTargetAlpha = 0;
            ensureBeaconLoop();
            fxPauseTimer = window.setTimeout(() => {
                fxVideos.forEach(v => {
                    if (!developersDialog.open || !fxPhotoBoxes[0]?.classList.contains('is-fx-active')) {
                        try { v.pause(); v.currentTime = 0; } catch (_) {}
                    }
                });
            }, 1150);
            fxTimer = window.setTimeout(enterForm, 4000);
        };
        fxTimer = window.setTimeout(enterForm, 4000);
    };

    const setDevModalView = mode => {
        const isContrib = mode === 'contrib';
        if (teamView) teamView.hidden = isContrib;
        if (contribView) contribView.hidden = !isContrib;
        if (devEyebrow) devEyebrow.textContent = isContrib ? 'Apresiasi Khusus' : 'Tim Penyusun';
        if (devTitle) devTitle.textContent = isContrib ? 'Best Contributor' : 'Pengembang';
        if (isContrib) {
            stopDevFx();
            if (typeof window.gsap !== 'undefined' && contribView) {
                window.gsap.fromTo(contribView.querySelectorAll('.contrib-card'),
                    { y: 14, scale: 0.94, opacity: 0 },
                    { y: 0, scale: 1, opacity: 1, duration: 0.36, stagger: 0.08, ease: 'back.out(1.4)', clearProps: 'transform,opacity' }
                );
            }
        } else if (developersDialog.open) {
            startDevFx();
        }
    };

    const spawnContribParticles = (originEl, specificSrc = null) => {
        if (!originEl || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const rect = originEl.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const sources = specificSrc
            ? [specificSrc]
            : bestContributors.map(c => c.src);
        const count = specificSrc ? 16 : 24;

        /* Tactile punch pada tombol/kartu yang ditekan */
        if (typeof window.gsap !== 'undefined') {
            window.gsap.fromTo(originEl,
                { scale: 0.92, y: 3 },
                { scale: 1, y: 0, duration: 0.34, ease: 'elastic.out(1.2, 0.45)', clearProps: 'transform' }
            );
        }

        let fxLayer = developersDialog.querySelector('.contrib-fx-layer');
        if (!fxLayer) {
            fxLayer = document.createElement('div');
            fxLayer.className = 'contrib-fx-layer';
            fxLayer.setAttribute('aria-hidden', 'true');
            developersDialog.appendChild(fxLayer);
        }

        const particles = [];
        for (let i = 0; i < count; i++) {
            const el = document.createElement('img');
            el.className = 'contrib-spark-logo';
            el.src = sources[i % sources.length];
            el.alt = '';
            el.draggable = false;
            const size = 20 + Math.round(Math.random() * 12);
            el.style.width = `${size}px`;
            el.style.height = `${size}px`;
            fxLayer.appendChild(el);

            /* Ledakan radial ke atas & melebar keluar modal dengan fisika gravitasi */
            const spread = -Math.PI + (Math.random() * Math.PI * 1.15) - 0.075 * Math.PI;
            const speed = 260 + Math.random() * 380;
            particles.push({
                el,
                x: cx + (Math.random() - 0.5) * Math.min(rect.width * 0.5, 60),
                y: cy + (Math.random() - 0.5) * 14,
                vx: Math.cos(spread) * speed * (0.9 + Math.random() * 0.5),
                vy: Math.sin(spread) * speed - (140 + Math.random() * 240),
                rot: (Math.random() - 0.5) * 40,
                vRot: (Math.random() - 0.5) * 520,
                age: 0,
                life: 1.05 + Math.random() * 0.55
            });
        }

        const gravity = 1350;
        let lastTime = performance.now();
        const step = now => {
            const dt = Math.min(0.032, (now - lastTime) / 1000);
            lastTime = now;
            let alive = 0;
            for (const p of particles) {
                if (p.age >= p.life) continue;
                p.age += dt;
                if (p.age >= p.life) {
                    p.el.remove();
                    continue;
                }
                alive++;
                p.vy += gravity * dt;
                p.vx *= 0.992;
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                p.rot += p.vRot * dt;

                const t = p.age / p.life;
                const scale = t < 0.12 ? (0.35 + (t / 0.12) * 0.8) : (t < 0.25 ? 1.15 - ((t - 0.12) / 0.13) * 0.15 : 1);
                const opacity = t > 0.68 ? Math.max(0, 1 - (t - 0.68) / 0.32) : 1;
                p.el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${p.rot.toFixed(1)}deg) scale(${scale.toFixed(2)})`;
                p.el.style.opacity = opacity.toFixed(2);
            }
            if (alive > 0) window.requestAnimationFrame(step);
        };
        window.requestAnimationFrame(step);
    };

    btnShowContrib?.addEventListener('click', () => {
        spawnContribParticles(btnShowContrib);
        setDevModalView('contrib');
    });
    btnShowTeam?.addEventListener('click', () => setDevModalView('team'));
    contribView?.addEventListener('click', event => {
        const card = event.target.closest('.contrib-card');
        if (!card) return;
        const img = card.querySelector('img');
        spawnContribParticles(card, img ? img.getAttribute('src') : null);
    });

    developersDialog.querySelector('.dlg-close').addEventListener('click', () => developersDialog.close());
    developersDialog.addEventListener('click', event => {
        if (event.target === developersDialog) developersDialog.close();
    });
    developersDialog.addEventListener('close', () => {
        stopDevFx();
        setDevModalView('team');
    });

    const setMenuOpen = open => {
        layer.classList.toggle('is-open', open);
        document.body.classList.toggle('menu-open', open);
        document.querySelectorAll('[data-menu-toggle]').forEach(button => {
            button.setAttribute('aria-expanded', String(open));
        });
        if (!open) {
            document.querySelector('[data-menu-toggle]')?.focus();
        }
    };

    document.addEventListener('click', event => {
        const toggle = event.target.closest('[data-menu-toggle]');
        if (toggle) {
            event.preventDefault();
            updateUserProfileUI();
            setMenuOpen(true);
            return;
        }

        if (event.target.closest('[data-menu-close]')) {
            setMenuOpen(false);
            return;
        }

        const action = event.target.closest('[data-menu-action]');
        if (!action) return;
        const kind = action.dataset.menuAction;
        setMenuOpen(false);
        if (kind === 'home') goTo('scene-02');
        if (kind === 'cover') goTo('scene-01');
        if (kind === 'profile') openLoginModal();
        if (kind === 'objectives') objectivesDialog.showModal();
        if (kind === 'map') {
            const mapDialog = document.getElementById('map-dialog');
            if (mapDialog) mapDialog.showModal();
            else goTo('scene-02');
        }
        if (kind === 'developers') {
            developersDialog.showModal();
            startDevFx();
        }
    });

    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && layer.classList.contains('is-open')) setMenuOpen(false);
    });
}

document.addEventListener('click', e => {
    if (e.target.closest('[data-menu-toggle]') || e.target.closest('[data-menu-close]') ||
        e.target.closest('[data-menu-action]')) return;
    const brand = e.target.closest('.app-bar .brand');
    if (brand) {
        goTo('scene-02');
        return;
    }

    const editBtn = e.target.closest('#btn-edit-profile');
    if (editBtn) {
        e.preventDefault();
        openLoginModal();
        return;
    }

    const printBtn = e.target.closest('#btn-print-cert');
    if (printBtn) {
        e.preventDefault();
        window.print();
        return;
    }

    const b = e.target.closest('[data-back]');
    if (b) {
        goBack();
        return;
    }
    const t = e.target.closest('[data-go]');
    if (!t || t.disabled) return;

    const targetScene = t.dataset.go;
    const curScene = document.querySelector('.scene.active');

    // Intersep tombol Mulai di scene-01 (Splash) ke Login Modal
    if (curScene && curScene.id === 'scene-01' && targetScene === 'scene-02') {
        e.preventDefault();
        e.stopPropagation();
        openLoginModal(() => goTo('scene-02'));
        return;
    }

    // Intersep ke dialog persiapan jika target adalah kuis dan pengguna belum berada di kuis tersebut
    if (QUIZ_PREP_CONFIG[targetScene] && (!curScene || curScene.id !== targetScene)) {
        e.preventDefault();
        e.stopPropagation();
        openQuizPrepModal(targetScene, t.dataset.mark);
        return;
    }

    if (t.dataset.mark) { const [m, k] = t.dataset.mark.split(':'); mark(m, k); }
    goTo(t.dataset.go);
});

document.addEventListener('keydown', e => {
    if (e.key !== 'Enter') return;
    const brand = e.target.closest('.app-bar .brand');
    if (brand) {
        e.preventDefault();
        goTo('scene-02');
    }
});

if (window.location.hash) {
    const targetId = window.location.hash.substring(1);
    if (document.getElementById(targetId)) {
        setTimeout(() => goTo(targetId), 0);
    }
}

/* ---------- Tab ---------- */
const tabApi = new Map();
$$('[role="tablist"]').forEach(list => {
    const tabs = $$('[role="tab"]', list), seen = new Set();
    const show = id => {
        tabs.forEach(t => {
            const on = t.dataset.tab === id;
            t.setAttribute('aria-selected', on);
            t.tabIndex = on ? 0 : -1;
            document.getElementById(t.dataset.tab).hidden = !on;
            if (on) {
                seen.add(id);
                t.classList.add('seen');
                if (t.dataset.mark) { const [m, k] = t.dataset.mark.split(':'); mark(m, k); }
            }
        });
        const empty = list.dataset.empty && document.getElementById(list.dataset.empty);
        if (empty) empty.hidden = true;
        if (list.dataset.complete && seen.size === tabs.length) { const [m, k] = list.dataset.complete.split(':'); mark(m, k); }
    };
    tabs.forEach((t, i) => {
        t.addEventListener('click', () => show(t.dataset.tab));
        t.addEventListener('keydown', e => {
            let next = i;
            if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (i + 1) % tabs.length;
            else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (i - 1 + tabs.length) % tabs.length;
            else if (e.key === 'Home') next = 0;
            else if (e.key === 'End') next = tabs.length - 1;
            else return;
            e.preventDefault();
            show(tabs[next].dataset.tab);
            tabs[next].focus();
        });
    });
});

const controlGuideQuery = window.matchMedia('(max-width: 700px)');
const controlGuides = $$('#scene-10 .control-guide');
const guideDialog = $('#control-guide-dialog');
const guideDialogTag = $('#control-guide-tag');
const guideDialogTitle = $('#control-guide-title');
const guideDialogBody = $('#control-guide-dialog-body');
const guideDialogTabs = $$('.control-guide-dialog-tab', guideDialog || document);
let activeGuidePanel = null;
const showGuideDialogContent = kind => {
    if (!activeGuidePanel || !guideDialogTitle || !guideDialogBody) return;
    const hasPrevention = Boolean(activeGuidePanel.querySelector('.control-guide.prevention'));
    const activeKind = kind === 'prevention' && !hasPrevention ? 'control' : kind;
    guideDialogTabs.forEach(tab => {
        tab.hidden = tab.dataset.guideKind === 'prevention' && !hasPrevention;
    });
    const guide = activeGuidePanel.querySelector(activeKind === 'prevention' ? '.control-guide.prevention' : '.control-guide:not(.prevention)');
    if (!guide) return;
    const panelTag = activeGuidePanel.querySelector('.m1-law-tag')?.textContent?.trim();
    const panelHeading = activeGuidePanel.querySelector('h2')?.textContent?.trim();
    if (guideDialogTag && panelTag) guideDialogTag.textContent = panelTag;
    guideDialogTitle.textContent = panelHeading || guide.querySelector('summary').textContent;
    guideDialogBody.dataset.kind = activeKind;
    guideDialogBody.replaceChildren(guide.querySelector('ul').cloneNode(true));
    guideDialogTabs.forEach(tab => tab.setAttribute('aria-pressed', tab.dataset.guideKind === activeKind));
};
const syncControlGuides = () => controlGuides.forEach(guide => { guide.open = !controlGuideQuery.matches; });
syncControlGuides();
controlGuideQuery.addEventListener('change', syncControlGuides);
controlGuides.forEach(guide => {
    guide.addEventListener('click', event => {
        if (!controlGuideQuery.matches || !event.target.closest('summary')) return;
        event.preventDefault();
        activeGuidePanel = guide.closest('.control-panel');
        showGuideDialogContent(guide.classList.contains('prevention') ? 'prevention' : 'control');
        if (guideDialog && !guideDialog.open) guideDialog.showModal();
    });
    guide.addEventListener('toggle', () => {
        if (!controlGuideQuery.matches && !guide.open) guide.open = true;
    });
});
guideDialogTabs.forEach(tab => tab.addEventListener('click', () => showGuideDialogContent(tab.dataset.guideKind)));
const closeGuideDialog = $('.dlg-close', guideDialog || document);
const okGuideDialog = $('.cgd-ok', guideDialog || document);
if (closeGuideDialog && guideDialog) closeGuideDialog.addEventListener('click', () => guideDialog.close());
if (okGuideDialog && guideDialog) okGuideDialog.addEventListener('click', () => guideDialog.close());
if (guideDialog) guideDialog.addEventListener('click', event => {
    if (event.target === guideDialog) guideDialog.close();
});

const controlTopicList = $('#scene-10 .control-topics');
const controlTopicTabs = $$('.control-topic', controlTopicList || document);
const controlProgressText = $('#m2-control-progress-text');
const controlProgressDots = $$('#m2-control-progress-dots span');
const controlNextButton = $('#m2-control-next');
const syncControlProgress = () => {
    const seen = controlTopicTabs.filter(tab => tab.classList.contains('seen'));
    if (controlProgressText) controlProgressText.textContent = `${seen.length} / ${controlTopicTabs.length} Topik`;
    controlProgressDots.forEach((dot, index) => dot.classList.toggle('done', Boolean(controlTopicTabs[index] && controlTopicTabs[index].classList.contains('seen'))));
    if (controlNextButton) controlNextButton.disabled = !(progress[2] || []).includes('kendali');
};
if (controlTopicList) {
    controlTopicList.addEventListener('click', event => {
        syncControlProgress();
        if (!event.isTrusted) return;
        const topicBtn = event.target.closest('.control-topic');
        if (!topicBtn || !window.matchMedia('(max-width: 760px)').matches) return;
        const panelId = topicBtn.dataset.tab;
        const panel = panelId ? document.getElementById(panelId) : null;
        if (panel && guideDialog) {
            activeGuidePanel = panel;
            showGuideDialogContent('control');
            if (!guideDialog.open) guideDialog.showModal();
        }
    });
    controlTopicList.addEventListener('keydown', syncControlProgress);
}

/* ---------- Peta belajar ---------- */
const dlg = $('#map-dialog');
const bMap = $('#btn-map');
const mClose = $('#map-close');
if (bMap && dlg) bMap.addEventListener('click', () => dlg.showModal());
if (mClose && dlg) mClose.addEventListener('click', () => dlg.close());
if (dlg) dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });

/* ---------- Pop-up metode identifikasi ---------- */
const methodDialog = $('#method-dialog');
const methodDialogTitle = $('#method-dialog-title');
const methodDialogBody = $('#method-dialog-body');
const methodDialogClose = $('.dlg-close', methodDialog || document);
$$('.method-card').forEach(card => card.addEventListener('click', () => {
    if (!methodDialog || !methodDialogTitle || !methodDialogBody) return;
    methodDialogTitle.textContent = card.querySelector('strong').textContent;
    methodDialogBody.textContent = card.querySelector('span').textContent;
    methodDialog.showModal();
}));
if (methodDialogClose && methodDialog) methodDialogClose.addEventListener('click', () => methodDialog.close());
if (methodDialog) methodDialog.addEventListener('click', e => { if (e.target === methodDialog) methodDialog.close(); });

/* ---------- Mesin Kuis Dengan Penguatan Jawaban Salah ---------- */
function runQuiz(host, bank, opt) {
    const shuffleArr = arr => {
        const a = arr.slice();
        for (let idx = a.length - 1; idx > 0; idx--) {
            const swap = Math.floor(Math.random() * (idx + 1));
            [a[idx], a[swap]] = [a[swap], a[idx]];
        }
        return a;
    };

    const pickQuestions = (source, count) => {
        const shuffled = shuffleArr(source);
        const picked = count && count < shuffled.length ? shuffled.slice(0, count) : shuffled;
        const withVisual = shuffleArr(picked.filter(q => q.case || q.img || q.svg));
        const textOnly = shuffleArr(picked.filter(q => !(q.case || q.img || q.svg)));
        if (!withVisual.length || !textOnly.length) return picked;
        /* Selang-seling soal bergambar dan teks agar soal bergambar tidak muncul beruntun */
        const interleaved = [];
        const startVisual = Math.random() < 0.5;
        let vi = 0, ti = 0;
        while (vi < withVisual.length || ti < textOnly.length) {
            if (startVisual) {
                if (vi < withVisual.length) interleaved.push(withVisual[vi++]);
                if (ti < textOnly.length) interleaved.push(textOnly[ti++]);
            } else {
                if (ti < textOnly.length) interleaved.push(textOnly[ti++]);
                if (vi < withVisual.length) interleaved.push(withVisual[vi++]);
            }
        }
        return interleaved;
    };

    let qs = pickQuestions(bank, opt.pickCount);
    let i = 0, score = 0;
    const L = ['A', 'B', 'C', 'D'];

    function question() {
        const q = qs[i];
        const last = i === qs.length - 1;
        const dots = qs.map((_, idx) => `<span class="${idx < i ? 'done' : (idx === i ? 'active' : '')}"></span>`).join('');
        const hasCase = !!q.case;
        const hasMedia = !hasCase && !!(q.img || q.svg);
        const qaCoreHtml = `
            <div class="m4s-prompt quiz-m4-prompt">
                <div class="m4s-prompt-icon" aria-hidden="true">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
                </div>
                <div>
                    <span class="m2i-stage-tag">${hasCase ? q.case.tag : `Pertanyaan ${i + 1} dari ${qs.length}`}</span>
                    <div class="quiz-q">${q.q}</div>
                </div>
            </div>
            <div id="q-opts" class="m4s-choices">${q.o.map((t, k) => `<button class="quiz-opt m4s-choice" type="button" data-k="${k}"><span class="m4s-letter">${L[k]}</span><span>${t}</span></button>`).join('')}</div>`;

        const mediaVisual = q.img
            ? `<img src="${q.img}" alt="${q.imgAlt || 'Ilustrasi soal kuis'}" loading="eager">`
            : (q.svg || '');

        const cardHtml = hasCase
            ? `<div class="mod-card m4s-card quiz-m4-card is-case">
                <div class="quiz-case-grid">
                    <div class="quiz-case-col">
                        <div class="quiz-case-img-box" aria-label="Ilustrasi studi kasus">
                            ${q.case.svg}
                        </div>
                        <div class="quiz-case-narration">
                            <span class="m2i-stage-tag">Narasi Studi Kasus</span>
                            <p>${q.case.text}</p>
                        </div>
                    </div>
                    <div class="quiz-qa-col">${qaCoreHtml}</div>
                </div>
               </div>`
            : hasMedia
                ? `<div class="mod-card m4s-card quiz-m4-card is-media">
                    <div class="quiz-media-grid">
                        <figure class="quiz-media-frame">
                            <div class="quiz-media-stage">${mediaVisual}</div>
                            ${q.imgCaption ? `<figcaption class="quiz-media-caption">${q.imgCaption}</figcaption>` : ''}
                        </figure>
                        <div class="quiz-qa-col">${qaCoreHtml}</div>
                    </div>
                   </div>`
                : `<div class="mod-card m4s-card quiz-m4-card">${qaCoreHtml}</div>`;

        const leadText = hasCase
            ? 'Amati ilustrasi dan narasi studi kasus, lalu pilih keputusan terbaik.'
            : (hasMedia ? 'Amati gambar pada frame di samping, lalu pilih jawaban yang paling tepat.' : 'Pilih satu jawaban yang paling tepat untuk setiap pertanyaan.');

        host.innerHTML = `
            <div class="mod-header">
                <div>
                    <div class="eyebrow mod-eyebrow">Evaluasi &middot; ${opt.title}</div>
                    <h1>${opt.title}</h1>
                    <p class="mod-lead">${leadText}</p>
                </div>
                <div class="mod-badge" aria-live="polite">
                    <span>${i + 1} / ${qs.length} Soal</span>
                    <div class="mod-dots" aria-hidden="true">${dots}</div>
                </div>
            </div>
            ${cardHtml}
            <div class="mod-footer mod-footer--quiz">
                <div class="mod-footer-msg" id="q-fb-msg" aria-live="polite">Pilih salah satu jawaban (A–D) di atas untuk melihat penjelasan.</div>
                <button class="btn btn-primary mod-btn-next" type="button" id="q-next" disabled>${last ? 'Lihat Hasil Kuis' : 'Pertanyaan Berikutnya'}</button>
            </div>`;

        $$('.quiz-opt', host).forEach(btn => btn.addEventListener('click', () => answer(+btn.dataset.k)));
        $('#q-next', host).addEventListener('click', () => { if (last) result(); else { i++; question(); } });
    }

    function answer(k) {
        const q = qs[i], ok = k === q.a;
        if (ok) score++;

        $$('.quiz-opt', host).forEach((b, n) => {
            b.disabled = true;
            if (n === q.a) b.classList.add('is-correct');
            else if (n === k) b.classList.add('is-wrong');
        });

        const fbEl = $('#q-fb-msg', host);
        if (fbEl) {
            fbEl.className = `mod-footer-msg ${ok ? 'is-ok' : 'is-bad'}`;
            fbEl.innerHTML = ok
                ? `<strong>Jawaban Tepat!</strong> <span>${q.e}</span>`
                : `<strong>Kurang Tepat — Penguatan Konsep:</strong> <span>${q.e}</span>`;
        }

        const nextBtn = $('#q-next', host);
        if (nextBtn) {
            nextBtn.disabled = false;
            nextBtn.focus();
        }
    }

    function result() {
        const pass = score / qs.length >= opt.pass;
        saveQuizResult(opt.statKey, score, qs.length, pass);

        host.innerHTML = `
            <div class="mod-header">
                <div>
                    <div class="eyebrow mod-eyebrow">Hasil Evaluasi &middot; ${opt.title}</div>
                    <h1>${pass ? 'Selamat, Kamu Lulus!' : 'Perlu Penguatan Materi'}</h1>
                    <p class="mod-lead">Tinjau skor dan lanjutkan ke tahap berikutnya.</p>
                </div>
            </div>
            <div class="result-card mod-card m4r-card quiz-m4-result ${pass ? 'good' : 'bad'}">
                <div class="score-big">${score}/${qs.length}</div>
                <h3>${pass ? 'Lulus Evaluasi' : `Minimal ${Math.ceil(opt.pass * qs.length)} dari ${qs.length} benar`}</h3>
                <p>${pass
                    ? 'Pemahaman materi kamu sudah sangat baik. Kamu dapat melanjutkan ke tahap berikutnya.'
                    : 'Kamu harus menjawab minimal ' + Math.ceil(opt.pass * qs.length) + ' dari ' + qs.length + ' soal dengan benar untuk menyelesaikan modul ini. Silakan coba lagi.'}</p>
                <div class="actions center">
                    ${pass
                        ? `<button class="btn btn-success hint-pulse" type="button" id="q-exit">${opt.passLabel}</button>`
                        : `<button class="btn btn-primary hint-pulse" type="button" id="q-retry">Coba Lagi Kuis</button>`
                    }
                </div>
            </div>`;

        if (pass) {
            if (opt.onPass) opt.onPass(score, qs.length);
            $('#q-exit', host).addEventListener('click', () => goTo(opt.passTo));
        } else {
            $('#q-retry', host).addEventListener('click', () => {
                qs = pickQuestions(bank, opt.pickCount);
                i = 0;
                score = 0;
                question();
            });
        }
    }

    question();
}

const QUIZ_M1 = [
    { q: 'PP No. 50 Tahun 2012 mengatur tentang…', o: ['Sistem Manajemen K3 (SMK3)', 'Pesawat angkat dan angkut', 'Keselamatan kerja di ketinggian', 'Persyaratan lingkungan kerja'], a: 0, e: 'PP 50/2012 mengatur penerapan Sistem Manajemen K3 (SMK3).' },
    { q: 'Manakah yang termasuk tujuan K3 menurut UU No. 1 Tahun 1970?', o: ['Menambah jam lembur pekerja', 'Melindungi keselamatan setiap tenaga kerja dan orang lain di tempat kerja', 'Mengurangi jumlah pekerja', 'Menghindari pelaporan kecelakaan'], a: 1, e: 'UU 1/1970 bertujuan melindungi keselamatan tenaga kerja dan orang lain di tempat kerja, serta menjamin sumber produksi digunakan secara aman dan efisien.' },
    { q: 'Permenaker No. 8 Tahun 2020 mengatur persyaratan untuk…', o: ['Lingkungan kerja', 'Pekerjaan di ketinggian', 'Pesawat angkat dan pesawat angkut (crane, forklift)', 'Sistem manajemen K3'], a: 2, e: 'Permenaker 8/2020 menyangkut alat angkat dan angkut seperti crane dan forklift.' },
    { q: 'Hak atas pekerjaan dan penghidupan yang layak bagi kemanusiaan tercantum dalam…', o: ['UUD 1945 Pasal 27 ayat (2)', 'UU No. 6 Tahun 2023 Pasal 1', 'Permenaker 5/2018', 'PP 50/2012 Pasal 3'], a: 0, e: 'Hak tersebut dijamin oleh UUD 1945 Pasal 27 ayat (2).' },
    { q: 'Secara umum, upaya K3 bertujuan mencegah…', o: ['Kenaikan harga barang', 'Kecelakaan kerja dan penyakit akibat kerja', 'Pergantian pekerja', 'Keterlambatan pengiriman'], a: 1, e: 'Menurut PP 50/2012, K3 adalah upaya pencegahan kecelakaan kerja dan penyakit akibat kerja.' },
    { q: 'Permenaker No. 5 Tahun 2018 terutama mengatur tentang…', o: ['K3 lingkungan kerja (fisika, kimia, biologi, ergonomi, psikologi)', 'Sertifikasi pengemudi truk logistik', 'Tarif bongkar muat pelabuhan', 'Standar warna seragam perusahaan'], a: 0, e: 'Permenaker 5/2018 mengatur syarat K3 lingkungan kerja termasuk pencahayaan, kebisingan, debu, dan ergonomi.' },
    { q: 'Siapa yang bertanggung jawab menerapkan budaya K3 di area bongkar muat?', o: ['Hanya petugas K3 atau pengawas lapangan', 'Hanya operator forklift saja', 'Seluruh pihak: manajemen, pengawas, dan setiap pekerja', 'Hanya pekerja baru di masa percobaan'], a: 2, e: 'Keselamatan kerja adalah tanggung jawab bersama antara pengurus/manajemen dan seluruh tenaga kerja.' },
    { q: 'Mengapa K3 penting diterapkan secara konsisten dalam aktivitas bongkar muat?', o: ['Agar pekerjaan bisa dilakukan tanpa alat bantu', 'Karena bongkar muat melibatkan beban berat, alat angkut, dan risiko cedera tinggi', 'Hanya untuk memenuhi syarat administrasi tahunan', 'Supaya pekerja tidak perlu memakai APD'], a: 1, e: 'Aktivitas bongkar muat memiliki potensi bahaya tinggi seperti tertimpa, terjepit, dan tertabrak sehingga K3 wajib diterapkan konsisten.' }
];

const QUIZ_M2 = [
    { q: 'Apa yang dimaksud dengan hazard (bahaya)?', o: ['Kecelakaan yang sudah terjadi', 'Sumber, situasi, atau aktivitas yang berpotensi menimbulkan cedera atau kerusakan', 'Alat pelindung diri yang digunakan pekerja', 'Tindakan pertolongan pertama'], a: 1, e: 'Hazard adalah sumber, situasi, atau aktivitas yang berpotensi menimbulkan dampak merugikan.' },
    { q: 'Apa perbedaan utama antara hazard dan risk (risiko)?', o: ['Hazard adalah APD, sedangkan risiko adalah prosedur kerja', 'Hazard hanya ada di gudang, sedangkan risiko hanya di jalan', 'Hazard adalah potensi sumber bahaya, sedangkan risiko mempertimbangkan kemungkinan dan dampaknya', 'Keduanya selalu berarti kecelakaan yang telah terjadi'], a: 2, e: 'Hazard merupakan sumber potensi bahaya; risiko menilai kemungkinan kejadian dan tingkat keparahan dampaknya.' },
    { q: 'Manakah contoh metode untuk mengidentifikasi bahaya di tempat kerja?', o: ['Menunggu sampai terjadi kecelakaan', 'Mengabaikan laporan near-miss', 'Observasi pekerjaan dan inspeksi fasilitas', 'Mengurangi jumlah rambu keselamatan'], a: 2, e: 'Observasi dan inspeksi merupakan metode untuk mengenali kondisi dan aktivitas berbahaya.' },
    { q: 'Apa yang perlu dipertimbangkan saat menilai tingkat risiko?', o: ['Warna seragam pekerja', 'Lama perusahaan beroperasi', 'Jumlah kendaraan di luar area kerja', 'Kemungkinan kejadian dan keparahan dampaknya'], a: 3, e: 'Penilaian risiko mempertimbangkan kemungkinan bahaya terjadi serta keparahan dampaknya.' },
    { q: 'Apa tindakan yang tepat ketika menemukan kondisi tidak aman?', o: ['Tetap bekerja agar target selesai', 'Pindahkan rambu tanpa memberi tahu siapa pun', 'Amankan area, laporkan, dan lakukan pengendalian yang sesuai', 'Tunggu sampai ada pekerja yang terluka'], a: 2, e: 'Kondisi tidak aman perlu diamankan dan dilaporkan agar dapat ditindaklanjuti dengan pengendalian.' },
    { q: 'Kejadian hampir celaka yang belum menimbulkan cedera namun berpotensi bahaya disebut…', o: ['Near-miss', 'Overtime', 'Manual handling', 'Safety briefing'], a: 0, e: 'Near-miss (nyaris celaka) wajib dilaporkan agar akar bahaya segera dikendalikan sebelum menimbulkan kecelakaan nyata.' },
    { q: 'Tumpahan oli di jalur pejalan kaki gudang termasuk contoh bahaya yang dapat memicu…', o: ['Kebisingan berlebih', 'Terpeleset dan jatuh', 'Paparan radiasi', 'Kelelahan mata'], a: 1, e: 'Lantai licin akibat oli atau genangan air berisiko tinggi menyebabkan pekerja terpeleset dan jatuh.' },
    { q: 'Mengganti angkat beban manual yang terlalu berat dengan forklift atau hand pallet termasuk tindakan…', o: ['Mengabaikan risiko', 'Pengendalian risiko (substitusi/rekayasa)', 'Pelanggaran prosedur kerja', 'Penambahan beban kerja'], a: 1, e: 'Penggunaan alat bantu angkut mengurangi beban fisik dan risiko cedera otot saat pemindahan muatan berat.' }
];

const QUIZ_M3 = [
    { q: 'APD pada ilustrasi di samping wajib dipakai untuk melindungi bagian tubuh dari…', svg: '<svg viewBox="0 0 64 64" width="120" height="120"><g stroke="#162b50" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"><path d="M8 40C8 20 20 12 32 12S56 20 56 40Z" fill="#ffd23f"/><rect x="29" y="12" width="6" height="28" fill="#f0b000"/><rect x="4" y="40" width="56" height="9" rx="4.5" fill="#f0b000"/></g></svg>', imgCaption: 'Ilustrasi APD Pelindung Kepala', o: ['Benda jatuh dan benturan di kepala', 'Lantai licin di area gudang', 'Debu halus pada saluran pernapasan', 'Gesekan pada jari tangan'], a: 0, e: 'Helm safety dirancang untuk melindungi kepala dari benda jatuh dan benturan.' },
    { q: 'Mengapa rompi high-vis pada gambar wajib dipakai di area yang dilalui forklift?', svg: '<svg viewBox="0 0 64 64" width="120" height="120"><g stroke="#162b50" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"><path d="M16 8L26 8L32 22L38 8L48 8L56 20V56H8V20Z" fill="#f58b22"/><path d="M8 34H56M8 45H56" stroke="#e8edf2" stroke-width="5"/><path d="M32 22V56"/></g></svg>', imgCaption: 'Ilustrasi Rompi High-Vis Reflektif', o: ['Agar tubuh tetap hangat saat bekerja', 'Agar pekerja mudah terlihat oleh operator forklift dan truk', 'Agar muatan tidak berdebu', 'Agar tangan tidak lecet'], a: 1, e: 'Warna terang dan strip reflektif membuat pekerja lebih mudah terlihat oleh operator forklift.' },
    { q: 'APD yang melindungi kaki dari beban tindih dan lantai licin adalah…', o: ['Sandal jepit', 'Jaket tebal', 'Sepatu safety', 'Topi kain'], a: 2, e: 'Sepatu safety memiliki pelindung jari (steel toe) dan sol anti-slip.' },
    { q: 'Sarung tangan kerja digunakan untuk melindungi tangan dari…', o: ['Gesekan dan titik jepit', 'Suara forklift', 'Debu di mata', 'Benda jatuh ke kepala'], a: 0, e: 'Sarung tangan membantu melindungi tangan dari gesekan, goresan, dan titik jepit.' },
    { q: 'Perlindungan yang tepat dari debu muatan di area gudang adalah…', o: ['Masker dan kacamata safety', 'Topi kain dan sandal', 'Jaket tebal saja', 'Rompi saja'], a: 0, e: 'Masker melindungi saluran napas dan kacamata melindungi mata dari debu muatan.' },
    { q: 'Apa yang harus dilakukan jika tali dagu helm safety putus atau cangkang helm retak?', o: ['Tetap dipakai sementara sampai akhir minggu', 'Direkatkan dengan lakban biasa', 'Segera laporkan dan ganti dengan helm yang layak sebelum bekerja', 'Dilepas saja saat mengangkat barang'], a: 2, e: 'Helm yang retak atau rusak kehilangan daya lindungnya dan wajib segera diganti.' },
    { q: 'Mengapa sandal jepit dilarang keras di zona bongkar muat?', o: ['Karena warnanya kurang mencolok', 'Karena jari kaki terbuka dan tidak terlindung dari benturan atau beban tindih', 'Karena membuat langkah terlalu cepat', 'Karena hanya boleh dipakai operator forklift'], a: 1, e: 'Sandal jepit tidak memiliki pelindung jari maupun sol anti-slip standar industri.' },
    { q: 'Berapa jenis APD standar wajib yang harus diperiksa sebelum mulai bongkar muat?', o: ['2 jenis saja (helm dan sepatu)', '3 jenis (helm, rompi, jaket)', '5 jenis (helm, masker & kacamata, rompi, sarung tangan, sepatu safety)', 'Tidak perlu APD jika muatan ringan'], a: 2, e: 'Terdapat 5 APD standar wajib: helm safety, masker & kacamata, rompi high-vis, sarung tangan, dan sepatu safety.' }
];

const QUIZ_M4 = [
    { q: 'Apa pemeriksaan wajib pertama sebelum pekerja memasuki area operasional bongkar muat?', o: ['Langsung mengoperasikan hand pallet', 'Inspeksi APD mandiri (helm, sepatu, rompi, sarung tangan)', 'Menumpuk kardus di dekat pintu darurat', 'Menyalakan musik gudang'], a: 1, e: 'Langkah pertama Prosedur Kerja Aman adalah inspeksi kelayakan APD sebelum masuk area operasional.' },
    { q: 'Saat hendak melintasi jalur forklift yang sedang bermanuver, tindakan paling tepat adalah…', o: ['Berlari cepat di depan forklift', 'Meminta rekan menahan laju forklift dari jauh', 'Berhenti di tempat aman, kontak mata dengan operator, dan tunggu isyarat aman', 'Melintas tepat di belakang forklift'], a: 2, e: 'Kontak mata dan menunggu isyarat memastikan operator mengetahui posisi Anda dan mencegah risiko tertabrak.' },
    { q: 'Bagaimana posisi tubuh yang benar saat mengangkat beban berat secara manual dari lantai?', o: ['Tekuk lutut, jaga punggung tetap tegak, dan angkat dengan kekuatan kaki', 'Membungkukkan punggung dengan lutut lurus', 'Memutar pinggang secara mendadak sambil menahan beban', 'Melompat turun dari bak truk sambil membawa muatan'], a: 0, e: 'Menekuk lutut dan menjaga punggung tegak melindungi tulang belakang dari cedera.' },
    { q: 'Dalam prinsip Stop–Think–Act, apa arti langkah "Think" ketika menemukan tumpukan muatan miring?', o: ['Segera melanjutkan pekerjaan agar target tercapai', 'Mengabaikan tumpukan jika belum roboh', 'Langsung memindahkan tumpukan sendirian tanpa pengaman', 'Menilai potensi bahaya, siapa yang terdampak, dan cara penanganan paling aman'], a: 3, e: 'Think berarti menilai bahaya, dampak, dan cara pengendalian paling aman sebelum bertindak.' },
    { q: 'Kegiatan penutupan wajib setelah aktivitas bongkar muat selesai di akhir shift adalah…', o: ['Meninggalkan kabel dan palet di jalur lalu lintas', 'Merapikan area & alat serta melaporkan kondisi tidak aman atau near-miss', 'Melepas semua rambu peringatan agar gudang terlihat rapi', 'Langsung pulang tanpa memeriksa kondisi area'], a: 1, e: 'Langkah penutupan meliputi merapikan muatan/alat dan melaporkan kondisi tidak aman atau near-miss.' },
    { q: 'Mengapa hanya satu orang yang boleh memberi aba-aba saat proses bongkar muat dengan alat berat?', o: ['Agar pekerjaan terasa lebih santai', 'Agar instruksi jelas dan tidak saling bertentangan bagi operator', 'Supaya pekerja lain tidak perlu memperhatikan sekitar', 'Karena isyarat tangan hanya boleh dipakai malam hari'], a: 1, e: 'Satu pemberi aba-aba mencegah kebingungan operator akibat instruksi yang bertentangan.' },
    { q: 'Bagaimana cara aman saat hendak turun dari bak truk setelah selesai membongkar muatan?', o: ['Melompat langsung ke lantai agar cepat', 'Berpegangan pada tumpukan kardus', 'Menggunakan tangga atau akses resmi dengan tumpuan stabil', 'Meluncur lewat tepi bak truk'], a: 2, e: 'Melompat dari bak truk berisiko tinggi menimbulkan cedera pergelangan kaki atau terjatuh.' },
    { q: 'Apa yang harus dilakukan jika saat bekerja pandangan terhalang atau komunikasi dengan operator terputus?', o: ['Tetap lanjutkan agar tidak terlambat', 'Hentikan pekerjaan sementara hingga komunikasi dan pandangan kembali jelas', 'Tebak saja arah gerak forklift', 'Berjalan di bawah garpu forklift'], a: 1, e: 'Pekerjaan wajib dihentikan sementara bila komunikasi terputus atau pandangan tertutup.' }
];

const QUIZ_FINAL = [
    {
        "case": {
            "tag": "Studi Kasus 1 · Modul 1 (Prinsip & Hukum K3)",
            "text": "Pak Budi (kanan) adalah karyawan baru di divisi bongkar muat. Meskipun papan aturan K3 terpasang jelas di dinding gudang, ia enggan memakai helm dan rompi karena merasa gerah dan menganggap aturan K3 hanya formalitas perusahaan untuk menghindari sanksi pemerintah. Saat memindahkan muatan tanpa prosedur, ia mengalami cedera punggung dan hampir tertimpa barang.",
            "svg": "<svg viewBox=\"0 0 360 190\" role=\"img\" aria-label=\"Ilustrasi Pak Budi tidak memakai APD di dekat papan aturan K3\">\n                <rect width=\"360\" height=\"190\" fill=\"#eef3fb\"/>\n                <rect y=\"142\" width=\"360\" height=\"48\" fill=\"#c5cedb\"/>\n                <rect x=\"22\" y=\"24\" width=\"110\" height=\"66\" rx=\"6\" fill=\"#fff\" stroke=\"#203d70\" stroke-width=\"2.5\"/>\n                <rect x=\"22\" y=\"24\" width=\"110\" height=\"18\" rx=\"4\" fill=\"#203d70\"/>\n                <text x=\"77\" y=\"36\" text-anchor=\"middle\" font-family=\"Nunito,sans-serif\" font-size=\"9\" font-weight=\"900\" fill=\"#fff\">ATURAN WAJIB K3</text>\n                <text x=\"77\" y=\"57\" text-anchor=\"middle\" font-family=\"Nunito,sans-serif\" font-size=\"8.5\" font-weight=\"800\" fill=\"#1c2a44\">Gunakan Helm &amp; Rompi</text>\n                <text x=\"77\" y=\"72\" text-anchor=\"middle\" font-family=\"Nunito,sans-serif\" font-size=\"8\" font-weight=\"700\" fill=\"#5b6b82\">UU No. 1 Tahun 1970</text>\n                <g fill=\"#d2a15f\" stroke=\"#9a6f33\" stroke-width=\"1.5\">\n                    <rect x=\"150\" y=\"96\" width=\"44\" height=\"46\" rx=\"3\"/>\n                    <rect x=\"154\" y=\"64\" width=\"36\" height=\"32\" rx=\"3\" transform=\"rotate(-12 172 80)\"/>\n                </g>\n                <g transform=\"translate(245,56)\">\n                    <circle cx=\"25\" cy=\"18\" r=\"12\" fill=\"#f0c9a0\" stroke=\"#162b50\" stroke-width=\"2\"/>\n                    <path d=\"M16 12c2-6 16-6 18 0\" fill=\"#2d3748\"/>\n                    <rect x=\"11\" y=\"32\" width=\"28\" height=\"38\" rx=\"6\" fill=\"#64748b\" stroke=\"#162b50\" stroke-width=\"2\"/>\n                    <rect x=\"14\" y=\"70\" width=\"9\" height=\"22\" fill=\"#334155\"/>\n                    <rect x=\"27\" y=\"70\" width=\"9\" height=\"22\" fill=\"#334155\"/>\n                    <circle cx=\"48\" cy=\"14\" r=\"11\" fill=\"#fdeceb\" stroke=\"#c0392b\" stroke-width=\"2\"/>\n                    <text x=\"48\" y=\"18\" text-anchor=\"middle\" font-family=\"Nunito,sans-serif\" font-size=\"12\" font-weight=\"900\" fill=\"#c0392b\">!</text>\n                </g>\n            </svg>"
        },
        "q": "Berdasarkan prinsip dasar dan landasan hukum K3 (UU No. 1 Tahun 1970 tentang Keselamatan Kerja), alasan utama mengapa perusahaan wajib menerapkan sistem K3 dan Pak Budi wajib mematuhinya adalah...",
        "o": [
            "Agar perusahaan lolos audit administrasi dan tidak dikenakan denda pajak tahunan",
            "Mengalihkan seluruh tanggung jawab kecelakaan kerja sepenuhnya kepada pihak karyawan apabila terjadi cedera",
            "Menjamin keselamatan setiap tenaga kerja di tempat kerja serta melindungi sumber produksi agar dapat digunakan secara aman dan efisien",
            "Mempercepat target bongkar muat harian meskipun harus mengabaikan waktu istirahat dan alat pelindung"
        ],
        "a": 2,
        "e": "UU No. 1 Tahun 1970 bertujuan menjamin keselamatan setiap tenaga kerja dan orang lain di tempat kerja, serta memastikan sumber produksi digunakan secara aman dan efisien."
    },
    {
        "case": {
            "tag": "Studi Kasus 2 · Modul 2 (Identifikasi & Pengendalian)",
            "text": "Saat melakukan inspeksi area gudang sebelum shift bongkar muat dimulai, petugas menemukan genangan tumpahan oli di lantai tepat di dekat lintasan forklift dan tumpukan kardus yang menutup pintu darurat EXIT.",
            "svg": "<svg viewBox=\"0 0 360 190\" role=\"img\" aria-label=\"Ilustrasi tumpahan oli di dekat lintasan forklift dan pintu EXIT terhalang kardus\">\n                <rect width=\"360\" height=\"190\" fill=\"#eef3fb\"/>\n                <rect y=\"130\" width=\"360\" height=\"60\" fill=\"#c5cedb\"/>\n                <rect x=\"18\" y=\"156\" width=\"165\" height=\"5\" fill=\"#f5c542\"/>\n                <ellipse cx=\"112\" cy=\"148\" rx=\"46\" ry=\"12\" fill=\"#1f2937\" opacity=\"0.9\"/>\n                <ellipse cx=\"102\" cy=\"145\" rx=\"14\" ry=\"3.5\" fill=\"#64748b\" opacity=\"0.6\"/>\n                <text x=\"112\" y=\"176\" text-anchor=\"middle\" font-family=\"Nunito,sans-serif\" font-size=\"9.5\" font-weight=\"900\" fill=\"#c0392b\">TUMPAHAN OLI</text>\n                <g transform=\"translate(248,38)\">\n                    <rect x=\"8\" y=\"18\" width=\"68\" height=\"76\" fill=\"#dfe6ee\" stroke=\"#2f9a56\" stroke-width=\"3\"/>\n                    <rect x=\"18\" y=\"0\" width=\"48\" height=\"16\" rx=\"3\" fill=\"#2f9a56\"/>\n                    <text x=\"42\" y=\"11\" text-anchor=\"middle\" font-family=\"Nunito,sans-serif\" font-size=\"9.5\" font-weight=\"900\" fill=\"#fff\">EXIT</text>\n                    <g fill=\"#d2a15f\" stroke=\"#9a6f33\" stroke-width=\"1.5\">\n                        <rect x=\"2\" y=\"60\" width=\"40\" height=\"34\"/>\n                        <rect x=\"38\" y=\"64\" width=\"42\" height=\"30\"/>\n                        <rect x=\"18\" y=\"34\" width=\"36\" height=\"28\"/>\n                    </g>\n                </g>\n                <g transform=\"translate(24,52)\">\n                    <rect x=\"0\" y=\"38\" width=\"54\" height=\"28\" rx=\"4\" fill=\"#f5b82e\" stroke=\"#162b50\" stroke-width=\"2\"/>\n                    <rect x=\"14\" y=\"16\" width=\"28\" height=\"22\" fill=\"none\" stroke=\"#162b50\" stroke-width=\"2.5\"/>\n                    <circle cx=\"14\" cy=\"68\" r=\"9\" fill=\"#1f2937\"/><circle cx=\"42\" cy=\"68\" r=\"9\" fill=\"#1f2937\"/>\n                </g>\n            </svg>"
        },
        "q": "Dalam konsep penilaian dan pengendalian risiko (Stop–Think–Act & Hierarki Pengendalian), manakah pernyataan yang paling tepat membedakan Hazard dan Risk serta langkah pengendalian pertama yang harus dilakukan pada tumpahan oli tersebut?",
        "o": [
            "Tumpahan oli adalah hazard (sumber bahaya), sedangkan peluang pekerja terpeleset atau forklift selip menabrak rak adalah risk (risiko); tindakan segera adalah menghentikan aktivitas di titik tersebut (Stop), memasang pembatas (cone), dan membersihkan oli hingga kering (Eliminasi)",
            "Terpeleset adalah hazard, sedangkan tumpahan oli adalah risk; pengendaliannya cukup memasang stiker peringatan kecil di dinding",
            "Tumpahan oli tergolong risiko rendah sehingga aktivitas bongkar muat boleh dilanjutkan sambil menunggu petugas kebersihan di akhir shift",
            "Pengendalian paling efektif untuk tumpahan oli adalah mewajibkan pekerja melompati genangan oli menggunakan sepatu bot karet"
        ],
        "a": 0,
        "e": "Tumpahan oli adalah sumber bahaya (hazard), sementara peluang terpeleset/selip adalah risikonya (risk). Langkah paling efektif adalah Stop, amankan area dengan cone, dan eliminasi tumpahan hingga kering."
    },
    {
        "case": {
            "tag": "Studi Kasus 3 · Modul 3 (Pemilihan & Inspeksi APD)",
            "text": "Raka ditugaskan membongkar muatan peti berat di atas palet kayu yang tepinya kasar/berserpih serta memindahkan drum bahan kimia cair di area gudang yang ramai lalu lintas kendaraan angkut. Sebelum mulai bekerja, Raka memeriksa kondisi APD-nya dan menemukan bahwa sol sepatu safety-nya sudah tipis/licin serta bagian depan pelindung bajanya (steel toe) penyok.",
            "svg": "<svg viewBox=\"0 0 360 190\" role=\"img\" aria-label=\"Ilustrasi peti palet, drum kimia, dan sepatu safety rusak yang harus diganti\">\n                <rect width=\"360\" height=\"190\" fill=\"#eef3fb\"/>\n                <rect y=\"146\" width=\"360\" height=\"44\" fill=\"#c5cedb\"/>\n                <rect x=\"26\" y=\"128\" width=\"110\" height=\"14\" fill=\"#b48347\" stroke=\"#7c5526\" stroke-width=\"1.5\"/>\n                <rect x=\"34\" y=\"80\" width=\"54\" height=\"48\" fill=\"#d2a15f\" stroke=\"#7c5526\" stroke-width=\"2\"/>\n                <rect x=\"96\" y=\"72\" width=\"38\" height=\"56\" rx=\"5\" fill=\"#3262ad\" stroke=\"#162b50\" stroke-width=\"2\"/>\n                <rect x=\"96\" y=\"92\" width=\"38\" height=\"8\" fill=\"#f58b22\"/>\n                <g transform=\"translate(178,34)\">\n                    <rect width=\"156\" height=\"106\" rx=\"12\" fill=\"#fff\" stroke=\"#c0392b\" stroke-width=\"2.5\"/>\n                    <text x=\"78\" y=\"22\" text-anchor=\"middle\" font-family=\"Nunito,sans-serif\" font-size=\"10\" font-weight=\"900\" fill=\"#c0392b\">SEPATU TIDAK LAYAK</text>\n                    <path d=\"M40 42h24v26l22 7c8 2 10 8 10 13H40z\" fill=\"#334155\" stroke=\"#162b50\" stroke-width=\"2\"/>\n                    <path d=\"M74 68l16 5c4 2 6 6 6 10H74z\" fill=\"#94a3b8\" stroke=\"#c0392b\" stroke-width=\"2\" stroke-dasharray=\"3 2\"/>\n                    <text x=\"78\" y=\"99\" text-anchor=\"middle\" font-family=\"Nunito,sans-serif\" font-size=\"8.5\" font-weight=\"800\" fill=\"#5b6b82\">Steel toe penyok &amp; sol tipis</text>\n                </g>\n            </svg>"
        },
        "q": "Kombinasi APD wajib yang paling sesuai untuk tugas Raka serta tindakan yang benar terkait kondisi sepatunya adalah...",
        "o": [
            "Cukup memakai topi kain biasa dan sandal gunung asalkan berhati-hati saat mengangkat peti",
            "Tetap memakai safety shoes yang penyok tersebut karena bagian atasnya masih tertutup kain kaus kaki tebal",
            "Hanya memakai masker kain dan penutup telinga (earplug) karena risiko utama pekerjaan tersebut adalah kebisingan mesin",
            "Memakai safety helmet, rompi high-visibility, sarung tangan pelindung mekanis/kimia, dan segera menukar safety shoes berujung baja (steel toe) yang rusak dengan pasangan yang layak sebelum bekerja"
        ],
        "a": 3,
        "e": "Pekerjaan peti kasar, drum kimia, dan area lalu lintas alat berat mewajibkan helm, rompi high-vis, sarung tangan sesuai bahaya, serta sepatu safety yang layak (sepatu penyok/aus wajib diganti sebelum bekerja)."
    },
    {
        "case": {
            "tag": "Studi Kasus 4 · Modul 4 (Prosedur Kerja Aman)",
            "text": "Dina hendak menyeberangi jalur kuning lintas forklift untuk mengantar dokumen pengiriman. Dari arah kiri, sebuah forklift sedang melaju sambil membawa tumpukan kardus tinggi yang menghalangi pandangan depan operator (blind spot), sementara lampu rotari forklift menyala.",
            "svg": "<svg viewBox=\"0 0 360 190\" role=\"img\" aria-label=\"Ilustrasi forklift bermuatan tinggi dengan blind spot dan Dina berhenti di luar garis kuning\">\n                <rect width=\"360\" height=\"190\" fill=\"#eef3fb\"/>\n                <rect y=\"136\" width=\"360\" height=\"54\" fill=\"#c5cedb\"/>\n                <rect x=\"0\" y=\"150\" width=\"360\" height=\"5\" fill=\"#f5c542\"/>\n                <g transform=\"translate(24,52)\">\n                    <rect x=\"0\" y=\"42\" width=\"66\" height=\"34\" rx=\"4\" fill=\"#f5b82e\" stroke=\"#162b50\" stroke-width=\"2\"/>\n                    <rect x=\"16\" y=\"16\" width=\"32\" height=\"26\" fill=\"none\" stroke=\"#162b50\" stroke-width=\"2.5\"/>\n                    <circle cx=\"32\" cy=\"11\" r=\"5\" fill=\"#f58b22\"/>\n                    <rect x=\"68\" y=\"8\" width=\"7\" height=\"72\" fill=\"#334155\"/>\n                    <rect x=\"75\" y=\"70\" width=\"44\" height=\"5\" fill=\"#475569\"/>\n                    <rect x=\"77\" y=\"18\" width=\"42\" height=\"50\" fill=\"#d2a15f\" stroke=\"#9a6f33\" stroke-width=\"1.8\"/>\n                    <text x=\"98\" y=\"46\" text-anchor=\"middle\" font-family=\"Nunito,sans-serif\" font-size=\"8\" font-weight=\"900\" fill=\"#7c2d12\">BLIND</text>\n                    <text x=\"98\" y=\"56\" text-anchor=\"middle\" font-family=\"Nunito,sans-serif\" font-size=\"8\" font-weight=\"900\" fill=\"#7c2d12\">SPOT</text>\n                    <circle cx=\"16\" cy=\"78\" r=\"10\" fill=\"#1f2937\"/><circle cx=\"52\" cy=\"78\" r=\"10\" fill=\"#1f2937\"/>\n                </g>\n                <g transform=\"translate(268,66)\">\n                    <circle cx=\"20\" cy=\"14\" r=\"10\" fill=\"#f0c9a0\" stroke=\"#162b50\" stroke-width=\"2\"/>\n                    <path d=\"M9 12a11 11 0 0 1 22 0z\" fill=\"#f5b82e\" stroke=\"#162b50\" stroke-width=\"1.5\"/>\n                    <rect x=\"8\" y=\"26\" width=\"24\" height=\"34\" rx=\"5\" fill=\"#f58b22\" stroke=\"#162b50\" stroke-width=\"2\"/>\n                    <rect x=\"11\" y=\"60\" width=\"7\" height=\"20\" fill=\"#203d70\"/><rect x=\"22\" y=\"60\" width=\"7\" height=\"20\" fill=\"#203d70\"/>\n                    <rect x=\"-4\" y=\"-14\" width=\"48\" height=\"16\" rx=\"8\" fill=\"#203d70\"/>\n                    <text x=\"20\" y=\"-3\" text-anchor=\"middle\" font-family=\"Nunito,sans-serif\" font-size=\"8.5\" font-weight=\"900\" fill=\"#fff\">STOP</text>\n                </g>\n            </svg>"
        },
        "q": "Berdasarkan prosedur kerja aman melintasi area operasi alat angkut, langkah keputusan terbaik yang harus diambil Dina adalah...",
        "o": [
            "Berlari cepat menyeberang di depan forklift sebelum jaraknya semakin dekat agar pekerjaan cepat selesai",
            "Berhenti di luar garis kuning (Stop), memastikan forklift berhenti atau lewat sepenuhnya, melakukan kontak mata/isyarat tangan dengan operator, lalu melintas lewat jalur pejalan kaki yang aman",
            "Berjalan santai melewati jalur kuning karena pejalan kaki selalu memiliki prioritas utama sehingga forklift pasti mengerem mendadak",
            "Melintas tepat di belakang forklift tanpa memberi tanda karena area belakang forklift tidak berbahaya"
        ],
        "a": 1,
        "e": "Muatan tinggi menciptakan blind spot bagi operator. Dina harus berhenti di luar garis kuning, memastikan forklift berhenti/lewat, melakukan kontak mata/isyarat tangan, lalu melintas melalui jalur aman."
    },
    {
        "q": "Seorang kepala gudang ingin menyusun aturan keselamatan baru bagi tim bongkar muat. Dalam prinsip regulasi K3 di Indonesia, standar prosedur internal gudang (SOP) tidak boleh bertentangan dengan peraturan yang lebih tinggi. Urutan acuan dasar penyelenggaraan keselamatan kerja di tempat kerja secara umum berlandaskan pada...",
        "o": [
            "Kesepakatan lisan antarpekerja → Peraturan Perusahaan → UU No. 1 Tahun 1970",
            "Jadwal pengiriman logistik → Target lembur gudang → Buku panduan alat",
            "UU No. 1 Tahun 1970 & PP tentang Penerapan SMK3 → Peraturan Menteri Ketenagakerjaan → SOP & Instruksi Kerja Perusahaan",
            "Kebijakan vendor ekspedisi → Peraturan daerah tentang parkir → Tata tertib karyawan"
        ],
        "a": 2,
        "e": "Hierarki regulasi K3 berlandaskan Undang-Undang (UU No. 1/1970) dan Peraturan Pemerintah (PP 50/2012 SMK3), diturunkan ke Permenaker, lalu menjadi SOP & Instruksi Kerja internal perusahaan."
    },
    {
        "q": "Saat menurunkan kardus dari rak tingkat dua, sebuah kotak selip dan jatuh hanya berjarak 20 cm di samping kaki seorang pekerja. Tidak ada pekerja yang terluka dan barang tidak rusak. Dalam penerapan teori manajemen bahaya K3, peristiwa ini dikategorikan sebagai...",
        "o": [
            "Near miss (hampir celaka) yang tetap wajib dilaporkan melalui formulir pelaporan agar akar penyebabnya segera diperbaiki sebelum menimbulkan korban",
            "Fatal accident yang mewajibkan penutupan seluruh gudang selama sebulan",
            "Kejadian normal dalam bongkar muat yang tidak perlu dicatat karena tidak ada kerugian materiil",
            "Pelanggaran ringan yang cukup diselesaikan dengan menegur pekerja tanpa mengecek kondisi rak"
        ],
        "a": 0,
        "e": "Near miss adalah kejadian hampir celaka tanpa cedera/kerusakan, tetapi wajib dilaporkan agar akar penyebabnya diperbaiki sebelum menimbulkan kecelakaan fatal."
    },
    {
        "q": "Area bongkar muat memiliki kebisingan tinggi dan jalur kabel listrik yang melintang di lantai tempat pekerja sering lewat. Jika diterapkan urutan Hierarki Pengendalian Bahaya dari tingkat perlindungan paling efektif hingga paling akhir, urutan yang benar adalah...",
        "o": [
            "APD → Administrasi → Rekayasa Teknik → Substitusi → Eliminasi",
            "Pengendalian Administrasi → APD → Eliminasi → Substitusi → Rekayasa Teknik",
            "Rekayasa Teknik → Eliminasi → APD → Substitusi → Pengendalian Administrasi",
            "Eliminasi → Substitusi → Rekayasa Teknik (Engineering Control) → Pengendalian Administrasi → APD"
        ],
        "a": 3,
        "e": "Hierarki pengendalian dari yang paling efektif hingga paling akhir adalah: Eliminasi → Substitusi → Rekayasa Teknik → Pengendalian Administrasi → APD."
    },
    {
        "q": "Sebelum mengenakan safety helmet dan sarung tangan kerja untuk operasional bongkar muat, pekerja wajib melakukan pemeriksaan fisik (pre-use inspection). Indikator bahwa safety helmet tidak lagi layak pakai dan harus diganti adalah...",
        "o": [
            "Warna cat helm mulai sedikit pudar terkena sinar matahari",
            "Terdapat retakan pada tempurung helm, tali suspensi bagian dalam putus/kendur, atau helm pernah menerima benturan keras",
            "Terdapat stiker nama pekerja dan nomor divisi di bagian samping helm",
            "Bagian luar helm berdebu setelah dipakai bekerja seharian"
        ],
        "a": 1,
        "e": "Retakan tempurung, suspensi/tali dagu rusak, atau riwayat benturan keras menurunkan daya tahan helm sehingga wajib segera diganti."
    },
    {
        "q": "Seorang pekerja bongkar muat harus memindahkan kardus bermassa 18 kg dari lantai ke atas troli tanpa menggunakan alat bantu mekanis. Penerapan teknik angkat manual (ergonomic lifting) yang benar untuk mencegah cedera tulang belakang adalah...",
        "o": [
            "Mendekatkan tubuh ke beban, menekuk lutut (posisi jongkok setengah), menjaga punggung tetap tegak lurus, dan mengangkat menggunakan kekuatan otot kaki",
            "Membungkukkan punggung dengan posisi lutut lurus, lalu menarik kardus sekuat tenaga",
            "Memutar pinggang secara tiba-tiba saat kardus sudah terangkat agar cepat berpindah ke samping",
            "Mengangkat dua kardus sekaligus dengan posisi tangan terjulur jauh di depan dada"
        ],
        "a": 0,
        "e": "Teknik ergonomic lifting menjaga beban dekat tubuh, lutut ditekuk, punggung tegak lurus, dan bertumpu pada otot kaki agar tulang belakang terlindungi."
    },
    {
        "q": "Dalam penerapan prosedur kerja aman (Standard Operating Procedure) pada aktivitas bongkar muat harian, tahapan pemeriksaan kesiapan kerja yang dilakukan secara berurutan dari awal hingga akhir shift adalah...",
        "o": [
            "Mulai angkat barang → Pakai APD jika sempat → Pulang setelah muatan habis",
            "Tanda tangan absensi → Langsung operasikan alat angkut → Bersihkan tumpahan hanya jika diminta pengawas",
            "Cek kondisi fisik & kelengkapan APD → Inspeksi area kerja & alat bantu → Jalankan bongkar muat sesuai batas beban & jalur aman → Rapikan area & laporkan temuan bahaya sebelum selesai shift",
            "Inspeksi alat di akhir shift → Pakai APD saat ada pengawas → Simpan barang di depan jalur evakuasi sementara"
        ],
        "a": 2,
        "e": "Urutan SOP kerja aman dimulai dari cek APD, inspeksi area & alat, kerja aman sesuai prosedur, lalu penutupan dengan merapikan area dan melapor."
    }
];

const MODULE_MINI_QUIZZES = {
    pengertian: [
        {
            question: 'Menurut PP No. 50 Tahun 2012, K3 merupakan kegiatan untuk…',
            options: [
                'Menjamin dan melindungi keselamatan serta kesehatan tenaga kerja',
                'Meningkatkan target produksi tanpa mengubah cara kerja',
                'Mengganti semua peralatan kerja secara berkala'
            ],
            answer: 0,
            explanation: 'K3 melindungi keselamatan dan kesehatan tenaga kerja melalui pencegahan kecelakaan serta penyakit akibat kerja.'
        },
        {
            question: 'Apa yang dilakukan dalam pengendalian bahaya di tempat kerja?',
            options: [
                'Menunggu sampai terjadi kecelakaan',
                'Mengenali, menilai, dan mengendalikan bahaya',
                'Mengabaikan kondisi yang belum menimbulkan cedera'
            ],
            answer: 1,
            explanation: 'ILO menjelaskan K3 sebagai upaya mengantisipasi, mengenali, mengevaluasi, dan mengendalikan bahaya.'
        }
    ],
    tujuan: [
        {
            question: 'Salah satu tujuan K3 menurut UU No. 1 Tahun 1970 adalah…',
            options: [
                'Melindungi tenaga kerja dan orang lain di tempat kerja',
                'Mengurangi pemeriksaan keselamatan kerja',
                'Menyelesaikan pekerjaan secepat mungkin'
            ],
            answer: 0,
            explanation: 'UU No. 1 Tahun 1970 bertujuan melindungi keselamatan setiap tenaga kerja dan orang lain di tempat kerja.'
        },
        {
            question: 'Bagaimana K3 membantu menjamin sumber produksi?',
            options: [
                'Dengan menggunakan peralatan selama mungkin tanpa pemeriksaan',
                'Dengan memastikan peralatan dan bahan digunakan secara aman dan efisien',
                'Dengan menghentikan penggunaan semua mesin'
            ],
            answer: 1,
            explanation: 'K3 membantu memastikan sumber produksi dapat digunakan secara aman dan efisien.'
        }
    ]
};

function initializeModuleMiniQuizzes() {
    document.querySelectorAll('[data-mini-quiz]').forEach(host => {
        const questions = MODULE_MINI_QUIZZES[host.dataset.miniQuiz];
        const progress = host.querySelector('[data-mini-quiz-progress]');
        const questionText = host.querySelector('[data-mini-quiz-question]');
        const optionsHost = host.querySelector('[data-mini-quiz-options]');
        const feedback = host.querySelector('[data-mini-quiz-feedback]');
        const nextButton = host.querySelector('[data-mini-quiz-next]');

        if (!questions || !progress || !questionText || !optionsHost || !feedback || !nextButton) {
            console.error('Mini Quiz Modul 1 tidak memiliki konfigurasi atau elemen yang diperlukan.', host);
            return;
        }

        let questionIndex = 0;
        let score = 0;
        let answered = false;
        let complete = false;

        function renderQuestion() {
            const current = questions[questionIndex];
            answered = false;
            complete = false;
            progress.textContent = `Soal ${questionIndex + 1} dari ${questions.length}`;
            questionText.textContent = current.question;
            feedback.textContent = '';
            feedback.className = 'mini-quiz-feedback';
            optionsHost.replaceChildren();

            current.options.forEach((optionText, index) => {
                const option = document.createElement('button');
                option.className = 'mini-quiz-option';
                option.type = 'button';
                option.dataset.miniAnswer = String(index);
                option.textContent = optionText;
                optionsHost.appendChild(option);
            });

            nextButton.textContent = 'Soal berikutnya';
            nextButton.disabled = true;
        }

        function showResult() {
            complete = true;
            progress.textContent = `Selesai · ${score} dari ${questions.length} benar`;
            questionText.textContent = `Hasil Mini Quiz: ${score}/${questions.length}`;
            optionsHost.replaceChildren();
            feedback.className = 'mini-quiz-feedback is-result';
            feedback.textContent = score === questions.length
                ? 'Bagus! Kamu sudah memahami materi ini.'
                : 'Baca kembali materi di halaman ini untuk menguatkan pemahamanmu.';
            nextButton.textContent = 'Ulangi Mini Quiz';
            nextButton.disabled = false;
        }

        host.addEventListener('click', event => {
            const answerButton = event.target.closest('[data-mini-answer]');
            if (answerButton && !answered && !complete) {
                const question = questions[questionIndex];
                const selectedAnswer = Number(answerButton.dataset.miniAnswer);
                const isCorrect = selectedAnswer === question.answer;
                answered = true;
                if (isCorrect) score++;

                optionsHost.querySelectorAll('.mini-quiz-option').forEach((option, index) => {
                    option.disabled = true;
                    if (index === question.answer) option.classList.add('is-correct');
                    if (index === selectedAnswer && !isCorrect) option.classList.add('is-incorrect');
                });

                feedback.className = `mini-quiz-feedback ${isCorrect ? 'is-correct' : 'is-incorrect'}`;
                feedback.textContent = isCorrect
                    ? `Benar! ${question.explanation}`
                    : `Belum tepat. Jawaban yang benar: ${question.options[question.answer]}. ${question.explanation}`;
                nextButton.textContent = questionIndex === questions.length - 1
                    ? 'Lihat hasil'
                    : 'Soal berikutnya';
                nextButton.disabled = false;
                return;
            }

            const next = event.target.closest('[data-mini-quiz-next]');
            if (!next || next.disabled) return;

            if (complete) {
                questionIndex = 0;
                score = 0;
                renderQuestion();
            } else if (answered && questionIndex < questions.length - 1) {
                questionIndex++;
                renderQuestion();
            } else if (answered) {
                showResult();
            }
        });

        renderQuestion();
    });
}

initializeModuleMiniQuizzes();

/* ---------- Pemicu Progres Otomatis ---------- */
// Modul 1
onEnter['scene-03'] = () => mark(1, 'pengertian');
onEnter['scene-03b'] = () => mark(1, 'tujuan');
onEnter['scene-04'] = () => mark(1, 'landasan');
onEnter['scene-04b'] = () => mark(1, 'regulasi');
onEnter['scene-05'] = () => {
    const qHost = $('#quiz-m1');
    if (qHost) runQuiz(qHost, QUIZ_M1, { title: 'Kuis Formatif Modul 1', statKey: 'm1', pickCount: 5, pass: 0.6, passLabel: 'Selesai, Kembali ke Menu', passTo: 'scene-02', onPass: () => mark(1, 'kuis') });
};

// Modul 2
onEnter['scene-06'] = () => mark(2, 'hvr');
onEnter['scene-07'] = () => mark(2, 'tahap');
onEnter['scene-08'] = () => mark(2, 'temukan');
onEnter['scene-10'] = () => {
    const activeTab = controlTopicTabs.find(tab => tab.getAttribute('aria-selected') === 'true') || controlTopicTabs[0];
    if (activeTab) activeTab.click();
    syncControlProgress();
};
const NEAR_REPORT_STEPS = [
    {
        description: 'Near-miss adalah kejadian yang berpotensi menimbulkan cedera atau kerusakan, tetapi dampak itu belum terjadi.',
        checklistTitle: 'Kenali dan catat fakta',
        checklist: [
            'Tuliskan apa yang terjadi atau hampir terjadi.',
            'Catat waktu, lokasi, dan pekerjaan yang sedang dilakukan.',
            'Sebutkan bahaya, saksi, kendaraan, atau alat yang terlibat.',
            'Jelaskan akibat yang mungkin terjadi, meski belum ada yang cedera.'
        ],
        exampleLabel: 'Contoh lapangan:',
        example: 'Forklift berhenti mendadak dekat jalur pejalan kaki; pekerja tidak tertabrak, tetapi kejadian tetap dilaporkan.'
    },
    {
        description: 'Utamakan keselamatan diri dan orang lain, lalu cegah orang mendekati sumber bahaya.',
        checklistTitle: 'Lakukan pengamanan awal',
        checklist: [
            'Hentikan pekerjaan bila aman dan beri peringatan kepada orang sekitar.',
            'Batasi akses atau pasang tanda agar orang lain menjauh dari bahaya.',
            'Hentikan alat hanya jika berwenang dan tindakan itu aman.',
            'Jika ada korban, hubungi petugas medis/K3; berikan P3K sesuai pelatihan.',
            'Jangan pindahkan korban cedera serius kecuali ada bahaya langsung.'
        ],
        exampleLabel: 'Contoh lapangan:',
        example: 'Tumpahan oli ditemukan: batasi area, pasang tanda, lalu laporkan agar petugas membersihkannya.'
    },
    {
        description: 'Laporkan secepatnya kepada atasan atau petugas K3. Sampaikan fakta, bukan dugaan atau tuduhan.',
        checklistTitle: 'Sampaikan informasi penting',
        checklist: [
            'Waktu, lokasi, aktivitas, dan urutan kejadian.',
            'Bahaya yang ditemukan serta orang, alat, atau saksi yang terlibat.',
            'Tindakan pengamanan yang sudah dilakukan.',
            'Nyatakan dengan jelas apakah ada cedera atau kerusakan.'
        ],
        exampleLabel: 'Contoh laporan:',
        example: 'Pukul 09.20 di Jalur B, tumpahan oli membuat pekerja hampir terpeleset; area dibatasi dan tidak ada cedera.'
    },
    {
        description: 'Tinjau kejadian bersama pekerja, atasan, dan K3 untuk memahami penyebab tanpa mencari siapa yang harus disalahkan.',
        checklistTitle: 'Cari faktor penyebab',
        checklist: [
            'Periksa kondisi lantai, penerangan, jalur, dan penataan material.',
            'Tinjau kondisi alat, cara kerja, dan komunikasi antarpekerja.',
            'Periksa apakah prosedur, inspeksi, dan pelatihan sudah memadai.',
            'Cari faktor langsung dan faktor pendukung; bandingkan dengan laporan serupa.'
        ],
        exampleLabel: 'Contoh temuan:',
        example: 'Tumpahan berasal dari wadah bocor dan belum terdeteksi karena pemeriksaan area tidak rutin.'
    },
    {
        description: 'Pilih perbaikan yang mengurangi risiko, tetapkan penanggung jawab dan tenggat, lalu cek hasilnya di lapangan.',
        checklistTitle: 'Pastikan tindak lanjut selesai',
        checklist: [
            'Dahulukan menghilangkan bahaya atau memperbaiki sumbernya; tanda peringatan menjadi pelengkap.',
            'Tentukan penanggung jawab, kebutuhan, dan batas waktu tindakan.',
            'Periksa hasil di lapangan dan pastikan risiko benar-benar berkurang.',
            'Catat penyelesaian, bagikan pembelajaran, dan pantau agar kejadian tidak berulang.'
        ],
        exampleLabel: 'Contoh tindak lanjut:',
        example: 'Ganti wadah yang bocor, bersihkan lantai, lalu periksa area pada awal setiap giliran kerja.'
    }
];
(() => {
    const stepButtons = $$('#scene-11 [data-report-step]');
    const progressText = $('#near-report-progress-text');
    const progressDots = $$('#near-report-progress-dots span');
    const stepDescription = $('#near-report-description');
    const checklistTitle = $('#near-report-checklist-title');
    const checklist = $('#near-report-checklist');
    const exampleLabel = $('#near-report-example-label');
    const example = $('#near-report-example');
    const detailPanel = $('#near-report-panel');
    const nextButton = $('#near-report-next');
    if (!stepButtons.length || !checklist || !detailPanel) return;

    const seen = new Set();
    const showStep = index => {
        const step = NEAR_REPORT_STEPS[index];
        if (!step) return;
        seen.add(index);
        stepDescription.textContent = step.description;
        checklistTitle.textContent = step.checklistTitle;
        checklist.replaceChildren(...step.checklist.map(text => {
            const item = document.createElement('li');
            item.textContent = text;
            return item;
        }));
        exampleLabel.textContent = step.exampleLabel;
        example.textContent = step.example;
        detailPanel.setAttribute('aria-labelledby', stepButtons[index].id);
        stepButtons.forEach((button, buttonIndex) => {
            const active = buttonIndex === index;
            button.classList.toggle('active', active);
            button.classList.toggle('seen', seen.has(buttonIndex));
            button.setAttribute('aria-pressed', String(active));
            button.tabIndex = active ? 0 : -1;
        });
        if (progressText) progressText.textContent = `${seen.size} / ${NEAR_REPORT_STEPS.length} Langkah`;
        progressDots.forEach((dot, dotIndex) => dot.classList.toggle('done', seen.has(dotIndex)));
        if (nextButton) nextButton.disabled = seen.size < NEAR_REPORT_STEPS.length;
    };

    stepButtons.forEach((button, index) => {
        button.addEventListener('click', () => showStep(Number(button.dataset.reportStep)));
        button.addEventListener('keydown', event => {
            let nextIndex = index;
            if (event.key === 'ArrowRight' || event.key === 'ArrowDown') nextIndex = (index + 1) % stepButtons.length;
            else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') nextIndex = (index - 1 + stepButtons.length) % stepButtons.length;
            else if (event.key === 'Home') nextIndex = 0;
            else if (event.key === 'End') nextIndex = stepButtons.length - 1;
            else return;
            event.preventDefault();
            stepButtons[nextIndex].focus();
            showStep(nextIndex);
        });
    });

    showStep(0);
    onEnter['scene-11'] = () => {
        mark(2, 'near');
        showStep(0);
    };
})();
onEnter['scene-11b'] = () => {
    const qHost = $('#quiz-m2');
    if (qHost) runQuiz(qHost, QUIZ_M2, { title: 'Kuis Pilihan Ganda Modul 2', statKey: 'm2', pickCount: 5, pass: 0.6, passLabel: 'Selesai, Kembali ke Menu', passTo: 'scene-02', onPass: () => mark(2, 'kuis') });
};
onEnter['scene-13q'] = () => {
    const qHost = $('#quiz-m3');
    if (qHost) runQuiz(qHost, QUIZ_M3, { title: 'Kuis Pilihan APD Modul 3', statKey: 'm3', pickCount: 5, pass: 0.6, passLabel: 'Selesai, Kembali ke Latihan APD', passTo: 'scene-13', onPass: () => mark(3, 'kuis') });
};

onEnter['scene-16q'] = () => {
    const qHost = $('#quiz-m4');
    if (qHost) runQuiz(qHost, QUIZ_M4, { title: 'Kuis Formatif Modul 4', statKey: 'm4', pickCount: 5, pass: 0.6, passLabel: 'Selesai, Kembali ke Menu', passTo: 'scene-02', onPass: () => mark(4, 'kuis') });
};

function buildRadarSvg(axes) {
    const cx = 150, cy = 132, r = 82;
    const n = axes.length;
    const pt = (idx, ratio) => {
        const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / n;
        return [cx + Math.cos(angle) * r * ratio, cy + Math.sin(angle) * r * ratio];
    };
    const rings = [0.25, 0.5, 0.75, 1].map(ratio => {
        const pts = axes.map((_, i) => pt(i, ratio).map(v => v.toFixed(1)).join(',')).join(' ');
        return `<polygon points="${pts}" fill="none" stroke="#dbe4f0" stroke-width="1.4"/>`;
    }).join('');
    const spokes = axes.map((_, i) => {
        const [x, y] = pt(i, 1);
        return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#dbe4f0" stroke-width="1.4"/>`;
    }).join('');
    const dataPts = axes.map((a, i) => pt(i, Math.max(0.06, a.value / 100)).map(v => v.toFixed(1)).join(',')).join(' ');
    const dots = axes.map((a, i) => {
        const [x, y] = pt(i, Math.max(0.06, a.value / 100));
        return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.5" fill="#f58b22" stroke="#fff" stroke-width="2"/>`;
    }).join('');
    const labels = axes.map((a, i) => {
        const [x, y] = pt(i, 1.24);
        const anchor = Math.abs(x - cx) < 12 ? 'middle' : (x > cx ? 'start' : 'end');
        return `<text x="${x.toFixed(1)}" y="${(y - 2).toFixed(1)}" text-anchor="${anchor}" font-family="Nunito,sans-serif" font-size="11" font-weight="800" fill="#203d70">${a.label}</text>
                <text x="${x.toFixed(1)}" y="${(y + 11).toFixed(1)}" text-anchor="${anchor}" font-family="Nunito,sans-serif" font-size="10.5" font-weight="800" fill="#3262ad">${a.value}%</text>`;
    }).join('');

    return `<svg viewBox="0 0 300 264" class="s17-radar-svg" role="img" aria-label="Diagram jaring capaian modul dan kuis akhir">
        ${rings}${spokes}
        <polygon points="${dataPts}" fill="rgba(50,98,173,0.22)" stroke="#3262ad" stroke-width="2.5" stroke-linejoin="round"/>
        ${dots}${labels}
    </svg>`;
}

function renderLearningSummary() {
    const host = $('#learning-summary');
    if (!host) return;
    const modules = [
        ['Modul 1', 'Prinsip Dasar K3', 1, 'm1', 'Kuis'],
        ['Modul 2', 'Bahaya & Risiko', 2, 'm2', 'Kuis'],
        ['Modul 3', 'Memilih APD', 3, 'm3', 'Kuis'],
        ['Modul 4', 'Prosedur Kerja Aman', 4, 'm4', 'Kuis']
    ];
    const completedModules = modules.filter(([, , m]) => isComplete(m)).length;
    const quizItems = [
        ['Modul 1', 'm1'],
        ['Modul 2', 'm2'],
        ['Modul 3', 'm3'],
        ['Modul 4', 'm4'],
        ['Kuis Akhir', 'final']
    ];
    const attempted = quizItems.filter(([, key]) => quizResults[key]).length;
    const passed = quizItems.filter(([, key]) => quizResults[key]?.passed).length;
    const answered = quizItems.reduce((sum, [, key]) => sum + (quizResults[key]?.total || 0), 0);
    const correct = quizItems.reduce((sum, [, key]) => sum + (quizResults[key]?.score || 0), 0);

    const badgeText = $('#s17-badge-text');
    if (badgeText) badgeText.textContent = `${completedModules} / 4 Modul Selesai`;

    const finalRes = quizResults['final'];
    const finalPct = finalRes && finalRes.total ? Math.round((finalRes.score / finalRes.total) * 100) : 0;
    const radarAxes = [
        { label: 'Modul 1', value: pct(1) },
        { label: 'Modul 2', value: pct(2) },
        { label: 'Modul 3', value: pct(3) },
        { label: 'Modul 4', value: pct(4) },
        { label: 'Kuis Akhir', value: finalPct }
    ];

    host.innerHTML = `
        <div class="s17-kpis">
            <div class="s17-kpi"><strong>${completedModules}/4</strong><span>Modul Selesai</span></div>
            <div class="s17-kpi"><strong>${attempted}/5</strong><span>Evaluasi Diisi</span></div>
            <div class="s17-kpi"><strong>${correct}/${answered || 0}</strong><span>Jawaban Benar</span></div>
            <div class="s17-kpi"><strong>${passed}/5</strong><span>Evaluasi Lulus</span></div>
        </div>
        <div class="s17-main-grid">
            <div class="s17-card s17-radar-card">
                <div class="s17-card-head">
                    <h2>Diagram Jaring Capaian</h2>
                    <span class="s17-pill">5 Aspek K3</span>
                </div>
                <div class="s17-radar-wrap">${buildRadarSvg(radarAxes)}</div>
            </div>
            <div class="s17-card s17-table-card">
                <div class="s17-card-head">
                    <h2>Rekap Progres &amp; Evaluasi Seluruh Modul</h2>
                    <span class="s17-pill">${passed}/5 Lulus</span>
                </div>
                <div class="s17-unified-list">
                    ${modules.map(([label, title, m, key, evalType]) => {
                        const completion = pct(m);
                        const result = quizResults[key];
                        const statusCls = result ? (result.passed ? 'is-pass' : 'is-fail') : '';
                        const scoreTxt = result
                            ? (evalType === 'Skenario' ? (result.passed ? 'Tepat (100)' : 'Belum tepat') : `${result.score}/${result.total}`)
                            : 'Belum dikerjakan';
                        const statusTxt = result ? (result.passed ? 'Lulus' : 'Ulangi') : '-';
                        return `<div class="s17-uni-row ${statusCls}">
                            <div class="s17-uni-mod">
                                <strong>${label}: ${title}</strong>
                                <div class="s17-uni-bar-wrap">
                                    <div class="bar"><span style="width:${completion}%"></span></div>
                                    <span>${completion}%</span>
                                </div>
                            </div>
                            <div class="s17-uni-eval">
                                <small>${evalType}</small>
                                <strong>${scoreTxt}</strong>
                            </div>
                            <em class="s17-uni-status">${statusTxt}</em>
                        </div>`;
                    }).join('')}
                    <div class="s17-uni-row is-final ${finalRes ? (finalRes.passed ? 'is-pass' : 'is-fail') : ''}">
                        <div class="s17-uni-mod">
                            <strong>Kuis Akhir Komprehensif</strong>
                            <div class="s17-uni-bar-wrap">
                                <div class="bar"><span style="width:${finalPct}%"></span></div>
                                <span>${finalPct}%</span>
                            </div>
                        </div>
                        <div class="s17-uni-eval">
                            <small>10 Soal</small>
                            <strong>${finalRes ? `${finalRes.score}/${finalRes.total}` : 'Belum dikerjakan'}</strong>
                        </div>
                        <em class="s17-uni-status">${finalRes ? (finalRes.passed ? 'Lulus' : 'Belum lulus') : '-'}</em>
                    </div>
                </div>
            </div>
        </div>`;
}

onEnter['scene-17'] = renderLearningSummary;

// Modul 3 & 4
onEnter['scene-18'] = () => {
    const qHost = $('#quiz-final');
    if (qHost) runQuiz(qHost, QUIZ_FINAL, { title: 'Kuis Akhir', statKey: 'final', pass: 0.7, passLabel: 'Lihat Hasil & Lencana', passTo: 'scene-17', onPass: (s, n) => { const fs = $('#final-score'); if (fs) fs.textContent = `${s}/${n}`; } });
};

/* ---------- Modul 2: tahapan ---------- */
const STEPS = [
    ['Daftar aktivitas kerja', 'Petakan seluruh aktivitas di area bongkar muat: menurunkan muatan, menumpuk, mengangkut dengan forklift, hingga membersihkan area.'],
    ['Kenali sumber bahaya', 'Untuk tiap aktivitas, cari sumber bahaya: alat berat, material, lantai, kabel, posisi kerja, dan kondisi lingkungan.'],
    ['Kumpulkan informasi lapangan', 'Gunakan observasi, wawancara, inspeksi, riwayat kecelakaan, dan JSA untuk mendapatkan gambaran yang utuh.'],
    ['Catat dan dokumentasikan', 'Tulis bahaya yang ditemukan beserta lokasi dan foto agar dapat ditindaklanjuti dan dipantau.'],
    ['Nilai risiko', 'Tentukan tingkat risiko dari kemungkinan terjadi dan keparahan dampaknya (rendah, sedang, tinggi).'],
    ['Tetapkan pengendalian dan pantau', 'Pilih pengendalian yang paling efektif, laksanakan, lalu tinjau ulang secara berkala.']
];
(() => {
    const wrap = $('#steps');
    if (wrap) {
        const seen = new Set();
        STEPS.forEach((s, i) => {
            if (i) wrap.insertAdjacentHTML('beforeend', '<span class="step-line"></span>');
            wrap.insertAdjacentHTML('beforeend', `<button class="step" type="button" data-i="${i}" aria-label="Tahap ${i + 1}">${i + 1}</button>`);
        });
        $$('.step', wrap).forEach(b => b.addEventListener('click', () => {
            const i = +b.dataset.i; seen.add(i);
            $$('.step', wrap).forEach(x => { x.classList.toggle('active', x === b); x.classList.toggle('seen', seen.has(+x.dataset.i)); });
            const st = $('#step-title'); if (st) st.textContent = `Tahap ${i + 1}: ${STEPS[i][0]}`;
            const sd = $('#step-desc'); if (sd) sd.textContent = STEPS[i][1];
            if (seen.size === STEPS.length) mark(2, 'tahap');
        }));
    }
})();

/* ---------- Modul 2: temukan bahaya (EVE-Style Probe Scanner) ---------- */
const HAZ_TARGETS = [
    { id: 0, x: 25.5, y: 22, title: 'Tumpukan miring di rak', text: 'Tumpukan miring di rak: berpotensi roboh dan menimpa pekerja.' },
    { id: 1, x: 29, y: 78, title: 'Tumpahan oli di lantai', text: 'Tumpahan oli di lantai: risiko terpeleset.' },
    { id: 2, x: 44.5, y: 59, title: 'Pekerja di jalur forklift', text: 'Pekerja di jalur forklift: risiko tertabrak.' },
    { id: 3, x: 70, y: 83, title: 'Kabel melintang di lantai', text: 'Kabel melintang di lantai: risiko tersandung.' },
    { id: 4, x: 89, y: 55, title: 'Jalur evakuasi terhalang', text: 'Jalur evakuasi terhalang barang: menghambat penyelamatan saat darurat.' }
];
const HAZ_DECOYS = [
    { x: 37.5, y: 37, label: 'APAR terpasang rapi & siap pakai' },
    { x: 10, y: 80, label: 'Palet tersusun rapi & stabil' },
    { x: 69, y: 44, label: 'Pengawas ber-APD lengkap di jalur hijau' },
    { x: 62, y: 30, label: 'Papan informasi K3 & rak rapi' }
];
const HAZ_TEXT = HAZ_TARGETS.map(h => h.text);

(() => {
    const hazList = $('#hazard-found');
    const stage = $('#m2h-scanner-stage');
    const probe = $('#m2h-probe');
    const probeBadge = $('#m2h-probe-badge');
    const pinsWrap = $('#m2h-found-pins');
    const radiusSlider = $('#m2h-radius-slider');
    const radiusVal = $('#m2h-radius-val');
    const signalPctEl = $('#m2h-signal-pct');
    const signalFill = $('#m2h-signal-fill');
    const scanBtn = $('#m2h-scan-btn');
    const feedbackEl = $('#m2h-scan-feedback');
    const checklistTrigger = $('#m2h-checklist-trigger');
    const checklistTriggerSub = $('#m2h-ct-sub');
    const checklistModal = $('#m2h-checklist-modal');
    const checklistModalBody = $('#m2h-checklist-modal-body');
    if (!hazList || !stage || !probe || !radiusSlider || !scanBtn) return;

    const found = new Set();
    let probeX = 50;
    let probeY = 48;
    let probeR = Number(radiusSlider.value) || 24;
    let dragging = false;

    const setFeedback = (text, tone = '') => {
        if (!feedbackEl) return;
        feedbackEl.textContent = text;
        feedbackEl.className = `m2h-scan-feedback${tone ? ` is-${tone}` : ''}`;
    };

    const evalSignal = () => {
        const aspect = 9 / 16;
        let bestPct = 0;
        let bestTarget = null;
        for (const h of HAZ_TARGETS) {
            if (found.has(h.id)) continue;
            const dist = Math.hypot(probeX - h.x, (probeY - h.y) * aspect);
            if (dist > probeR) continue;
            const centerScore = Math.max(0, 1 - dist / probeR);
            const focusScore = Math.max(0.25, Math.min(1, (31 - probeR) / 20));
            const pct = Math.round(Math.min(100, (0.22 + 0.78 * centerScore) * focusScore * 100));
            if (pct > bestPct) {
                bestPct = pct;
                bestTarget = h;
            }
        }
        return { pct: bestPct, target: bestTarget };
    };

    const findNearbyDecoy = () => {
        const aspect = 9 / 16;
        for (const d of HAZ_DECOYS) {
            const dist = Math.hypot(probeX - d.x, (probeY - d.y) * aspect);
            if (dist <= Math.max(10, probeR * 0.85)) return d;
        }
        return null;
    };

    const updateProbeUI = () => {
        probe.style.setProperty('--px', `${probeX.toFixed(1)}%`);
        probe.style.setProperty('--py', `${probeY.toFixed(1)}%`);
        probe.style.setProperty('--pr', `${probeR}%`);
        if (radiusVal) {
            radiusVal.textContent = probeR <= 11 ? 'Fokus' : probeR <= 19 ? 'Sedang' : 'Luas';
        }
        const { pct } = evalSignal();
        const state = pct >= 85 ? 'lock' : pct >= 50 ? 'warm' : pct >= 15 ? 'detect' : 'idle';
        probe.dataset.signal = state;
        probe.classList.toggle('is-complete', found.size === HAZ_TARGETS.length);
        if (probeBadge) probeBadge.textContent = `${pct}%`;
        if (signalPctEl) {
            signalPctEl.textContent = `${pct}%`;
            signalPctEl.dataset.signal = state;
        }
        if (signalFill) {
            signalFill.style.width = `${pct}%`;
            signalFill.dataset.signal = state;
        }
        scanBtn.classList.toggle('is-ready', pct >= 85);
    };

    const renderProgress = () => {
        const hc = $('#hazard-count');
        if (hc) hc.textContent = found.size;
        const pill = $('#m2h-status-pill');
        if (pill) {
            pill.textContent = found.size === 5 ? 'Semua lengkap' : `${found.size} / 5 ditemukan`;
            pill.classList.toggle('is-complete', found.size === 5);
        }
        if (checklistTriggerSub) {
            checklistTriggerSub.textContent = found.size === 5
                ? '5 / 5 bahaya ditemukan · Semua lengkap!'
                : `${found.size} / 5 bahaya ditemukan · Ketuk untuk lihat`;
        }
        const dots = $$('#hazard-progress-dots span');
        dots.forEach((dot, idx) => dot.classList.toggle('done', idx < found.size));
        const btnAfter = $('#btn-after-find');
        if (btnAfter) {
            const unlocked = found.size === 5 || (progress[2] || []).includes('temukan');
            btnAfter.hidden = !unlocked;
            btnAfter.classList.toggle('hint-pulse', found.size === 5);
        }
    };

    const markSlotFound = (i) => {
        const slot = hazList.querySelector(`[data-slot="${i}"]`);
        if (slot) {
            slot.classList.add('is-found');
            const numEl = slot.querySelector('.m2h-slot-num');
            const textEl = slot.querySelector('.m2h-slot-text');
            if (numEl) numEl.textContent = '✓';
            if (textEl) textEl.textContent = HAZ_TEXT[i];
        }
        const target = HAZ_TARGETS[i];
        if (pinsWrap && target && !pinsWrap.querySelector(`[data-pin="${i}"]`)) {
            const pin = document.createElement('span');
            pin.className = 'm2h-found-pin';
            pin.dataset.pin = String(i);
            pin.style.left = `${target.x}%`;
            pin.style.top = `${target.y}%`;
            pin.title = target.title;
            pin.textContent = '✓';
            pinsWrap.appendChild(pin);
        }
    };

    const moveProbeFromEvent = (e) => {
        if (found.size === HAZ_TARGETS.length) return;
        const rect = stage.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
        probeX = Math.max(4, Math.min(96, x));
        probeY = Math.max(6, Math.min(94, y));
        updateProbeUI();
    };

    stage.addEventListener('pointerdown', (e) => {
        dragging = true;
        if (stage.setPointerCapture) {
            try { stage.setPointerCapture(e.pointerId); } catch (_) {}
        }
        moveProbeFromEvent(e);
    });
    stage.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        moveProbeFromEvent(e);
    });
    const endDrag = () => { dragging = false; };
    stage.addEventListener('pointerup', endDrag);
    stage.addEventListener('pointercancel', endDrag);

    radiusSlider.addEventListener('input', () => {
        probeR = Number(radiusSlider.value);
        updateProbeUI();
    });

    scanBtn.addEventListener('click', () => {
        if (found.size === HAZ_TARGETS.length) return;
        const { pct, target } = evalSignal();
        if (target && pct >= 85) {
            found.add(target.id);
            markSlotFound(target.id);
            renderProgress();
            if (found.size === HAZ_TARGETS.length) {
                mark(2, 'temukan');
                setFeedback('Semua 5 potensi bahaya berhasil dipindai & dicatat!', 'ok');
            } else {
                setFeedback(`Terdeteksi: ${target.title}! Lingkaran pemindai diperbarui.`, 'ok');
                /* Perbarui ke 1 lingkaran baru (radius luas) agar tidak spam lingkaran */
                probeR = 24;
                radiusSlider.value = '24';
                probeX = 50;
                probeY = 48;
                probe.classList.remove('is-respawn');
                void probe.offsetWidth;
                probe.classList.add('is-respawn');
            }
            updateProbeUI();
            return;
        }
        if (pct >= 15) {
            setFeedback(`Sinyal ${pct}% — perkecil radius lingkaran & geser lebih dekat ke pusat bahaya!`, 'warn');
            return;
        }
        const decoy = findNearbyDecoy();
        if (decoy) {
            setFeedback(`Area Aman: ${decoy.label}. Bukan bahaya — pindai area lain!`, 'safe');
        } else {
            setFeedback('Tidak ada sinyal bahaya di lingkaran ini. Perbesar radius untuk menyapu area lebih luas.', 'idle');
        }
    });

    if (checklistTrigger && checklistModal && checklistModalBody) {
        const closeChecklist = () => { if (checklistModal.open) checklistModal.close(); };
        checklistModal.querySelector('.m1-law-modal-close')?.addEventListener('click', closeChecklist);
        checklistModal.querySelector('.m1-law-modal-ok')?.addEventListener('click', closeChecklist);
        checklistModal.addEventListener('click', e => { if (e.target === checklistModal) closeChecklist(); });
        checklistTrigger.addEventListener('click', () => {
            const card = document.querySelector('#scene-08 .m2h-checklist-card');
            if (!card) return;
            checklistModalBody.innerHTML = card.innerHTML;
            if (!checklistModal.open) checklistModal.showModal();
        });
    }

    onEnter['scene-08'] = () => {
        renderProgress();
        updateProbeUI();
    };
    renderProgress();
    updateProbeUI();
})();

/* ---------- Modul 2: latihan penilaian risiko ---------- */
(() => {
    const scene = $('#scene-09');
    const msg = $('#risk-msg');
    const pool = $('#risk-picks');
    const zones = $$('.risk-level-zone', scene || document);
    const cards = $$('.risk-image-card:not([data-risk-clone])', scene || document);
    const countText = $('#risk-count');
    const placedText = $('#risk-placed');
    const checkButton = $('#risk-check');
    const nextButton = $('#btn-after-risk');
    if (!scene || !msg || !pool || !countText || !placedText || !checkButton || !nextButton || !cards.length) return;

    let selectedCard = null;
    const carouselMedia = window.matchMedia('(max-width: 760px)');
    const levelNames = { rendah: 'Rendah', sedang: 'Sedang', tinggi: 'Tinggi' };

    function setMessage(text, state = '') {
        msg.textContent = text;
        msg.className = `risk-message${state ? ` ${state}` : ''}`;
    }

    function syncCarouselClones() {}

    function getSourceCard(card) {
        return card && card.dataset.riskClone === 'true'
            ? cards.find(item => item.dataset.riskCard === card.dataset.riskCard)
            : card;
    }

    function clearFeedback() {
        cards.forEach(card => {
            card.classList.remove('ok', 'bad', 'show');
            const note = card.querySelector('.risk-answer-note');
            note.hidden = true;
            note.textContent = '';
        });
        syncCarouselClones();
    }

    function selectCard(card) {
        if (selectedCard === card) {
            card.classList.remove('is-selected');
            card.setAttribute('aria-pressed', 'false');
            selectedCard = null;
            setMessage('Pilihan kartu dibatalkan.');
            syncCarouselClones();
            return;
        }
        clearFeedback();
        if (selectedCard) {
            selectedCard.classList.remove('is-selected');
            selectedCard.setAttribute('aria-pressed', 'false');
        }
        selectedCard = card;
        card.classList.add('is-selected');
        card.setAttribute('aria-pressed', 'true');
        setMessage(`"${card.querySelector('.risk-image-name').textContent}" dipilih. Pilih kategori risiko.`);
        syncCarouselClones();
    }

    function updateCounts() {
        let placed = 0;
        zones.forEach(zone => {
            const level = zone.dataset.level;
            const cardsInZone = cards.filter(card => card.dataset.assignedLevel === level).length;
            placed += cardsInZone;
            zone.classList.toggle('has-cards', cardsInZone > 0);
            zone.querySelector(`[data-zone-count="${level}"]`).textContent = `${cardsInZone} kartu`;
            zone.querySelector('.risk-empty-hint').textContent =
                cardsInZone ? 'Kartu sudah ditempatkan' : 'Letakkan kartu di sini';
        });
        countText.textContent = `${placed} / ${cards.length} ditempatkan`;
        placedText.textContent = placed;
        checkButton.disabled = placed === 0;
        syncCarouselClones();
        return placed;
    }

    function assignCard(card, level) {
        if (!card || !levelNames[level]) return;
        clearFeedback();
        card.dataset.assignedLevel = level;
        const assignedLabel = card.querySelector('.risk-assigned-level');
        assignedLabel.textContent = levelNames[level];
        assignedLabel.hidden = false;
        card.classList.remove('is-selected', 'is-dragging');
        card.setAttribute('aria-pressed', 'false');
        selectedCard = null;
        const placed = updateCounts();
        setMessage(`"${card.querySelector('.risk-image-name').textContent}" ditempatkan pada risiko ${levelNames[level]}.`);
    }

    function removeAssignment(card) {
        if (!card || !card.dataset.assignedLevel) return;
        clearFeedback();
        delete card.dataset.assignedLevel;
        const assignedLabel = card.querySelector('.risk-assigned-level');
        assignedLabel.hidden = true;
        assignedLabel.textContent = '';
        const placed = updateCounts();
        setMessage(`Penempatan dibatalkan. ${placed} dari ${cards.length} kartu sudah dikategorikan.`);
    }

    function resetBoard() {
        cards.forEach(card => {
            card.classList.remove('is-selected', 'is-dragging', 'ok', 'bad', 'show');
            card.setAttribute('aria-pressed', 'false');
            delete card.dataset.assignedLevel;
            const assignedLabel = card.querySelector('.risk-assigned-level');
            assignedLabel.hidden = true;
            assignedLabel.textContent = '';
            const note = card.querySelector('.risk-answer-note');
            note.hidden = true;
            note.textContent = '';
        });
        zones.forEach(zone => zone.classList.remove('has-cards', 'is-drag-over'));
        selectedCard = null;
        updateCounts();
        checkButton.disabled = true;
        setMessage('Pilih kartu, lalu pilih kategori risiko.');
        nextButton.hidden = !(progress[2] || []).includes('risiko');
    }

    checkButton.addEventListener('click', () => {
        const placed = updateCounts();
        if (!placed) {
            setMessage('Tempatkan kartu pada kategori risiko terlebih dahulu.', 'bad');
            return;
        }

        clearFeedback();
        let correct = 0;
        let incorrect = 0;
        cards.forEach(card => {
            const assignedLevel = card.dataset.assignedLevel;
            if (!assignedLevel) return;
            const isCorrect = assignedLevel === card.dataset.correctLevel;
            const note = card.querySelector('.risk-answer-note');
            card.classList.add(isCorrect ? 'ok' : 'bad', 'show');
            note.hidden = false;
            note.textContent = isCorrect
                ? card.dataset.explanation
                : `Seharusnya: ${levelNames[card.dataset.correctLevel]}. ${card.dataset.explanation}`;
            if (isCorrect) correct++;
            else incorrect++;
        });
        syncCarouselClones();

        const unplaced = cards.length - placed;
        if (!incorrect && !unplaced) {
            setMessage(`Benar! Semua ${cards.length} kartu sudah berada di tingkat risiko yang sesuai.`, 'ok');
            nextButton.hidden = false;
            nextButton.classList.add('hint-pulse');
            checkButton.disabled = true;
            if (!(progress[2] || []).includes('risiko')) mark(2, 'risiko');
            return;
        }

        nextButton.hidden = !(progress[2] || []).includes('risiko');
        checkButton.disabled = false;
        const feedback = [`${correct} benar`, `${incorrect} salah`];
        if (unplaced) feedback.push(`${unplaced} belum ditempatkan`);
        setMessage(`${feedback.join(' · ')}. Kartu bertanda silang menunjukkan kategori yang tepat.`, 'bad');
    });

    scene.addEventListener('click', event => {
        const target = event.target instanceof Element ? event.target : null;
        if (!target) return;
        const card = target.closest('.risk-image-card');
        if (card) {
            selectCard(getSourceCard(card));
            return;
        }
        const dropTarget = target.closest('.risk-drop-target');
        if (dropTarget) {
            if (!selectedCard) {
                setMessage('Pilih kartu gambar terlebih dahulu.', 'bad');
                return;
            }
            assignCard(selectedCard, dropTarget.dataset.level);
            return;
        }
    });

    scene.addEventListener('dragstart', event => {
        const target = event.target instanceof Element ? event.target : null;
        const card = target && target.closest('.risk-image-card');
        if (!card || !event.dataTransfer) return;
        event.dataTransfer.setData('text/plain', card.dataset.riskCard);
        event.dataTransfer.effectAllowed = 'move';
        card.classList.add('is-dragging');
    });

    scene.addEventListener('dragend', event => {
        const target = event.target instanceof Element ? event.target : null;
        const card = target && target.closest('.risk-image-card');
        if (card) card.classList.remove('is-dragging');
        zones.forEach(zone => zone.classList.remove('is-drag-over'));
        pool.classList.remove('is-drag-over');
    });

    scene.addEventListener('dragover', event => {
        const target = event.target instanceof Element ? event.target : null;
        const destination = target && target.closest('.risk-level-zone, #risk-picks');
        if (!destination) return;
        event.preventDefault();
        if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
        destination.classList.add('is-drag-over');
    });

    scene.addEventListener('dragleave', event => {
        const target = event.target instanceof Element ? event.target : null;
        const destination = target && target.closest('.risk-level-zone, #risk-picks');
        if (destination && !destination.contains(event.relatedTarget)) destination.classList.remove('is-drag-over');
    });

    scene.addEventListener('drop', event => {
        const target = event.target instanceof Element ? event.target : null;
        const dropTarget = target && target.closest('.risk-level-zone, #risk-picks');
        if (!dropTarget) return;
        event.preventDefault();
        zones.forEach(zone => zone.classList.remove('is-drag-over'));
        pool.classList.remove('is-drag-over');
        const id = event.dataTransfer && event.dataTransfer.getData('text/plain');
        const card = cards.find(item => item.dataset.riskCard === id);
        if (!card) return;
        if (dropTarget === pool) {
            removeAssignment(card);
            return;
        }
        const zone = dropTarget.closest('.risk-level-zone');
        if (zone) assignCard(card, zone.dataset.level);
    });

    /* Carousel 2 kartu dengan tombol panah khas pada mobile (#scene-09) */
    const chevronLeft = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>';
    const chevronRight = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>';
    let riskShell = pool.parentElement && pool.parentElement.classList.contains('risk-carousel-shell')
        ? pool.parentElement
        : null;
    if (!riskShell) {
        riskShell = document.createElement('div');
        riskShell.className = 'risk-carousel-shell';
        pool.parentNode.insertBefore(riskShell, pool);
        const prevBtn = document.createElement('button');
        prevBtn.type = 'button';
        prevBtn.className = 'risk-carousel-arrow is-prev';
        prevBtn.setAttribute('aria-label', 'Geser kartu risiko ke kiri');
        prevBtn.innerHTML = chevronLeft;
        const nextBtn = document.createElement('button');
        nextBtn.type = 'button';
        nextBtn.className = 'risk-carousel-arrow is-next';
        nextBtn.setAttribute('aria-label', 'Geser kartu risiko ke kanan');
        nextBtn.innerHTML = chevronRight;
        riskShell.append(prevBtn, pool, nextBtn);
    }
    const riskPrevBtn = riskShell.querySelector('.risk-carousel-arrow.is-prev');
    const riskNextBtn = riskShell.querySelector('.risk-carousel-arrow.is-next');
    const riskTotalPages = Math.max(1, Math.ceil(cards.length / 2));
    let riskPageIndex = 0;

    function syncRiskArrows() {
        if (!riskPrevBtn || !riskNextBtn) return;
        const isMobile = carouselMedia.matches;
        riskPrevBtn.classList.toggle('is-hidden', !isMobile || riskPageIndex <= 0);
        riskNextBtn.classList.toggle('is-hidden', !isMobile || riskPageIndex >= riskTotalPages - 1);
    }

    function goRiskPage(page, instant = false) {
        riskPageIndex = Math.max(0, Math.min(riskTotalPages - 1, page));
        if (carouselMedia.matches && pool.clientWidth > 0 && cards.length) {
            const baseLeft = cards[0].offsetLeft;
            const targetCard = cards[riskPageIndex * 2];
            const targetLeft = targetCard ? Math.max(0, targetCard.offsetLeft - baseLeft) : 0;
            if (instant) pool.scrollLeft = targetLeft;
            else pool.scrollTo({ left: targetLeft, behavior: 'smooth' });
        } else {
            pool.scrollLeft = 0;
        }
        syncRiskArrows();
    }

    if (riskPrevBtn) riskPrevBtn.addEventListener('click', () => goRiskPage(riskPageIndex - 1));
    if (riskNextBtn) riskNextBtn.addEventListener('click', () => goRiskPage(riskPageIndex + 1));

    function configureCarousel() {
        $$('[data-risk-clone="true"]', pool).forEach(clone => clone.remove());
        requestAnimationFrame(() => goRiskPage(riskPageIndex, true));
    }

    window.addEventListener('resize', () => goRiskPage(riskPageIndex, true));
    if (carouselMedia.addEventListener) carouselMedia.addEventListener('change', configureCarousel);
    else carouselMedia.addListener(configureCarousel);
    resetBoard();
    configureCarousel();
    onEnter['scene-09'] = () => {
        resetBoard();
        riskPageIndex = 0;
        configureCarousel();
    };
})();
/* ---------- Modul 3: APD ---------- */
const APD_INFO = {
    helm: {
        tag: 'Pelindung Kepala · APD 1',
        title: 'Helm Safety (dengan tali dagu)',
        desc: 'Melindungi kepala dari benda jatuh dan benturan. Tali dagu menjaga helm tetap terpasang saat menunduk atau bergerak.',
        tip: '<strong>Aturan Pakai:</strong> Kencangkan tali dagu dan segera ganti helm bila retak atau pernah terbentur keras.',
        svg: '<svg viewBox="0 0 64 64" width="46" height="46"><g stroke="#162b50" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"><path d="M8 40C8 20 20 12 32 12S56 20 56 40Z" fill="#ffd23f"/><rect x="29" y="12" width="6" height="28" fill="#f0b000"/><rect x="4" y="40" width="56" height="9" rx="4.5" fill="#f0b000"/></g></svg>'
    },
    kacamata: {
        tag: 'Pelindung Wajah & Napas · APD 2',
        title: 'Masker & Kacamata Safety',
        desc: 'Kacamata melindungi mata dari debu dan percikan; masker melindungi saluran napas dari debu muatan.',
        tip: '<strong>Aturan Pakai:</strong> Wajib dipakai saat membuka terpal truk atau memindahkan muatan berdebu.',
        svg: '<svg viewBox="0 0 64 64" width="46" height="46"><g stroke="#162b50" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"><path d="M14 36Q32 31 50 36L46 54Q32 61 18 54Z" fill="#e8edf2"/><circle cx="21" cy="24" r="10" fill="#bfe1f5"/><circle cx="43" cy="24" r="10" fill="#bfe1f5"/><path d="M31 24H33"/></g></svg>'
    },
    rompi: {
        tag: 'Visibilitas Tubuh · APD 3',
        title: 'Rompi High-Vis',
        desc: 'Warna terang dan strip reflektif membuat pekerja mudah terlihat oleh operator forklift dan pengemudi truk.',
        tip: '<strong>Aturan Pakai:</strong> Gunakan selalu di area lalu lintas forklift, terutama saat kondisi ramai atau minim cahaya.',
        svg: '<svg viewBox="0 0 64 64" width="46" height="46"><g stroke="#162b50" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"><path d="M16 8L26 8L32 22L38 8L48 8L56 20V56H8V20Z" fill="#f58b22"/><path d="M8 34H56M8 45H56" stroke="#e8edf2" stroke-width="5"/><path d="M32 22V56"/></g></svg>'
    },
    sarung: {
        tag: 'Pelindung Tangan · APD 4',
        title: 'Sarung Tangan Kerja',
        desc: 'Melindungi tangan dari gesekan, goresan, dan titik jepit saat memegang atau menggeser muatan.',
        tip: '<strong>Aturan Pakai:</strong> Pilih ukuran yang pas di tangan dan memiliki permukaan anti-licin.',
        svg: '<svg viewBox="0 0 64 64" width="46" height="46"><g stroke="#162b50" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"><rect x="19" y="26" width="28" height="26" rx="9" fill="#8b5e3c"/><rect x="19" y="8" width="6.5" height="26" rx="3.2" fill="#8b5e3c"/><rect x="27" y="4" width="6.5" height="30" rx="3.2" fill="#8b5e3c"/><rect x="35" y="6" width="6.5" height="28" rx="3.2" fill="#8b5e3c"/><rect x="43" y="12" width="6" height="24" rx="3" fill="#8b5e3c"/><rect x="16" y="50" width="34" height="10" rx="3" fill="#2b4d8c"/></g></svg>'
    },
    sepatu: {
        tag: 'Pelindung Kaki · APD 5',
        title: 'Sepatu Safety (Steel Toe)',
        desc: 'Ujung baja melindungi jari dari beban tindih, sedangkan sol anti-slip mengurangi risiko terpeleset di lantai licin.',
        tip: '<strong>Aturan Pakai:</strong> Pastikan tali sepatu terikat rapi dan sol belum aus sebelum masuk area gudang.',
        svg: '<svg viewBox="0 0 64 64" width="46" height="46"><g stroke="#162b50" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"><path d="M18 8H36V32L52 38Q58 41 58 48V54H18Z" fill="#2d3748"/><path d="M40 40L52 44Q58 46 58 50V54H40Z" fill="#9aa6b8"/><rect x="16" y="52" width="44" height="7" rx="2" fill="#1a202c"/></g></svg>'
    }
};
(() => {
    const apdDetailEl = $('#apd-detail');
    if (!apdDetailEl) return;
    const order = ['helm', 'kacamata', 'rompi', 'sarung', 'sepatu'];
    const seen = new Set(getReadItems('m3-apd').filter(id => order.includes(id)));
    if ((progress[3] || []).includes('apd-lihat')) order.forEach(id => seen.add(id));
    const defaultIcon = '<svg viewBox="0 0 64 64" width="44" height="44" fill="none" stroke="#3262ad" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M32 8L12 16v14c0 13.5 8.5 24 20 28 11.5-4 20-14.5 20-28V16L32 8z"/><path d="M23 32l6 6 12-12"/></svg>';
    const updateProgress = () => {
        const pt = $('#apd-progress-text');
        if (pt) pt.textContent = `${seen.size} / 5 APD`;
        $$('#apd-progress-dots span').forEach((dot, idx) => dot.classList.toggle('done', seen.has(order[idx])));
    };
    const syncCards = activeId => {
        $$('#scene-12 [data-apd]').forEach(el => {
            const isMatch = activeId && el.dataset.apd === activeId;
            el.classList.toggle('active', Boolean(isMatch));
            const isSeen = seen.has(el.dataset.apd);
            el.classList.toggle(el.classList.contains('hs') ? 'found' : 'seen', isSeen);
            const statusEl = el.querySelector('.m3a-card-status');
            if (statusEl) statusEl.textContent = isSeen ? '✓ Dibaca' : 'Belum dibuka';
        });
    };
    const show = id => {
        const info = APD_INFO[id];
        if (!info) return;
        seen.add(id);
        saveReadItem('m3-apd', id);
        const iconEl = $('#apd-detail-icon');
        const tagEl = $('#apd-detail-tag');
        const titleEl = $('#apd-detail-title');
        const descEl = $('#apd-detail-desc');
        const tipEl = $('#apd-detail-tip');
        if (iconEl && tagEl && titleEl && descEl && tipEl) {
            iconEl.innerHTML = info.svg;
            tagEl.textContent = info.tag;
            titleEl.textContent = info.title;
            descEl.textContent = info.desc;
            tipEl.innerHTML = info.tip;
            tipEl.hidden = false;
        } else {
            apdDetailEl.innerHTML = `<h3>${info.title}</h3><p style="margin:0">${info.desc}</p>`;
        }
        syncCards(id);
        updateProgress();
        if (seen.size === 5) mark(3, 'apd-lihat');
    };
    $$('#scene-12 [data-apd]').forEach(el => el.addEventListener('click', () => show(el.dataset.apd)));
    onEnter['scene-12'] = () => {
        getReadItems('m3-apd').forEach(id => { if (order.includes(id)) seen.add(id); });
        if ((progress[3] || []).includes('apd-lihat')) order.forEach(id => seen.add(id));
        syncCards(null);
        if (seen.size === 0) {
            const iconEl = $('#apd-detail-icon');
            const tagEl = $('#apd-detail-tag');
            const titleEl = $('#apd-detail-title');
            const descEl = $('#apd-detail-desc');
            const tipEl = $('#apd-detail-tip');
            if (iconEl && tagEl && titleEl && descEl && tipEl) {
                iconEl.innerHTML = defaultIcon;
                tagEl.textContent = 'Pilih APD';
                titleEl.textContent = 'Klik Tombol APD untuk Melihat Penjelasan';
                descEl.textContent = 'Setiap pekerjaan bongkar muat wajib dilengkapi 5 APD standar. Pilih salah satu tombol di bawah untuk mempelajari fungsi dan cara pemakaiannya.';
                tipEl.hidden = true;
                tipEl.innerHTML = '';
            }
        }
        updateProgress();
    };
    syncCards(null);
    updateProgress();
})();
(() => {
    const fb = $('#apd-feedback');
    if (!fb) return;
    const cards = $$('.apd-card');
    const count = () => { $('#apd-selected-count').textContent = cards.filter(c => c.getAttribute('aria-pressed') === 'true').length; };
    cards.forEach(c => c.addEventListener('click', () => {
        c.setAttribute('aria-pressed', c.getAttribute('aria-pressed') !== 'true');
        c.classList.remove('correct', 'incorrect'); count();
    }));
    $('#btn-check-apd').addEventListener('click', () => {
        let wrong = 0, missing = 0;
        cards.forEach(c => {
            const on = c.getAttribute('aria-pressed') === 'true', ok = c.dataset.correct === '1';
            c.classList.remove('correct', 'incorrect');
            if (on && ok) c.classList.add('correct');
            if (on && !ok) { c.classList.add('incorrect'); wrong++; }
            if (!on && ok) missing++;
        });
        if (!wrong && !missing) { 
            fb.textContent = 'Benar. Kelima APD wajib sudah dipilih.'; 
            fb.className = 'msg ok'; 
            const btnFin = $('#btn-finish-m3');
            if (btnFin) {
                btnFin.hidden = false; 
                btnFin.classList.add('hint-pulse');
            }
            mark(3, 'apd-latihan'); 
        }
        else { fb.textContent = `${wrong ? wrong + ' pilihan bukan APD wajib. ' : ''}${missing ? missing + ' APD wajib belum dipilih.' : ''}`; fb.className = 'msg bad'; }
    });
    const bFinM3 = $('#btn-finish-m3'); if (bFinM3) bFinM3.addEventListener('click', () => goTo('scene-02'));
    onEnter['scene-13'] = () => { cards.forEach(c => { c.setAttribute('aria-pressed', 'false'); c.classList.remove('correct', 'incorrect'); }); count(); fb.textContent = ''; $('#btn-finish-m3').hidden = true; };
})();

/* ---------- Modul 4 ---------- */
const PROC = [
    ['Inspeksi APD Mandiri', 'Pastikan seluruh APD sesuai pekerjaan, pas dipakai, dan dalam kondisi layak sebelum memasuki area bongkar muat.', ['Helm tidak retak dengan tali dagu terpasang kencang.', 'Sepatu safety utuh, sol anti-selip, dan tali terikat rapi.', 'Rompi reflektif bersih dan terlihat jelas dari segala arah.', 'Sarung tangan tidak robek serta memberi pegangan kuat.', 'Laporkan dan ganti APD yang rusak sebelum mulai bekerja.']],
    ['Cek Area Kerja', 'Amati area dan jalur kerja untuk mengenali potensi tersandung, tertabrak, atau tertimpa sebelum mulai bekerja.', ['Pastikan lantai bebas oli, genangan, kabel, dan penghalang.', 'Cek kestabilan tumpukan; jangan menarik muatan yang bergeser.', 'Pastikan jalur pejalan kaki dan forklift terpisah dengan jelas.', 'Pastikan akses keluar-masuk dan jarak pandang tidak terhalang.', 'Hentikan persiapan dan laporkan bahaya yang belum terkendali.']],
    ['Komunikasi & Koordinasi', 'Pastikan operator dan rekan kerja memahami posisi, tugas, serta isyarat sebelum melintas atau menangani muatan.', ['Lakukan kontak mata dan tunggu tanda operator sebelum melintas.', 'Gunakan isyarat tangan baku dari satu pemberi aba-aba saja.', 'Posisikan tubuh terlihat operator dan di luar jalur muatan.', 'Klarifikasi ulang setiap instruksi yang masih kurang jelas.', 'Hentikan kerja bila komunikasi putus atau ada orang masuk zona.']],
    ['Operasional & Postur Aman', 'Kerjakan sesuai prosedur, cek kestabilan muatan, gunakan alat bantu, dan jaga keseimbangan tubuh.', ['Tekuk lutut, punggung tetap lurus, dan dekatkan beban ke tubuh.', 'Jangan memutar pinggang saat membawa beban; putar langkah kaki.', 'Gunakan alat bantu atau angkat tim untuk beban berat/besar.', 'Jangan berdiri di bawah muatan terangkat atau jalur alat berat.', 'Jangan melompat dari bak truk; gunakan tangga atau akses resmi.']],
    ['Penutupan & Lapor', 'Pastikan area kembali aman dan rapi setelah selesai, lalu laporkan setiap temuan untuk giliran kerja berikutnya.', ['Susun muatan dan alat di tempatnya tanpa menutup jalur kerja.', 'Rapikan area dan kembalikan peralatan dalam kondisi terpantau.', 'Laporkan bahaya, kerusakan alat, insiden, dan near-miss ke pengawas.', 'Sertakan lokasi, kondisi temuan, dan tindakan awal yang dilakukan.', 'Periksa kondisi diri dan segera laporkan bila ada cedera/keluhan.']]
];
const PROC_MOBILE_LABELS = ['APD', 'Area', 'Koordinasi', 'Operasional', 'Penutupan'];
(() => {
    const wrap = $('#proc-steps');
    if (!wrap) return;
    const seen = new Set(getReadItems('m4-proc').map(Number).filter(n => n >= 0 && n < PROC.length));
    if ((progress[4] || []).includes('prosedur')) PROC.forEach((_, idx) => seen.add(idx));
    PROC.forEach((p, i) => wrap.insertAdjacentHTML('beforeend', `<button type="button" data-i="${i}" aria-label="Langkah ${i + 1}: ${p[0]}"><span class="m4p-step-index" aria-hidden="true">${i + 1}</span><span class="m4p-step-label">${p[0]}</span><span class="m4p-step-mobile-label" aria-hidden="true">${PROC_MOBILE_LABELS[i]}</span></button>`));
    const procModal = $('#m4p-proc-modal');
    const procModalTabs = $('#m4p-modal-tabs');
    const procTrigger = $('#m4p-steps-trigger');
    const procTriggerCount = $('#m4p-tr-count');
    const procModalNext = $('#m4p-modal-next');
    const procModalSta = $('#m4p-modal-sta');
    let activeStepIdx = 0;

    if (procModalTabs) {
        PROC.forEach((p, i) => {
            procModalTabs.insertAdjacentHTML('beforeend', `<button type="button" class="m4p-modal-tab" data-i="${i}">${i + 1}. ${PROC_MOBILE_LABELS[i]}</button>`);
        });
    }

    const syncProcModal = i => {
        if (procTriggerCount) procTriggerCount.textContent = `${seen.size}/${PROC.length}`;
        if (!procModal) return;
        const mNum = $('#m4p-modal-num');
        const mTag = $('#m4p-modal-tag');
        const mTitle = $('#m4p-modal-title');
        const mDesc = $('#m4p-modal-desc');
        const mList = $('#m4p-modal-list');
        if (mNum) mNum.textContent = i + 1;
        if (mTag) mTag.textContent = `Langkah ${i + 1} dari ${PROC.length}`;
        if (mTitle) mTitle.textContent = PROC[i][0];
        if (mDesc) mDesc.textContent = PROC[i][1];
        if (mList) mList.innerHTML = PROC[i][2].map(t => `<li>${t}</li>`).join('');
        if (procModalSta) procModalSta.hidden = i !== 2;
        if (procModalTabs) {
            $$('.m4p-modal-tab', procModalTabs).forEach((btn, n) => {
                btn.classList.toggle('is-active', n === i);
                btn.classList.toggle('is-read', seen.has(n));
            });
        }
        if (procModalNext) {
            procModalNext.textContent = i < PROC.length - 1 ? `Langkah ${i + 2} →` : 'Selesai & Tutup';
        }
    };

    const show = i => {
        activeStepIdx = i;
        seen.add(i);
        saveReadItem('m4-proc', i);
        $('#proc-num').textContent = i + 1;
        $('#proc-title').textContent = PROC[i][0];
        $('#proc-desc').textContent = PROC[i][1];
        $('#proc-list').innerHTML = PROC[i][2].map(t => `<li>${t}</li>`).join('');
        const staButton = $('#sta-open');
        if (staButton) staButton.hidden = i !== 2;
        $$('button', wrap).forEach((b, n) => {
            b.classList.toggle('active', n === i);
            b.classList.toggle('seen', seen.has(n));
            if (n === i) b.setAttribute('aria-current', 'step');
            else b.removeAttribute('aria-current');
        });
        const pt = $('#proc-progress-text');
        if (pt) pt.textContent = `${seen.size} / ${PROC.length} Langkah`;
        $$('#proc-progress-dots span').forEach((dot, idx) => dot.classList.toggle('done', seen.has(idx)));
        if (seen.size === PROC.length) {
            mark(4, 'prosedur');
            const btnScen = $('#btn-to-scenario');
            if (btnScen) {
                btnScen.disabled = false;
                btnScen.classList.add('hint-pulse');
            }
        }
        syncProcModal(i);
    };
    $$('button', wrap).forEach(b => b.addEventListener('click', () => show(+b.dataset.i)));
    if (procModalTabs) {
        $$('.m4p-modal-tab', procModalTabs).forEach(b => b.addEventListener('click', () => show(+b.dataset.i)));
    }
    if (procTrigger && procModal) {
        procTrigger.addEventListener('click', () => {
            show(activeStepIdx);
            if (!procModal.open) procModal.showModal();
        });
        $('#m4p-modal-close')?.addEventListener('click', () => procModal.close());
        procModal.addEventListener('click', e => { if (e.target === procModal) procModal.close(); });
        if (procModalNext) {
            procModalNext.addEventListener('click', () => {
                if (activeStepIdx < PROC.length - 1) show(activeStepIdx + 1);
                else procModal.close();
            });
        }
    }
    const staDialog = $('#sta-dialog');
    const staOpen = $('#sta-open');
    const staClose = $('#sta-close');
    const staDone = $('#sta-done');
    if (procModalSta && staDialog) {
        procModalSta.addEventListener('click', () => {
            if (!staDialog.open) staDialog.showModal();
        });
    }
    if (staDialog && staOpen && staClose && staDone) {
        const closeStaDialog = () => staDialog.close();
        staOpen.addEventListener('click', () => {
            staDialog.showModal();
            staClose.focus();
        });
        staClose.addEventListener('click', closeStaDialog);
        staDone.addEventListener('click', closeStaDialog);
        staDialog.addEventListener('keydown', event => {
            if (event.key === 'Escape') {
                event.preventDefault();
                closeStaDialog();
            }
        });
        staDialog.addEventListener('click', event => {
            if (event.target === staDialog) closeStaDialog();
        });
        staDialog.addEventListener('close', () => staOpen.focus());
    }
    onEnter['scene-14'] = () => {
        getReadItems('m4-proc').forEach(n => { const idx = Number(n); if (idx >= 0 && idx < PROC.length) seen.add(idx); });
        if ((progress[4] || []).includes('prosedur')) PROC.forEach((_, idx) => seen.add(idx));
        const btnScen = $('#btn-to-scenario');
        if (btnScen) btnScen.disabled = !(seen.size === PROC.length || (progress[4] || []).includes('prosedur'));
        show(0);
    };
    show(0);
})();

(() => {
    const simFrame = $('#m4-sim-frame');
    if (!simFrame) return;
    const btnFinish = $('#btn-sim-finish');
    const statusBadge = $('#sim-status');

    const syncSimDone = done => {
        if (btnFinish) {
            btnFinish.disabled = !done;
            btnFinish.classList.toggle('hint-pulse', done);
        }
        if (statusBadge) {
            statusBadge.innerHTML = done ? '<span>&#10003; Skenario selesai</span>' : '<span>Skenario berjalan</span>';
            statusBadge.classList.toggle('is-done', done);
        }
    };

    onEnter['scene-15'] = () => {
        const src = simFrame.dataset.src;
        if (src && simFrame.getAttribute('src') !== src) {
            simFrame.setAttribute('src', src);
        }
        syncSimDone((progress[4] || []).includes('skenario'));
    };

    window.addEventListener('message', event => {
        const data = event && event.data;
        if (!data || typeof data !== 'object') return;
        if (data.type === 'K3_SKENARIO_COMPLETE') {
            mark(4, 'skenario');
            const prevHp = getSimStats().scenarioBestHp || 0;
            updateSimStats({
                scenarioDone: true,
                scenarioBestHp: Math.max(prevHp, Number(data.hp) || 0)
            });
            syncSimDone(true);
        } else if (data.type === 'K3_SKENARIO_EXIT') {
            mark(4, 'skenario');
            updateSimStats({ scenarioDone: true });
            syncSimDone(true);
            goTo('scene-16q');
        }
    });

    window.addEventListener('pagehide', () => {
        if (simFrame.getAttribute('src') !== 'about:blank') {
            simFrame.setAttribute('src', 'about:blank');
        }
    });
})();

/* ---------- Reset ---------- */
const bReset = $('#btn-reset');
if (bReset) {
    bReset.addEventListener('click', () => {
        progress = {};
        quizResults = {};
        readItems = {};
        save();
        try {
            localStorage.removeItem(QUIZ_STORE);
            localStorage.removeItem(READ_STORE);
            localStorage.removeItem(SIM_STORE);
        } catch (e) {}
        renderMenu();
        updateScoreUI();
        goTo('scene-01');
    });
}

/* ---------- Modul 2: Interaksi Pill Hazard vs Risk ---------- */
const HVR_DATA = {
    hazard: {
        tag: 'Topik 1 dari 3',
        title: 'HAZARD (Bahaya)',
        icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
        desc: 'Segala sumber, situasi, atau aktivitas yang berpotensi menimbulkan cedera, penyakit akibat kerja, kerusakan peralatan, atau gangguan lingkungan.',
        example: '<strong>Contoh di Gudang:</strong> Genangan oli di lantai, tumpukan palet miring, atau forklift melintas tanpa klakson.'
    },
    risk: {
        tag: 'Topik 2 dari 3',
        title: 'RISK (Risiko)',
        icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
        desc: 'Peluang atau kemungkinan terjadinya dampak buruk dari suatu bahaya, diukur bersama dengan tingkat keparahan (konsekuensi) yang ditimbulkannya.',
        example: '<strong>Contoh di Gudang:</strong> Peluang pekerja terpeleset genangan oli dengan keparahan cedera punggung atau kepala.'
    },
    formula: {
        tag: 'Topik 3 dari 3',
        title: 'RUMUS RISIKO',
        icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="8" y1="10" x2="8.01" y2="10"/><line x1="12" y1="10" x2="12.01" y2="10"/><line x1="16" y1="10" x2="16.01" y2="10"/><line x1="8" y1="14" x2="8.01" y2="14"/><line x1="12" y1="14" x2="12.01" y2="14"/><line x1="16" y1="14" x2="16.01" y2="14"/></svg>',
        desc: 'Tingkat Risiko = Kemungkinan (Likelihood) × Keparahan (Severity). Mengukur seberapa sering potensi bahaya ditemui dan seberapa fatal akibatnya.',
        example: '<strong>Contoh:</strong> Tumpahan oli di area lalu lintas padat = Kemungkinan Tinggi × Dampak Sedang → Risiko Tinggi (wajib segera dibersihkan).'
    }
};

const hvrTitle = document.getElementById('hvr-callout-title');
const hvrTag = document.getElementById('hvr-callout-tag');
const hvrIcon = document.getElementById('hvr-callout-icon');
const hvrDesc = document.getElementById('hvr-callout-desc');
const hvrExample = document.getElementById('hvr-callout-example');
const hvrPills = document.querySelectorAll('.hvr-pill');
const hvrProgressText = document.getElementById('hvr-progress-text');
const hvrProgressDots = document.querySelectorAll('#hvr-progress-dots span');
const seenHvr = new Set(['hazard']);
const hvrDialog = document.getElementById('hvr-dialog');
const hvrDialogTag = document.getElementById('hvr-dialog-tag');
const hvrDialogTitle = document.getElementById('hvr-dialog-title');
const hvrDialogDesc = document.getElementById('hvr-dialog-desc');
const hvrDialogExample = document.getElementById('hvr-dialog-example');
const hvrDialogClose = hvrDialog?.querySelector('.dlg-close');

if (hvrTitle && hvrPills.length) {
    hvrPills.forEach(pill => {
        pill.addEventListener('click', () => {
            const key = pill.dataset.hvr;
            const data = HVR_DATA[key];
            if (!data) return;
            seenHvr.add(key);
            hvrPills.forEach(p => p.classList.toggle('active', p === pill));
            if (hvrTag) hvrTag.textContent = data.tag;
            if (hvrIcon) hvrIcon.innerHTML = data.icon;
            hvrTitle.textContent = data.title;
            hvrDesc.innerHTML = data.desc;
            hvrExample.innerHTML = data.example;
            if (hvrProgressText) hvrProgressText.textContent = `${seenHvr.size} / 3 Topik`;
            const keys = ['hazard', 'risk', 'formula'];
            hvrProgressDots.forEach((dot, idx) => dot.classList.toggle('done', seenHvr.has(keys[idx])));
            if (hvrDialog && hvrDialogTitle && hvrDialogDesc && hvrDialogExample &&
                window.matchMedia('(max-width: 760px)').matches) {
                if (hvrDialogTag) hvrDialogTag.textContent = data.tag;
                hvrDialogTitle.textContent = data.title;
                hvrDialogDesc.textContent = data.desc;
                hvrDialogExample.innerHTML = data.example;
                if (!hvrDialog.open) hvrDialog.showModal();
            }
        });
    });
}
if (hvrDialogClose && hvrDialog) hvrDialogClose.addEventListener('click', () => hvrDialog.close());
if (hvrDialog) hvrDialog.addEventListener('click', e => {
    if (e.target === hvrDialog) hvrDialog.close();
});

initQuizPrepModal();
initLoginModal();
initSideMenu();
updateUserProfileUI();
renderMenu();
updateModuleProgressUI();
initScoreUI();

// Hash check saat halaman dimuat
const initialHash = window.location.hash.replace('#', '');
if (initialHash && document.getElementById(initialHash) && document.getElementById(initialHash).classList.contains('scene')) {
    goTo(initialHash);
} else {
    const curActive = document.querySelector('.scene.active');
    if (curActive && onEnter[curActive.id]) {
        onEnter[curActive.id]();
    }
}
})();

/* ---------- Balutan Info & Pintasan Zoom Bawaan Browser (Khusus Desktop) ---------- */
(() => {
    const desktopQuery = window.matchMedia('(min-width: 761px)');
    const baseDpr = window.devicePixelRatio || 1;

    const resizeIconSvg = `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <rect x="2.5" y="2.5" width="19" height="19" rx="3.5"></rect>
        <polyline points="10.5 6.5 6.5 6.5 6.5 10.5"></polyline>
        <line x1="6.5" y1="6.5" x2="10.8" y2="10.8"></line>
        <polyline points="13.5 17.5 17.5 17.5 17.5 13.5"></polyline>
        <line x1="17.5" y1="17.5" x2="13.2" y2="13.2"></line>
    </svg>`;

    const zoomButtons = [];
    document.querySelectorAll('.app-bar .btn-sound').forEach(soundBtn => {
        if (soundBtn.nextElementSibling && soundBtn.nextElementSibling.classList.contains('btn-zoom-desktop')) return;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn btn-ghost btn-zoom-desktop';
        btn.setAttribute('aria-label', 'Panduan ukuran layar browser');
        btn.title = 'Ukuran Layar Browser (Ctrl + Scroll)';
        btn.innerHTML = resizeIconSvg;
        soundBtn.insertAdjacentElement('afterend', btn);
        zoomButtons.push(btn);
    });

    const dialog = document.createElement('dialog');
    dialog.id = 'k3-zoom-dialog';
    dialog.className = 'sound-modal zoom-modal';
    dialog.setAttribute('aria-labelledby', 'k3-zoom-title');
    dialog.innerHTML = `
        <div class="sound-modal-inner">
            <div class="sound-modal-head">
                <div>
                    <span class="sound-modal-eyebrow">Ukuran Layar Browser</span>
                    <h2 id="k3-zoom-title">Atur Skala Tampilan</h2>
                </div>
                <button class="sound-modal-close" type="button" aria-label="Tutup panduan ukuran">&times;</button>
            </div>

            <div class="sound-row">
                <div class="sound-row-top">
                    <div class="sound-row-label">
                        <strong>Skala Browser Saat Ini</strong>
                        <small>Disarankan antara 90% &ndash; 125%</small>
                    </div>
                    <output id="k3-zoom-val" class="zoom-pct-pill">100%</output>
                </div>
                <ul class="zoom-shortcut-list">
                    <li><span>Perbesar / Perkecil cepat</span><kbd>Ctrl</kbd> + <kbd>Scroll</kbd></li>
                    <li><span>Perbesar bertahap</span><kbd>Ctrl</kbd> + <kbd>+</kbd></li>
                    <li><span>Perkecil bertahap</span><kbd>Ctrl</kbd> + <kbd>&minus;</kbd></li>
                    <li><span>Kembalikan normal (100%)</span><kbd>Ctrl</kbd> + <kbd>0</kbd></li>
                </ul>
            </div>

            <div class="sound-modal-foot">
                <button class="btn btn-primary sound-modal-done" type="button">Mengerti</button>
            </div>
        </div>
    `;
    document.body.appendChild(dialog);

    const valOut = dialog.querySelector('#k3-zoom-val');

    function syncBrowserZoomInfo() {
        document.documentElement.style.zoom = '';
        const estPct = Math.round(((window.devicePixelRatio || 1) / baseDpr) * 100);
        if (valOut) valOut.textContent = `${estPct}%`;
        zoomButtons.forEach(b => {
            b.title = `Ukuran Layar Browser (${estPct}%) · Gunakan Ctrl + Scroll`;
            b.classList.toggle('is-zoomed', desktopQuery.matches && estPct !== 100);
        });
    }

    document.addEventListener('click', e => {
        if (e.target.closest('.btn-zoom-desktop')) {
            syncBrowserZoomInfo();
            if (!dialog.open) dialog.showModal();
        }
    });

    dialog.querySelector('.sound-modal-close')?.addEventListener('click', () => dialog.close());
    dialog.querySelector('.sound-modal-done')?.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
    window.addEventListener('resize', syncBrowserZoomInfo);

    try { localStorage.removeItem('k3_desktop_zoom'); } catch (_) {}
    syncBrowserZoomInfo();
})();

/* ---------- Logika Audio Global (Musik & SFX Terpisah via Modal Dialog) ---------- */
(() => {
    const legacyOn = localStorage.getItem('k3_sound_on') !== 'false';
    const clamp01 = (val, fallback) => {
        const n = parseFloat(val);
        return Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : fallback;
    };

    let musicOn = localStorage.getItem('k3_music_on') !== null
        ? localStorage.getItem('k3_music_on') !== 'false'
        : legacyOn;
    let musicVol = clamp01(localStorage.getItem('k3_music_volume') ?? localStorage.getItem('k3_sound_volume'), 0.25);

    let sfxOn = localStorage.getItem('k3_sfx_on') !== null
        ? localStorage.getItem('k3_sfx_on') !== 'false'
        : legacyOn;
    let sfxVol = clamp01(localStorage.getItem('k3_sfx_volume'), 0.5);

    let audioCtx = null;
    let sfxGain = null;

    function getAudioCtx() {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return null;
        if (!audioCtx) {
            audioCtx = new Ctx();
            sfxGain = audioCtx.createGain();
            sfxGain.gain.value = sfxVol;
            sfxGain.connect(audioCtx.destination);
        }
        return audioCtx;
    }

    function triggerTone(ctx, variant) {
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const overtone = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = variant === 'back' ? 'triangle' : 'sine';
        overtone.type = 'triangle';

        const f1 = variant === 'back' ? 440 : (variant === 'primary' ? 620 : 540);
        const f2 = variant === 'back' ? 310 : (variant === 'primary' ? 920 : 760);

        osc.frequency.setValueAtTime(f1, now);
        osc.frequency.exponentialRampToValueAtTime(f2, now + 0.05);
        overtone.frequency.setValueAtTime(f1 * 1.5, now);
        overtone.frequency.exponentialRampToValueAtTime(f2 * 1.5, now + 0.05);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.24, now + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);

        osc.connect(gain);
        overtone.connect(gain);
        gain.connect(sfxGain || ctx.destination);

        osc.start(now);
        overtone.start(now);
        osc.stop(now + 0.09);
        overtone.stop(now + 0.09);
    }

    function playButtonSound(variant = 'default') {
        if (!sfxOn || sfxVol <= 0) return;
        try {
            const ctx = getAudioCtx();
            if (!ctx) return;
            if (ctx.state === 'suspended') {
                ctx.resume().then(() => triggerTone(ctx, variant)).catch(() => {});
            } else {
                triggerTone(ctx, variant);
            }
        } catch (e) {}
    }

    document.addEventListener('pointerdown', (e) => {
        const btn = e.target.closest('button, .btn, summary, .choice, .pick, .risk-col, .m2i-step, .m2i-method-card, .m3a-card, .practice-card, .hvr-pill, .hs, .control-topic, .quiz-opt');
        if (!btn || btn.disabled) return;
        if (btn.classList.contains('sound-toggle-btn')) return;
        const isPrimary = btn.classList.contains('btn-primary') || btn.classList.contains('practice-go') || btn.classList.contains('m2i-modal-ok');
        const isBack = btn.classList.contains('btn-secondary') || btn.classList.contains('btn-ghost');
        playButtonSound(isPrimary ? 'primary' : (isBack ? 'back' : 'default'));
    }, true);

    const bgm = document.getElementById('bgm-player');
    const soundButtons = Array.from(document.querySelectorAll('.btn-sound'));
    if (!soundButtons.length) return;

    const dialog = document.createElement('dialog');
    dialog.id = 'k3-sound-dialog';
    dialog.className = 'sound-modal';
    dialog.setAttribute('aria-labelledby', 'k3-sound-title');
    dialog.innerHTML = `
        <div class="sound-modal-inner">
            <div class="sound-modal-head">
                <div>
                    <span class="sound-modal-eyebrow">Pengaturan Audio</span>
                    <h2 id="k3-sound-title">Musik &amp; Efek Suara</h2>
                </div>
                <button class="sound-modal-close" type="button" aria-label="Tutup pengaturan audio">&times;</button>
            </div>

            <div class="sound-row" data-channel="music">
                <div class="sound-row-top">
                    <div class="sound-row-label">
                        <strong>Musik Latar (BGM)</strong>
                        <small>Musik pengiring selama belajar</small>
                    </div>
                    <button class="sound-toggle-btn" id="toggle-music" type="button" aria-pressed="true">Aktif</button>
                </div>
                <div class="sound-row-slider">
                    <input id="slider-music" class="sound-slider" type="range" min="0" max="100" step="1" aria-label="Volume musik latar">
                    <output id="val-music" class="sound-val">25%</output>
                </div>
            </div>

            <div class="sound-row" data-channel="sfx">
                <div class="sound-row-top">
                    <div class="sound-row-label">
                        <strong>Efek Suara (SFX)</strong>
                        <small>Suara klik tombol &amp; interaksi</small>
                    </div>
                    <button class="sound-toggle-btn" id="toggle-sfx" type="button" aria-pressed="true">Aktif</button>
                </div>
                <div class="sound-row-slider">
                    <input id="slider-sfx" class="sound-slider" type="range" min="0" max="100" step="1" aria-label="Volume efek suara">
                    <output id="val-sfx" class="sound-val">50%</output>
                </div>
            </div>

            <div class="sound-modal-foot">
                <button class="btn btn-primary sound-modal-done" type="button">Selesai</button>
            </div>
        </div>
    `;
    document.body.appendChild(dialog);

    const toggleMusicBtn = dialog.querySelector('#toggle-music');
    const sliderMusic = dialog.querySelector('#slider-music');
    const valMusic = dialog.querySelector('#val-music');
    const toggleSfxBtn = dialog.querySelector('#toggle-sfx');
    const sliderSfx = dialog.querySelector('#slider-sfx');
    const valSfx = dialog.querySelector('#val-sfx');
    const closeBtn = dialog.querySelector('.sound-modal-close');
    const doneBtn = dialog.querySelector('.sound-modal-done');

    function syncUI() {
        const mPct = Math.round(musicVol * 100);
        const sPct = Math.round(sfxVol * 100);
        const anyOn = (musicOn && mPct > 0) || (sfxOn && sPct > 0);

        soundButtons.forEach(btn => {
            btn.textContent = anyOn ? '🔊' : '🔇';
            btn.title = 'Pengaturan Audio (Musik & SFX)';
            btn.setAttribute('aria-label', 'Pengaturan Audio (Musik & SFX)');
            btn.setAttribute('aria-haspopup', 'dialog');
        });

        toggleMusicBtn.textContent = musicOn ? 'Aktif' : 'Mati';
        toggleMusicBtn.classList.toggle('is-on', musicOn);
        toggleMusicBtn.setAttribute('aria-pressed', String(musicOn));
        sliderMusic.value = String(mPct);
        sliderMusic.disabled = !musicOn;
        valMusic.textContent = `${mPct}%`;

        toggleSfxBtn.textContent = sfxOn ? 'Aktif' : 'Mati';
        toggleSfxBtn.classList.toggle('is-on', sfxOn);
        toggleSfxBtn.setAttribute('aria-pressed', String(sfxOn));
        sliderSfx.value = String(sPct);
        sliderSfx.disabled = !sfxOn;
        valSfx.textContent = `${sPct}%`;
    }

    function applyMusic() {
        localStorage.setItem('k3_music_on', String(musicOn));
        localStorage.setItem('k3_music_volume', String(musicVol));
        if (bgm) {
            bgm.volume = musicVol;
            if (musicOn && musicVol > 0) {
                const savedTime = parseFloat(localStorage.getItem('k3_bgm_time') || '0');
                if (!isNaN(savedTime) && Math.abs(bgm.currentTime - savedTime) > 2) {
                    bgm.currentTime = savedTime;
                }
                bgm.play().catch(() => {});
            } else {
                bgm.pause();
            }
        }
        syncUI();
    }

    function applySfx() {
        localStorage.setItem('k3_sfx_on', String(sfxOn));
        localStorage.setItem('k3_sfx_volume', String(sfxVol));
        if (sfxGain && audioCtx) {
            sfxGain.gain.setTargetAtTime(sfxVol, audioCtx.currentTime, 0.02);
        }
        syncUI();
    }

    toggleMusicBtn.addEventListener('click', () => {
        musicOn = !musicOn;
        applyMusic();
        if (sfxOn) playButtonSound('default');
    });

    sliderMusic.addEventListener('input', () => {
        musicVol = Number(sliderMusic.value) / 100;
        if (!musicOn && musicVol > 0) musicOn = true;
        applyMusic();
    });

    toggleSfxBtn.addEventListener('click', () => {
        sfxOn = !sfxOn;
        applySfx();
        if (sfxOn) playButtonSound('primary');
    });

    sliderSfx.addEventListener('input', () => {
        sfxVol = Number(sliderSfx.value) / 100;
        if (!sfxOn && sfxVol > 0) sfxOn = true;
        applySfx();
    });

    sliderSfx.addEventListener('change', () => {
        if (sfxOn) playButtonSound('default');
    });

    const closeModal = () => { if (dialog.open) dialog.close(); };
    closeBtn.addEventListener('click', closeModal);
    doneBtn.addEventListener('click', closeModal);
    dialog.addEventListener('click', e => {
        if (e.target === dialog) closeModal();
    });

    document.addEventListener('click', (e) => {
        const btnSound = e.target.closest('.btn-sound');
        if (btnSound) {
            if (!dialog.open) dialog.showModal();
            return;
        }
        if (bgm && musicOn && musicVol > 0 && bgm.paused) {
            applyMusic();
        }
    });

    window.addEventListener('beforeunload', () => {
        if (bgm && !bgm.paused) {
            localStorage.setItem('k3_bgm_time', bgm.currentTime.toString());
        }
    });

    applySfx();
    applyMusic();
})();

/* ---------- Carousel Navigasi Tab Mobile Gaya YouTube (.mod-tabs) ---------- */
(() => {
    const navs = Array.from(document.querySelectorAll('nav.mod-tabs'));
    if (!navs.length) return;

    const chevronLeft = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>';
    const chevronRight = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>';

    const controllers = [];

    navs.forEach(nav => {
        if (nav.parentElement && nav.parentElement.classList.contains('mod-tabs-shell')) return;
        const shell = document.createElement('div');
        shell.className = 'mod-tabs-shell';
        nav.parentNode.insertBefore(shell, nav);

        const prevBtn = document.createElement('button');
        prevBtn.type = 'button';
        prevBtn.className = 'mod-tabs-arrow is-prev';
        prevBtn.setAttribute('aria-label', 'Geser navigasi ke kiri');
        prevBtn.innerHTML = chevronLeft;

        const nextBtn = document.createElement('button');
        nextBtn.type = 'button';
        nextBtn.className = 'mod-tabs-arrow is-next';
        nextBtn.setAttribute('aria-label', 'Geser navigasi ke kanan');
        nextBtn.innerHTML = chevronRight;

        shell.append(prevBtn, nav, nextBtn);

        const tabs = Array.from(nav.querySelectorAll('.mod-tab'));
        const maxStart = Math.max(0, tabs.length - 2);
        let startIndex = 0;

        const syncArrows = () => {
            const isMobile = window.matchMedia('(max-width: 900px)').matches;
            const hasOverflow = isMobile && maxStart > 0;
            prevBtn.classList.toggle('is-hidden', !hasOverflow || startIndex <= 0);
            nextBtn.classList.toggle('is-hidden', !hasOverflow || startIndex >= maxStart);
        };

        const goStart = (idx, instant = false) => {
            startIndex = Math.max(0, Math.min(maxStart, idx));
            if (window.matchMedia('(max-width: 900px)').matches && nav.clientWidth > 0 && tabs.length) {
                const baseLeft = tabs[0].offsetLeft;
                const targetTab = tabs[startIndex];
                const targetLeft = targetTab ? Math.max(0, targetTab.offsetLeft - baseLeft) : 0;
                if (instant) nav.scrollLeft = targetLeft;
                else nav.scrollTo({ left: targetLeft, behavior: 'smooth' });
            } else {
                nav.scrollLeft = 0;
            }
            syncArrows();
        };

        const centerActive = (instant = false) => {
            const activeIdx = tabs.findIndex(t => t.getAttribute('aria-current') === 'page' || t.classList.contains('is-active'));
            const nextStart = activeIdx >= 0 ? Math.min(activeIdx, maxStart) : 0;
            goStart(nextStart, instant);
        };

        prevBtn.addEventListener('click', () => goStart(startIndex - 2));
        nextBtn.addEventListener('click', () => goStart(startIndex + 2));

        controllers.push({ nav, syncArrows, centerActive, goStart, getStart: () => startIndex });
    });

    const refreshAll = (instant = false) => {
        controllers.forEach(c => c.centerActive(instant));
    };

    window.addEventListener('resize', () => {
        controllers.forEach(c => c.goStart(c.getStart(), true));
    });
    document.addEventListener('click', e => {
        const goEl = e.target.closest('[data-go]');
        if (!goEl) return;
        const clickedTab = e.target.closest('.mod-tab');
        if (clickedTab) {
            const srcNav = clickedTab.closest('nav.mod-tabs');
            const srcCtrl = controllers.find(c => c.nav === srcNav);
            const preservedStart = srcCtrl ? srcCtrl.getStart() : 0;
            window.requestAnimationFrame(() => {
                controllers.forEach(c => c.goStart(preservedStart, true));
            });
            return;
        }
        window.requestAnimationFrame(() => refreshAll(true));
    });

    window.requestAnimationFrame(() => refreshAll(true));
})();

/* ---------- Modal Materi Mobile untuk Modul 1 Hal 3-4, Modul 2 Hal 6, Modul 3 Hal 1 ---------- */
(() => {
    const hasModalScenes = document.getElementById('scene-04')
        || document.getElementById('scene-04b')
        || document.getElementById('scene-11')
        || document.getElementById('scene-12');
    if (!hasModalScenes) return;

    const modal = document.createElement('dialog');
    modal.id = 'm1-law-modal';
    modal.className = 'm1-law-modal';
    modal.setAttribute('aria-label', 'Detail materi K3');
    modal.innerHTML = `
        <div class="m1-law-modal-inner">
            <button class="m1-law-modal-close" type="button" aria-label="Tutup materi">&times;</button>
            <div class="m1-law-modal-body" id="m1-law-modal-body"></div>
            <div class="m1-law-modal-foot">
                <button class="btn btn-primary m1-law-modal-ok" type="button">Saya Mengerti</button>
            </div>
        </div>
    `;
    document.body.appendChild(modal);

    const bodyEl = modal.querySelector('#m1-law-modal-body');
    const closeModal = () => { if (modal.open) modal.close(); };
    modal.querySelector('.m1-law-modal-close').addEventListener('click', closeModal);
    modal.querySelector('.m1-law-modal-ok').addEventListener('click', closeModal);
    modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });

    document.addEventListener('click', e => {
        if (!window.matchMedia('(max-width: 760px)').matches) return;
        const lawBtn = e.target.closest('#scene-04 .m1-law-step, #scene-04b .m1-law-step');
        if (lawBtn) {
            const scene = lawBtn.closest('.scene');
            const detail = scene ? scene.querySelector('.m1-law-detail') : null;
            if (!detail) return;
            window.requestAnimationFrame(() => {
                bodyEl.innerHTML = detail.innerHTML;
                if (!modal.open) modal.showModal();
            });
            return;
        }
        const reportBtn = e.target.closest('#scene-11 #near-report-steps button[data-report-step]');
        if (reportBtn) {
            const detail = document.getElementById('near-report-panel');
            if (!detail) return;
            window.requestAnimationFrame(() => {
                bodyEl.innerHTML = detail.innerHTML;
                if (!modal.open) modal.showModal();
            });
            return;
        }
        const apdBtn = e.target.closest('#scene-12 .m3a-card');
        if (apdBtn) {
            const detail = document.getElementById('apd-detail');
            if (!detail) return;
            window.requestAnimationFrame(() => {
                const iconHtml = document.getElementById('apd-detail-icon')?.innerHTML || '';
                const tagText = document.getElementById('apd-detail-tag')?.textContent || 'APD Wajib';
                const titleText = document.getElementById('apd-detail-title')?.textContent || '';
                const descText = document.getElementById('apd-detail-desc')?.textContent || '';
                const tipEl = document.getElementById('apd-detail-tip');
                const tipHtml = tipEl && !tipEl.hidden ? tipEl.innerHTML : '';
                bodyEl.innerHTML = `
                    <div class="m2-report-detail-head">
                        <span class="m3a-modal-icon" aria-hidden="true">${iconHtml}</span>
                        <div>
                            <span class="m2i-stage-tag">${tagText}</span>
                            <h2>${titleText}</h2>
                        </div>
                    </div>
                    <p>${descText}</p>
                    ${tipHtml ? `<div class="m2-report-example">${tipHtml}</div>` : ''}
                `;
                if (!modal.open) modal.showModal();
            });
        }
    });
})();

/* ---------- Animasi GSAP 3 Global (CDN Online, Ringan & Non-Destruktif) ---------- */
(() => {
    if (typeof window.gsap === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const gsap = window.gsap;

    /* 1. Animasi Masuk Halaman Aktif (Splash, Beranda, Modul 1-4, & Kuis) */
    const animateScene = scene => {
        if (!scene) return;
        const id = scene.id;

        if (id === 'scene-01') {
            const logo = scene.querySelector('.splash-logo');
            const copy = scene.querySelectorAll('.splash-content h1, .splash-content .rule, .splash-content .sub, .splash-content .meta, .splash-content .btn');
            const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
            if (logo) tl.from(logo, { scale: 0.78, opacity: 0, duration: 0.55, ease: 'back.out(1.6)', clearProps: 'transform,opacity' });
            if (copy.length) tl.from(copy, { y: 18, opacity: 0, duration: 0.42, stagger: 0.07, clearProps: 'transform,opacity' }, '-=0.25');
            const vehicles = scene.querySelectorAll('.splash-truck, .splash-forklift');
            if (vehicles.length) {
                gsap.to(vehicles, { y: -6, duration: 2.4, repeat: -1, yoyo: true, ease: 'sine.inOut', stagger: 0.4 });
            }
            return;
        }

        if (id === 'scene-02') {
            const head = scene.querySelector('.beranda-head');
            const cards = scene.querySelectorAll('.module-card');
            const footer = scene.querySelector('.home-footer');
            const tl = gsap.timeline({ defaults: { ease: 'power2.out' } });
            if (head) tl.from(head, { y: 12, opacity: 0, duration: 0.34, clearProps: 'transform,opacity' });
            if (cards.length) tl.from(cards, { y: 18, scale: 0.97, opacity: 0, duration: 0.38, stagger: 0.06, clearProps: 'transform,opacity' }, '-=0.16');
            if (footer) tl.from(footer, { y: 12, opacity: 0, duration: 0.32, clearProps: 'transform,opacity' }, '-=0.18');
            return;
        }

        const header = scene.querySelector('.mod-header, .risk-brief, .practice-brief');
        const items = scene.querySelectorAll(
            '.mod-card, .m1-sb-card, .m1-goal-item, .m1-law-step, .m2i-stage-panel, .m2h-stage-card, .m2h-checklist-card, .risk-level-panel, .m3a-card, .m4-video-panel, .control-topic, .m2-report-steps button'
        );
        const visibleItems = Array.from(items).filter(el => el.offsetParent !== null);
        if (header) {
            gsap.fromTo(header,
                { y: 10, opacity: 0 },
                { y: 0, opacity: 1, duration: 0.3, ease: 'power2.out', clearProps: 'transform,opacity' }
            );
        }
        if (visibleItems.length) {
            gsap.fromTo(visibleItems,
                { y: 14, opacity: 0 },
                { y: 0, opacity: 1, duration: 0.34, stagger: 0.04, ease: 'power2.out', clearProps: 'transform,opacity' }
            );
        }
    };

    /* 2. Animasi Halus pada Isi <dialog> Modal (tidak menyentuh box <dialog> agar posisi/ukuran utuh) */
    if (typeof HTMLDialogElement !== 'undefined' && HTMLDialogElement.prototype.showModal && !HTMLDialogElement.prototype.__k3GsapHooked) {
        const origShowModal = HTMLDialogElement.prototype.showModal;
        HTMLDialogElement.prototype.showModal = function (...args) {
            origShowModal.apply(this, args);
            const inner = this.firstElementChild;
            if (inner) {
                gsap.fromTo(inner,
                    { y: 10, opacity: 0 },
                    { y: 0, opacity: 1, duration: 0.22, ease: 'power2.out', clearProps: 'transform,opacity' }
                );
            }
        };
        HTMLDialogElement.prototype.__k3GsapHooked = true;
    }

    /* 3. Micro-feedback saat memilih kartu/opsi interaktif */
    document.addEventListener('click', e => {
        const card = e.target.closest('.m3a-card, .practice-card, .hvr-pill, .m1-sb-pill, .quiz-opt');
        if (card && !card.disabled) {
            gsap.fromTo(card, { scale: 0.96 }, { scale: 1, duration: 0.22, ease: 'back.out(2)', clearProps: 'transform' });
        }
        if (e.target.closest('[data-go]')) {
            window.requestAnimationFrame(() => {
                const active = document.querySelector('.scene.active');
                if (active) animateScene(active);
            });
        }
    });

    /* Jalankan animasi masuk pada scene awal */
    window.requestAnimationFrame(() => {
        const initialScene = document.querySelector('.scene.active');
        if (initialScene) animateScene(initialScene);
    });
})();
