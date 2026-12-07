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
let progress = (() => { try { const p = JSON.parse(localStorage.getItem(STORE)); if (p && typeof p === 'object') return p; } catch (e) {} return {}; })();
const save = () => { try { localStorage.setItem(STORE, JSON.stringify(progress)); } catch (e) {} };
let quizResults = (() => { try { const r = JSON.parse(localStorage.getItem(QUIZ_STORE)); if (r && typeof r === 'object') return r; } catch (e) {} return {}; })();
const saveQuizResult = (key, score, total, passed) => {
    if (!key) return;
    const previous = quizResults[key] || { attempts: 0 };
    quizResults[key] = { score, total, passed, attempts: previous.attempts + 1 };
    try { localStorage.setItem(QUIZ_STORE, JSON.stringify(quizResults)); } catch (e) {}
    updateScoreUI();
};

function getGamificationScore() {
    let modulePoints = 0;
    [1, 2, 3, 4].forEach(m => {
        if (isComplete(m)) modulePoints += 100;
    });

    const quizKeys = ['m1', 'm2', 'm3', 'final'];
    const quizPoints = quizKeys.reduce((sum, key) => {
        const result = quizResults[key];
        return sum + (result ? result.score * 10 : 0);
    }, 0);

    return {
        total: modulePoints + quizPoints,
        modulePoints,
        quizPoints,
        modules: [1, 2, 3, 4].filter(m => isComplete(m)).length,
        quizzes: quizKeys.filter(key => quizResults[key]).length
    };
}

function getScoreLevel(total) {
    if (total >= 600) return { name: 'Ahli K3', icon: '🏆' };
    if (total >= 400) return { name: 'Pekerja Siaga', icon: '🥇' };
    if (total >= 200) return { name: 'Penjelajah Aman', icon: '🥈' };
    return { name: 'Pemula Siaga', icon: '🥉' };
}

function initScorePopup() {
    if (!document.getElementById('score-dialog')) {
        const dialog = document.createElement('dialog');
        dialog.id = 'score-dialog';
        dialog.setAttribute('aria-labelledby', 'score-dialog-title');
        dialog.innerHTML = `
            <div class="dlg score-dlg">
                <div class="dlg-head">
                    <h2 id="score-dialog-title">Poin &amp; Pencapaian</h2>
                    <button class="dlg-close" type="button" id="score-dialog-close" aria-label="Tutup">&times;</button>
                </div>
                <div class="score-popup-level">
                    <div class="score-popup-trophy" id="score-popup-icon" aria-hidden="true">🏆</div>
                    <div>
                        <span>Peringkat saat ini</span>
                        <strong id="score-popup-level">Pemula Siaga</strong>
                    </div>
                    <div class="score-progress-ring" id="score-progress-ring" role="progressbar" aria-label="Progres penyelesaian modul" aria-valuemin="0" aria-valuemax="4" aria-valuenow="0">
                        <strong id="score-progress-ring-value">0%</strong>
                    </div>
                </div>
                <div class="score-popup-total"><strong id="score-popup-total">0</strong><span>poin</span></div>
                <div class="score-popup-grid">
                    <div><strong id="score-popup-modules">0/4</strong><span>Modul selesai</span></div>
                    <div><strong id="score-popup-quizzes">0/4</strong><span>Kuis dikerjakan</span></div>
                </div>
                <div class="score-popup-breakdown">
                    <div><span>Modul selesai</span><strong id="score-popup-module-points">0 poin</strong></div>
                    <div><span>Jawaban kuis benar</span><strong id="score-popup-quiz-points">0 poin</strong></div>
                </div>
                <p class="score-popup-note">Modul selesai bernilai 100 poin. Setiap jawaban kuis benar bernilai 10 poin.</p>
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
    const level = getScoreLevel(score.total);

    $$('.score-trophy-button').forEach(button => {
        button.setAttribute('aria-label', `Skor ${score.total} poin: ${level.name}`);
        button.title = `${level.name} - ${score.total} poin`;
        const value = $('[data-score-value]', button);
        if (value) value.textContent = score.total;
    });

    const popupTotal = $('#score-popup-total');
    if (popupTotal) {
        popupTotal.textContent = score.total;
        $('#score-popup-level').textContent = level.name;
        $('#score-popup-icon').textContent = level.icon;
        $('#score-popup-modules').textContent = `${score.modules}/4`;
        $('#score-popup-quizzes').textContent = `${score.quizzes}/4`;
        $('#score-popup-module-points').textContent = `${score.modulePoints} poin`;
        $('#score-popup-quiz-points').textContent = `${score.quizPoints} poin`;
        const modulePercent = Math.round(score.modules * 25);
        const ring = $('#score-progress-ring');
        if (ring) {
            ring.style.setProperty('--progress', `${modulePercent * 3.6}deg`);
            ring.setAttribute('aria-valuenow', String(score.modules));
            ring.setAttribute('aria-valuetext', `${score.modules} dari 4 modul selesai`);
            $('#score-progress-ring-value').textContent = `${modulePercent}%`;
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
        { name: 'Kamelia Haniardi', id: '11016124051', photo: 'assets/pengembang/kamelia.png' },
        { name: 'M. Haidar Syarif', id: '11016124093', photo: 'assets/pengembang/haidar.png' },
        { name: 'M. Razan Al Hazmi', id: '11016124014', photo: 'assets/pengembang/razan.png' },
        { name: 'Riska Febriana', id: '11016124008', photo: 'assets/pengembang/riska.png' }
    ];
    const developersDialog = document.createElement('dialog');
    developersDialog.id = 'developers-dialog';
    developersDialog.setAttribute('aria-labelledby', 'developers-title');
    developersDialog.innerHTML = `
        <div class="dlg developer-dialog-content">
            <div class="dlg-head developer-dialog-head">
                <h2 id="developers-title">Pengembang</h2>
                <button class="dlg-close" type="button" aria-label="Tutup">&times;</button>
            </div>
            <div class="developer-grid">
                ${developers.map(person => `
                    <article class="developer-card">
                        <div class="developer-photo">
                            <img src="${person.photo}" alt="Foto ${person.name}" loading="lazy">
                        </div>
                        <h3>${person.name}</h3>
                        <p>${person.id}</p>
                    </article>
                `).join('')}
            </div>
        </div>`;
    document.body.appendChild(developersDialog);
    developersDialog.querySelector('.dlg-close').addEventListener('click', () => developersDialog.close());
    developersDialog.addEventListener('click', event => {
        if (event.target === developersDialog) developersDialog.close();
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
        if (kind === 'developers') developersDialog.showModal();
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
    guideDialogTitle.textContent = guide.querySelector('summary').textContent;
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
if (closeGuideDialog && guideDialog) closeGuideDialog.addEventListener('click', () => guideDialog.close());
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
    controlTopicList.addEventListener('click', syncControlProgress);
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
    const pickQuestions = (source, count) => {
        const list = source.slice();
        if (!count || count >= list.length) return list;
        for (let idx = list.length - 1; idx > 0; idx--) {
            const swap = Math.floor(Math.random() * (idx + 1));
            [list[idx], list[swap]] = [list[swap], list[idx]];
        }
        return list.slice(0, count);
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
                <button class="btn btn-primary mod-btn-next" type="button" id="q-next" disabled>${last ? 'Lihat Hasil Kuis' : 'Pertanyaan Berikutnya &rarr;'}</button>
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

/* ---------- Modul 2: temukan bahaya ---------- */
const HAZ_TEXT = [
    'Tumpukan miring di rak: berpotensi roboh dan menimpa pekerja.',
    'Tumpahan oli di lantai: risiko terpeleset.',
    'Pekerja di jalur forklift: risiko tertabrak.',
    'Kabel melintang di lantai: risiko tersandung.',
    'Jalur evakuasi terhalang barang: menghambat penyelamatan saat darurat.'
];
(() => {
    const hazList = $('#hazard-found');
    if (!hazList) return;
    const found = new Set();
    const hasPrebuiltSlots = !!hazList.querySelector('[data-slot]');
    const render = () => {
        const hc = $('#hazard-count');
        if (hc) hc.textContent = found.size;
        const pill = $('#m2h-status-pill');
        if (pill) {
            pill.textContent = found.size === 5 ? 'Semua lengkap' : `${found.size} / 5 ditemukan`;
            pill.classList.toggle('is-complete', found.size === 5);
        }
        const dots = $$('#hazard-progress-dots span');
        dots.forEach((dot, idx) => dot.classList.toggle('done', idx < found.size));
    };
    const markSlotFound = (i) => {
        const slot = hazList.querySelector(`[data-slot="${i}"]`);
        if (slot) {
            slot.classList.add('is-found');
            const numEl = slot.querySelector('.m2h-slot-num');
            const textEl = slot.querySelector('.m2h-slot-text');
            if (numEl) numEl.textContent = '✓';
            if (textEl) textEl.textContent = HAZ_TEXT[i];
        } else {
            hazList.insertAdjacentHTML('beforeend', `<li>${HAZ_TEXT[i]}</li>`);
        }
    };
    const resetSlots = () => {
        if (!hasPrebuiltSlots) {
            hazList.innerHTML = '';
            return;
        }
        hazList.querySelectorAll('[data-slot]').forEach((slot) => {
            const idx = Number(slot.dataset.slot) + 1;
            slot.classList.remove('is-found');
            const numEl = slot.querySelector('.m2h-slot-num');
            const textEl = slot.querySelector('.m2h-slot-text');
            if (numEl) numEl.textContent = String(idx);
            if (textEl) textEl.textContent = 'Belum ditemukan — klik titik pada gambar';
        });
    };
    $$('[data-h]').forEach(b => b.addEventListener('click', () => {
        const i = +b.dataset.h;
        if (found.has(i)) return;
        found.add(i);
        b.classList.add('found');
        markSlotFound(i);
        render();
        if (found.size === 5) {
            const btnAfter = $('#btn-after-find');
            if (btnAfter) {
                btnAfter.hidden = false;
                btnAfter.classList.add('hint-pulse');
            }
            mark(2, 'temukan');
        }
    }));
    onEnter['scene-08'] = () => {
        found.clear();
        resetSlots();
        $$('[data-h]').forEach(b => b.classList.remove('found'));
        const btnAfter = $('#btn-after-find');
        if (btnAfter) btnAfter.hidden = !(progress[2] || []).includes('temukan');
        render();
    };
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
    const carouselToggle = $('#risk-carousel-toggle');
    if (!scene || !msg || !pool || !countText || !placedText || !checkButton || !nextButton || !carouselToggle || !cards.length) return;

    let selectedCard = null;
    let loopLength = 0;
    let animationFrame = 0;
    let lastFrameTime = 0;
    let pauseUntil = 0;
    let hovered = false;
    let focused = false;
    let pausedByUser = false;
    const carouselMedia = window.matchMedia('(max-width: 760px)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    pausedByUser = reducedMotion.matches;
    const levelNames = { rendah: 'Rendah', sedang: 'Sedang', tinggi: 'Tinggi' };

    function setMessage(text, state = '') {
        msg.textContent = text;
        msg.className = `risk-message${state ? ` ${state}` : ''}`;
    }

    function syncCarouselClones() {
        const clones = $$('[data-risk-clone="true"]', pool);
        clones.forEach(clone => {
            const source = cards.find(card => card.dataset.riskCard === clone.dataset.riskCard);
            if (!source) return;
            clone.className = source.className;
            clone.setAttribute('aria-pressed', source.getAttribute('aria-pressed'));
            if (source.dataset.assignedLevel) clone.dataset.assignedLevel = source.dataset.assignedLevel;
            else delete clone.dataset.assignedLevel;
            ['.risk-assigned-level', '.risk-answer-note'].forEach(selector => {
                const sourceLabel = source.querySelector(selector);
                const cloneLabel = clone.querySelector(selector);
                cloneLabel.textContent = sourceLabel.textContent;
                cloneLabel.hidden = sourceLabel.hidden;
            });
        });
    }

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

    function normalizeCarousel() {
        if (!loopLength) return;
        const wrapAt = pool.scrollWidth - pool.clientWidth - 2;
        if (pool.scrollLeft >= wrapAt) pool.scrollLeft -= loopLength;
        else if (pool.scrollLeft <= 0) pool.scrollLeft += loopLength;
    }

    function animateCarousel(time) {
        animationFrame = 0;
        if (!carouselMedia.matches || !scene.classList.contains('active') || document.hidden) {
            lastFrameTime = 0;
            return;
        }

        if (!pausedByUser && !reducedMotion.matches && !hovered && !focused && time >= pauseUntil) {
            const elapsed = lastFrameTime ? Math.min(time - lastFrameTime, 50) : 16;
            pool.scrollLeft += elapsed * .014;
            normalizeCarousel();
        }
        lastFrameTime = time;
        animationFrame = requestAnimationFrame(animateCarousel);
    }

    function startCarousel() {
        if (!animationFrame && carouselMedia.matches && !pausedByUser && !reducedMotion.matches && scene.classList.contains('active')) {
            animationFrame = requestAnimationFrame(animateCarousel);
        }
    }

    function stopCarousel() {
        if (animationFrame) cancelAnimationFrame(animationFrame);
        animationFrame = 0;
        lastFrameTime = 0;
    }

    function pauseAfterInteraction() {
        pauseUntil = performance.now() + 3000;
    }

    function syncCarouselToggle() {
        carouselToggle.textContent = pausedByUser ? '▶' : 'Ⅱ';
        carouselToggle.setAttribute('aria-pressed', String(pausedByUser));
        carouselToggle.disabled = reducedMotion.matches;
        const label = reducedMotion.matches
            ? 'Gerakan otomatis nonaktif sesuai preferensi perangkat'
            : pausedByUser ? 'Lanjutkan gerakan carousel' : 'Jeda gerakan carousel';
        carouselToggle.setAttribute('aria-label', label);
        carouselToggle.title = label;
    }

    function configureCarousel() {
        stopCarousel();
        $$('[data-risk-clone="true"]', pool).forEach(clone => clone.remove());
        loopLength = 0;
        if (!carouselMedia.matches) return;

        cards.forEach(card => {
            const clone = card.cloneNode(true);
            clone.dataset.riskClone = 'true';
            clone.setAttribute('aria-hidden', 'true');
            clone.setAttribute('tabindex', '-1');
            clone.setAttribute('aria-pressed', 'false');
            pool.append(clone);
        });
        syncCarouselClones();
        requestAnimationFrame(() => {
            if (!carouselMedia.matches || !pool.clientWidth) return;
            const clones = $$('[data-risk-clone="true"]', pool);
            if (!clones.length) return;
            loopLength = clones[0].getBoundingClientRect().left - cards[0].getBoundingClientRect().left;
            if (loopLength <= 0) return;
            pool.scrollLeft = loopLength;
            startCarousel();
        });
    }

    carouselToggle.addEventListener('click', () => {
        pausedByUser = !pausedByUser;
        syncCarouselToggle();
        if (!pausedByUser) {
            pauseAfterInteraction();
            startCarousel();
        }
    });

    pool.addEventListener('pointerenter', event => {
        if (event.pointerType === 'mouse') hovered = true;
    });
    pool.addEventListener('pointerleave', event => {
        if (event.pointerType === 'mouse') {
            hovered = false;
            pauseAfterInteraction();
        }
    });
    pool.addEventListener('pointerdown', pauseAfterInteraction);
    pool.addEventListener('pointerup', pauseAfterInteraction);
    pool.addEventListener('wheel', pauseAfterInteraction, { passive: true });
    pool.addEventListener('focusin', () => { focused = true; });
    pool.addEventListener('focusout', event => {
        if (!pool.contains(event.relatedTarget)) {
            focused = false;
            pauseAfterInteraction();
        }
    });
    pool.addEventListener('scroll', normalizeCarousel, { passive: true });
    window.addEventListener('resize', configureCarousel);
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden) startCarousel();
    });
    if (carouselMedia.addEventListener) carouselMedia.addEventListener('change', configureCarousel);
    else carouselMedia.addListener(configureCarousel);
    const handleMotionPreference = () => {
        pausedByUser = reducedMotion.matches;
        syncCarouselToggle();
        if (pausedByUser) stopCarousel();
        else startCarousel();
    };
    if (reducedMotion.addEventListener) reducedMotion.addEventListener('change', handleMotionPreference);
    else reducedMotion.addListener(handleMotionPreference);
    syncCarouselToggle();
    resetBoard();
    configureCarousel();
    onEnter['scene-09'] = () => {
        resetBoard();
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
    const seen = new Set();
    const order = ['helm', 'kacamata', 'rompi', 'sarung', 'sepatu'];
    const defaultIcon = '<svg viewBox="0 0 64 64" width="44" height="44" fill="none" stroke="#3262ad" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M32 8L12 16v14c0 13.5 8.5 24 20 28 11.5-4 20-14.5 20-28V16L32 8z"/><path d="M23 32l6 6 12-12"/></svg>';
    const updateProgress = () => {
        const pt = $('#apd-progress-text');
        if (pt) pt.textContent = `${seen.size} / 5 APD`;
        $$('#apd-progress-dots span').forEach((dot, idx) => dot.classList.toggle('done', seen.has(order[idx])));
    };
    const show = id => {
        const info = APD_INFO[id];
        if (!info) return;
        seen.add(id);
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
        $$('#scene-12 [data-apd]').forEach(el => {
            const isMatch = el.dataset.apd === id;
            el.classList.toggle('active', isMatch);
            if (seen.has(el.dataset.apd)) {
                el.classList.add(el.classList.contains('hs') ? 'found' : 'seen');
                const statusEl = el.querySelector('.m3a-card-status');
                if (statusEl) statusEl.textContent = '✓ Dibaca';
            }
        });
        updateProgress();
        if (seen.size === 5) mark(3, 'apd-lihat');
    };
    $$('#scene-12 [data-apd]').forEach(el => el.addEventListener('click', () => show(el.dataset.apd)));
    onEnter['scene-12'] = () => {
        seen.clear();
        $$('#scene-12 [data-apd]').forEach(el => {
            el.classList.remove('found', 'seen', 'active');
            const statusEl = el.querySelector('.m3a-card-status');
            if (statusEl) statusEl.textContent = 'Belum dibuka';
        });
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
        updateProgress();
    };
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
    const seen = new Set();
    PROC.forEach((p, i) => wrap.insertAdjacentHTML('beforeend', `<button type="button" data-i="${i}" aria-label="Langkah ${i + 1}: ${p[0]}"><span class="m4p-step-index" aria-hidden="true">${i + 1}</span><span class="m4p-step-label">${p[0]}</span><span class="m4p-step-mobile-label" aria-hidden="true">${PROC_MOBILE_LABELS[i]}</span></button>`));
    const show = i => {
        seen.add(i);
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
    };
    $$('button', wrap).forEach(b => b.addEventListener('click', () => show(+b.dataset.i)));
    const staDialog = $('#sta-dialog');
    const staOpen = $('#sta-open');
    const staClose = $('#sta-close');
    const staDone = $('#sta-done');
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
        seen.clear();
        const btnScen = $('#btn-to-scenario');
        if (btnScen) btnScen.disabled = !(progress[4] || []).includes('prosedur');
        show(0);
    };
})();

const SCEN = {
    A: { cls: 'bad', t: 'Berbahaya', d: 'Melintas tiba-tiba membuat operator tidak sempat melihat atau berhenti. Forklift punya blind spot dan jarak henti yang panjang, sehingga risiko tertabrak sangat tinggi.', s: 0 },
    B: { cls: 'good', t: 'Tepat', d: 'Kontak mata memastikan operator melihat Anda. Menunggu tanda aman sebelum melintas adalah penerapan prinsip Stop–Think–Act.', s: 100 },
    C: { cls: 'mid', t: 'Kurang tepat', d: 'Memanggil rekan tidak menjamin forklift berhenti, dan rekan Anda ikut terpapar bahaya. Komunikasi harus langsung dengan operator.', s: 40 }
};

$$('[data-scenario]').forEach(b => b.addEventListener('click', () => {
    const r = SCEN[b.dataset.scenario];
    saveQuizResult('m4', r.s === 100 ? 1 : 0, 1, r.cls === 'good');
    $('#scenario-card').className = 'result-card m4r-card ' + r.cls;
    $('#scenario-title').textContent = r.t; $('#scenario-desc').textContent = r.d; $('#scenario-score').textContent = `Skor: ${r.s}`;
    $('#scenario-actions').innerHTML = r.cls === 'good'
        ? '<button class="btn btn-success hint-pulse" type="button" id="sc-finish">Lanjut ke Kuis Formatif</button>'
        : '<button class="btn btn-primary hint-pulse" type="button" id="sc-retry">Coba Lagi</button>';
    const f = $('#sc-finish'), t = $('#sc-retry');
    if (f) f.addEventListener('click', () => { mark(4, 'skenario'); goTo('scene-16q'); });
    if (t) t.addEventListener('click', () => goTo('scene-15'));
    goTo('scene-16');
}));

/* ---------- Reset ---------- */
const bReset = $('#btn-reset'); if (bReset) bReset.addEventListener('click', () => { progress = {}; save(); renderMenu(); goTo('scene-01'); });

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
                window.matchMedia('(max-width: 700px)').matches) {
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

/* ---------- Kontrol Zoom Modul 1 ---------- */
(() => {
    const zoomStops = [0.8, 0.9, 1, 1.1];
    let zoomIndex = 2;

    function updateModuleZoom() {
        const zoom = zoomStops[zoomIndex];
        document.documentElement.style.setProperty('--module-content-zoom', String(zoom));
        document.querySelectorAll('[data-module-zoom-value]').forEach(value => {
            value.textContent = `${Math.round(zoom * 100)}%`;
        });
    }

    document.addEventListener('click', e => {
        const zoomButton = e.target.closest('[data-module-zoom]');
        if (!zoomButton) return;

        if (zoomButton.dataset.moduleZoom === 'in') {
            zoomIndex = Math.min(zoomIndex + 1, zoomStops.length - 1);
        } else {
            zoomIndex = Math.max(zoomIndex - 1, 0);
        }
        updateModuleZoom();
    });

    updateModuleZoom();
})();

/* ---------- Logika Audio Global & Tombol Suara ---------- */
(() => {
    let soundOn = localStorage.getItem('k3_sound_on') !== 'false';
    const storedVolume = parseFloat(localStorage.getItem('k3_sound_volume') || '0.25');
    let soundVolume = Number.isFinite(storedVolume) ? Math.min(1, Math.max(0, storedVolume)) : 0.25;
    let audioCtx = null;
    let masterGain = null;

    function getAudioCtx() {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return null;
        if (!audioCtx) {
            audioCtx = new Ctx();
            masterGain = audioCtx.createGain();
            masterGain.gain.value = soundVolume;
            masterGain.connect(audioCtx.destination);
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
        gain.connect(masterGain || ctx.destination);

        osc.start(now);
        overtone.start(now);
        osc.stop(now + 0.09);
        overtone.stop(now + 0.09);
    }

    function playButtonSound(variant = 'default') {
        if (!soundOn) return;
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
        if (btn.classList.contains('btn-sound') || btn.classList.contains('sound-mute-toggle')) return;
        const isPrimary = btn.classList.contains('btn-primary') || btn.classList.contains('practice-go') || btn.classList.contains('m2i-modal-ok');
        const isBack = btn.classList.contains('btn-secondary') || btn.classList.contains('btn-ghost');
        playButtonSound(isPrimary ? 'primary' : (isBack ? 'back' : 'default'));
    }, true);

    const bgm = document.getElementById('bgm-player');
    if (!bgm) return;

    const soundControls = [];
    document.querySelectorAll('.btn-sound').forEach(button => {
        const wrapper = document.createElement('div');
        wrapper.className = 'sound-control';
        button.parentNode.insertBefore(wrapper, button);
        wrapper.appendChild(button);

        const panel = document.createElement('div');
        panel.className = 'sound-volume-panel';

        const muteButton = document.createElement('button');
        muteButton.className = 'sound-mute-toggle';
        muteButton.type = 'button';

        const slider = document.createElement('input');
        slider.className = 'sound-volume-slider';
        slider.type = 'range';
        slider.min = '0';
        slider.max = '100';
        slider.step = '1';
        slider.setAttribute('aria-label', 'Volume suara');

        const value = document.createElement('output');
        value.className = 'sound-volume-value';

        panel.append(muteButton, slider, value);
        wrapper.appendChild(panel);
        soundControls.push({ button, wrapper, muteButton, slider, value });

        slider.addEventListener('input', () => {
            setSoundVolume(Number(slider.value) / 100);
        });
    });

    function setSoundVolume(volume) {
        if (!Number.isFinite(volume)) return;
        soundVolume = Math.min(1, Math.max(0, volume));
        localStorage.setItem('k3_sound_volume', String(soundVolume));
        bgm.volume = soundVolume;
        document.querySelectorAll('video').forEach(video => {
            video.volume = soundVolume;
        });
        if (masterGain && audioCtx) {
            masterGain.gain.setTargetAtTime(soundVolume, audioCtx.currentTime, 0.02);
        }
        updateSoundUI();
    }

    function closeSoundControls() {
        soundControls.forEach(control => {
            control.wrapper.classList.remove('is-open');
        });
        updateSoundUI();
    }

    function updateSoundUI() {
        soundControls.forEach(control => {
            const percentage = Math.round(soundVolume * 100);
            control.button.textContent = soundOn ? '🔊' : '🔇';
            control.button.setAttribute('aria-label', 'Pengatur volume suara');
            control.button.setAttribute('aria-expanded', String(control.wrapper.classList.contains('is-open')));
            control.button.title = 'Pengatur volume suara';
            control.muteButton.textContent = soundOn ? '🔊' : '🔇';
            control.muteButton.setAttribute('aria-label', soundOn ? 'Matikan suara' : 'Nyalakan suara');
            control.muteButton.setAttribute('aria-pressed', String(!soundOn));
            control.slider.value = String(percentage);
            control.value.textContent = `${percentage}%`;
        });
    }

    function playBGM() {
        if (soundOn) {
            const savedTime = parseFloat(localStorage.getItem('k3_bgm_time') || '0');
            if (!isNaN(savedTime) && Math.abs(bgm.currentTime - savedTime) > 2) {
                bgm.currentTime = savedTime;
            }
            bgm.play().catch(() => {});
        } else {
            bgm.pause();
        }
        updateSoundUI();
    }

    function setSoundEnabled(enabled) {
        soundOn = enabled;
        localStorage.setItem('k3_sound_on', String(soundOn));
        document.querySelectorAll('video').forEach(video => {
            video.muted = !soundOn;
        });
        playBGM();
    }

    window.addEventListener('beforeunload', () => {
        if (bgm && !bgm.paused) {
            localStorage.setItem('k3_bgm_time', bgm.currentTime.toString());
        }
    });

    document.addEventListener('click', (e) => {
        const btnSound = e.target.closest('.btn-sound');
        if (btnSound) {
            const control = soundControls.find(item => item.button === btnSound);
            const shouldOpen = !control.wrapper.classList.contains('is-open');
            closeSoundControls();
            if (shouldOpen) control.wrapper.classList.add('is-open');
            updateSoundUI();
            return;
        }
        const muteButton = e.target.closest('.sound-mute-toggle');
        if (muteButton) {
            setSoundEnabled(!soundOn);
            return;
        }
        if (!e.target.closest('.sound-control')) closeSoundControls();
        if (soundOn && bgm.paused) {
            playBGM();
        }
    });

    document.addEventListener('keydown', e => {
        if (e.key !== 'Escape') return;
        const openedControl = soundControls.find(control => control.wrapper.classList.contains('is-open'));
        if (!openedControl) return;
        closeSoundControls();
        openedControl.button.focus();
    });

    setSoundVolume(soundVolume);
    document.querySelectorAll('video').forEach(video => {
        video.muted = !soundOn;
    });
    updateSoundUI();
    playBGM();
})();
