const sounds = {
    blip: { frequency: 440, type: 'square', duration: 0.1 },
    select: { frequency: 660, type: 'square', duration: 0.1 },
    start: { frequency: 880, type: 'square', duration: 0.2 },
    win: { frequency: 1200, type: 'sine', duration: 0.3 },
    // Game Boy Startup Chime approximation
    // Two tones: one high sliding down, one lower. 
    // But the classic one is a distinct "Ba-ding!"
    coin: { frequency: 1046, type: 'square', duration: 0.1 } // High C
};

const AudioContext = window.AudioContext || window.webkitAudioContext;
const audioCtx = new AudioContext();

function playSound(name) {
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
    
    // Special handling for startup chime to sound more like "Nintendo"
    if (name === 'startup') {
        playStartupChime();
        return;
    }

    const sound = sounds[name];
    if (!sound) return;

    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();

    oscillator.type = sound.type;
    oscillator.frequency.setValueAtTime(sound.frequency, audioCtx.currentTime);
    
    gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + sound.duration);

    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    oscillator.start();
    oscillator.stop(audioCtx.currentTime + sound.duration);
}

function playStartupChime() {
    const t = audioCtx.currentTime;
    // Tone 1: High harmonic
    const osc1 = audioCtx.createOscillator();
    const gain1 = audioCtx.createGain();
    osc1.type = 'square';
    osc1.frequency.setValueAtTime(1046, t); // C6
    osc1.frequency.exponentialRampToValueAtTime(2093, t + 0.1); // Slide up to C7
    
    gain1.gain.setValueAtTime(0.1, t);
    gain1.gain.exponentialRampToValueAtTime(0.01, t + 0.6);

    osc1.connect(gain1);
    gain1.connect(audioCtx.destination);
    osc1.start(t);
    osc1.stop(t + 0.6);

    // Tone 2: Slight harmony
    const osc2 = audioCtx.createOscillator();
    const gain2 = audioCtx.createGain();
    osc2.type = 'square';
    osc2.frequency.setValueAtTime(523, t); // C5
    
    gain2.gain.setValueAtTime(0.1, t);
    gain2.gain.exponentialRampToValueAtTime(0.01, t + 0.6);

    osc2.connect(gain2);
    gain2.connect(audioCtx.destination);
    osc2.start(t);
    osc2.stop(t + 0.6);
}

// State Management
const STATES = {
    BOOT: 'BOOT',
    TITLE: 'TITLE',
    MENU: 'MENU',
    GAME: 'GAME',
    MESSAGE: 'MESSAGE',
    PHOTO: 'PHOTO',
    GALLERY: 'GALLERY',
    MEMORIES_GALLERY: 'MEMORIES_GALLERY',
    PHOTO_RESULT: 'PHOTO_RESULT',
    BOOT_SEQUENCE: 'BOOT_SEQUENCE',
    COLLAGE_MENU: 'COLLAGE_MENU',
    SECRET_GALLERY: 'SECRET_GALLERY'
};


let currentState = STATES.BOOT;
let menuIndex = 0;
let collageMenuIndex = 0; // New variable for collage menu
let gameLoopId;
let stream = null; // Camera stream

// Secret Code Variables
const secretSequence = ['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'b', 'a'];
let secretIndex = 0;

const contentDiv = document.getElementById('content');
const startBtn = document.getElementById('btn-start');

// Boot Sequence
document.querySelector('.power-indicator').classList.add('on');

// Input Handling
const buttons = document.querySelectorAll('.d-btn, .btn-round, .pill-btn');

buttons.forEach(btn => {
    btn.addEventListener('touchstart', (e) => {
        e.preventDefault();
        handleInput(btn.dataset.key);
        btn.classList.add('pressed');
        playSound('blip');
    });
    btn.addEventListener('touchend', (e) => {
        e.preventDefault();
        btn.classList.remove('pressed');
    });
    btn.addEventListener('mousedown', () => {
        handleInput(btn.dataset.key);
        btn.classList.add('pressed');
        playSound('blip');
    });
    btn.addEventListener('mouseup', () => {
        btn.classList.remove('pressed');
    });
    btn.addEventListener('mouseleave', () => {
        btn.classList.remove('pressed');
    });
});

document.addEventListener('keydown', (e) => {
    let key = e.key;
    if(key === 'Enter') key = 'Enter'; 
    if(key === 'w') key = 'ArrowUp';
    if(key === 's') key = 'ArrowDown';
    if(key === 'a') key = 'ArrowLeft';
    if(key === 'd') key = 'ArrowRight';
    if(key === 'j') key = 'b';
    if(key === 'k') key = 'a';
    
    const btn = document.querySelector(`[data-key="${key}"]`);
    if(btn) btn.classList.add('pressed');

    handleInput(key);
});

document.addEventListener('keyup', (e) => {
    let key = e.key;
    if(key === 'w') key = 'ArrowUp';
    if(key === 's') key = 'ArrowDown';
    if(key === 'a') key = 'ArrowLeft';
    if(key === 'd') key = 'ArrowRight';
    if(key === 'j') key = 'b';
    if(key === 'k') key = 'a';

    const btn = document.querySelector(`[data-key="${key}"]`);
    if(btn) btn.classList.remove('pressed');
});

function handleInput(key) {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    
    switch(currentState) {
        case STATES.BOOT:
            if(key === 'Enter') {
                playBootAnimation();
            }
            break;
        case STATES.BOOT_SEQUENCE:
            // Input blocked
            break;
        case STATES.COLLAGE_MENU:
            if(key === 'ArrowUp' || key === 'ArrowDown' || key === 'ArrowLeft' || key === 'ArrowRight') {
                collageMenuIndex = (collageMenuIndex + 1) % 2; 
                updateCollageMenuHighlight();
            }
            if(key === 'a' || key === 'Enter') {
                const type = collageMenuIndex === 0 ? 'GRID' : 'STRIP';
                downloadCollage(type);
                showGallery(); 
            }
            if(key === 'b') {
                showGallery();
            }
            break;
        case STATES.TITLE:
            if(key === 'Enter') {
                playSound('select');
                showMenu();
            }
            break;
        case STATES.MENU:
            // Check Secret Code
            if(key === secretSequence[secretIndex]) {
                secretIndex++;
                if(secretIndex === secretSequence.length) {
                    playSound('win'); // Or secret sound
                    showSecretMenu();
                    secretIndex = 0;
                    return;
                }
            } else {
                secretIndex = 0; // Reset if wrong key
                // Retry checking start if key matches first input? 
                // Simple version: Reset.
                if(key === secretSequence[0]) secretIndex = 1;
            }

            if(key === 'ArrowUp') {
                menuIndex = Math.max(0, menuIndex - 1);
                updateMenuHighlight();
            }
            if(key === 'ArrowDown') {
                menuIndex = Math.min(3, menuIndex + 1); 
                updateMenuHighlight();
            }
            if(key === 'a' || key === 'Enter') {
                // If we are in the middle of a code that ends with 'a', this might trigger menu select.
                // The Code ends with 'b', 'a'.
                // If 'a' completes the code, we returned above.
                // If 'a' does NOT complete the code, we process menu select.
                
                playSound('select');
                if(menuIndex === 0) startGame();
                else if(menuIndex === 1) showMessage();
                else if(menuIndex === 2) startPhotoBooth();
                else if(menuIndex === 3) showMemories();
            }
            break;
        case STATES.GAME:
            handleGameInput(key);
            break;
        case STATES.MESSAGE:
            if(key === 'b') {
                showMenu();
            }
            break;
        case STATES.PHOTO:
            if (key === 'a') {
                takePhoto();
            }
            if (key === 'b') {
                stopPhotoBooth();
            }
            if (key === 'ArrowRight') updateFilter('next');
            if (key === 'ArrowLeft') updateFilter('prev');
            if (key === 'Enter') showGallery();
            break;
        case STATES.GALLERY:
        case STATES.MEMORIES_GALLERY:
        case STATES.SECRET_GALLERY:
            handleGalleryInput(key);
            break;
        case STATES.PHOTO_RESULT:
            if (key === 'a') {
                if(currentState.returnTo !== STATES.MEMORIES_GALLERY) {
                     downloadCurrentPhoto();
                }
            }
            if (key === 'b') {
                // Return to appropriate gallery
                if(currentState.returnTo) {
                    currentState = currentState.returnTo;
                    renderGalleryGrid();
                } else {
                    showMenu(); // Fallback
                }
            }
            break;
    }
}

async function playBootAnimation() {
    currentState = STATES.BOOT_SEQUENCE;
    playSound('startup');
    
    const lines = [
        "SYSTEM CHECK...",
        "RAM OK 64KB",
        "LOADING OS...",
        "INITIALIZING VIDEO...",
        "BOOTING..."
    ];
    
    contentDiv.innerHTML = '<div class="boot-console"></div>';
    const consoleDiv = contentDiv.querySelector('.boot-console');
    
    for (let line of lines) {
        const p = document.createElement('div');
        p.className = 'boot-line';
        p.innerText = '> ' + line;
        consoleDiv.appendChild(p);
        
        await new Promise(r => setTimeout(r, 1000)); // 1s per line = 5s total
    }
    
    await new Promise(r => setTimeout(r, 500));
    showTitleScreen();
}

function showTitleScreen() {
    currentState = STATES.TITLE;
    contentDiv.innerHTML = `
        <div class="menu-title" style="font-size: 16px; margin-bottom: 20px;">
            HAPPY<br>BIRTHDAY
        </div>
        <div class="blink">PRESS START</div>
        <div style="font-size: 8px; margin-top: 30px;">© 2025 YOU</div>
    `;
}

function showMenu() {
    currentState = STATES.MENU;
    stopMusic(); // Stop music if coming from message
    document.body.classList.remove('secret-mode'); // Ensure secret mode is off
    
    // Stop camera if running
    if(stream) {
        stream.getTracks().forEach(track => track.stop());
        stream = null;
    }

    contentDiv.innerHTML = `
        <div class="menu-title">SELECT MODE</div>
        <div class="menu-item ${menuIndex === 0 ? 'selected' : ''}" id="menu-game">
            ${menuIndex === 0 ? '>' : ''} PLAY GAME
        </div>
        <div class="menu-item ${menuIndex === 1 ? 'selected' : ''}" id="menu-msg">
            ${menuIndex === 1 ? '>' : ''} READ MESSAGE
        </div>
        <div class="menu-item ${menuIndex === 2 ? 'selected' : ''}" id="menu-photo">
            ${menuIndex === 2 ? '>' : ''} PHOTO BOOTH
        </div>
        <div class="menu-item ${menuIndex === 3 ? 'selected' : ''}" id="menu-memories">
            ${menuIndex === 3 ? '>' : ''} MEMORIES
        </div>
    `;
}

function updateMenuHighlight() {
    const items = document.querySelectorAll('.menu-item');
    items.forEach((item, index) => {
        if(index === menuIndex) {
            item.classList.add('selected');
            item.innerText = '> ' + item.innerText.replace('> ', '');
        } else {
            item.classList.remove('selected');
            item.innerText = item.innerText.replace('> ', '');
        }
    });
}

function showMessage() {
    currentState = STATES.MESSAGE;
    playBirddaySong(); // Start Music
    contentDiv.innerHTML = `
        <div style="padding: 10px; text-align: left;">
            <p>LEVEL UP!</p>
            <p>Another year wiser, stronger, and cooler.</p>
            <p>Have an epic birthday!</p>
            <br>
            <p style="text-align: right; font-size: 8px;">(Press B)</p>
        </div>
    `;
}

// Mini Game Logic
let playerX = 50;
let cakes = [];
let score = 0;
let gameInterval;
const PLAYER_SPEED = 5;

function startGame() {
    currentState = STATES.GAME;
    score = 0;
    cakes = [];
    playerX = 50;
    contentDiv.innerHTML = `
        <div style="position: absolute; top: 5px; right: 5px;">SCORE: <span id="score">0</span></div>
        <div id="player" style="position: absolute; bottom: 10px; left: 50%; width: 20px; height: 20px; background: #000; transform: translateX(-50%);">
            <div style="width: 100%; height: 50%; background: #000;"></div>
            <div style="width: 100%; height: 50%; background: #000; border-radius: 50% 50% 0 0;"></div>
        </div>
        <div id="game-area" style="width: 100%; height: 100%;"></div>
    `;
    
    gameInterval = setInterval(gameLoop, 50);
}

function gameLoop() {
    if(currentState !== STATES.GAME) {
        clearInterval(gameInterval);
        return;
    }

    if(Math.random() < 0.05) {
        const cake = document.createElement('div');
        cake.style.position = 'absolute';
        cake.style.top = '0px';
        cake.style.left = Math.random() * 80 + 10 + '%';
        cake.style.width = '10px';
        cake.style.height = '10px';
        cake.style.background = '#000';
        cake.innerHTML = '<div style="width:2px; height:4px; background:white; position:absolute; top:-4px; left:4px;"></div>'; 
        
        document.getElementById('game-area').appendChild(cake);
        cakes.push({ el: cake, y: 0, x: parseFloat(cake.style.left) });
    }

    const gameAreaHeight = contentDiv.clientHeight;
    
    for(let i = cakes.length - 1; i >= 0; i--) {
        let cake = cakes[i];
        cake.y += 2;
        cake.el.style.top = cake.y + 'px';

        const playerPx = (playerX / 100) * contentDiv.clientWidth;
        const cakePx = (cake.x / 100) * contentDiv.clientWidth;
        
        if(cake.y > gameAreaHeight - 20) {
            if(Math.abs(cakePx - playerPx) < 20 && cake.y < gameAreaHeight) {
                score += 10;
                document.getElementById('score').innerText = score;
                playSound('win');
                cake.el.remove();
                cakes.splice(i, 1);
            } else if (cake.y > gameAreaHeight) {
                cake.el.remove();
                cakes.splice(i, 1);
            }
        }
    }
}

function handleGameInput(key) {
    if(key === 'ArrowLeft') {
        playerX = Math.max(10, playerX - PLAYER_SPEED);
    }
    if(key === 'ArrowRight') {
        playerX = Math.min(90, playerX + PLAYER_SPEED);
    }
    if(key === 'b') {
        clearInterval(gameInterval);
        showMenu();
        return;
    }
    
    const player = document.getElementById('player');
    if(player) player.style.left = playerX + '%';
}

// Photo Booth Logic
let photos = [];
const filters = ['filter-normal', 'filter-gb', 'filter-bw', 'filter-sepia', 'filter-red'];
const filterNames = ['ORIGINAL', 'GAME BOY', 'B & W', 'SEPIA', 'VIRTUAL BOY'];
let currentFilterIndex = 0;
let galleryIndex = 0;

async function startPhotoBooth() {
    currentState = STATES.PHOTO;
    // Removed loadStaticPhotos() call here
    
    contentDiv.innerHTML = `
        <div class="photo-booth-container">
            <video id="camera-feed" autoplay playsinline class="${filters[currentFilterIndex]}"></video>
            <canvas id="photo-canvas"></canvas>
            
            <div style="position:absolute; top: 10px; width: 100%; text-align: center; color: white;">
                <span id="filter-name">< ${filterNames[currentFilterIndex]} ></span>
            </div>
            
            <div class="toast" id="toast">SAVED!</div>
            
            <div style="position:absolute; bottom: 5px; width: 100%; display: flex; justify-content: space-around; color: white; text-shadow: 1px 1px black; font-size: 8px;">
                <span>A: SNAP</span>
                <span>START: GALLERY (${photos.length})</span>
                <span>B: EXIT</span>
            </div>
        </div>
    `;

    try {
        if(!stream) {
            stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        }
        const video = document.getElementById('camera-feed');
        if(video) video.srcObject = stream;
    } catch (err) {
        console.error("Camera denied", err);
        contentDiv.innerHTML = `<p>CAMERA ERROR</p>`;
        setTimeout(showMenu, 2000);
    }
}

function stopPhotoBooth() {
    if(stream) {
        stream.getTracks().forEach(track => track.stop());
        stream = null;
    }
    showMenu();
}

function updateFilter(direction) {
    if(direction === 'next') {
        currentFilterIndex = (currentFilterIndex + 1) % filters.length;
    } else {
        currentFilterIndex = (currentFilterIndex - 1 + filters.length) % filters.length;
    }
    
    const video = document.getElementById('camera-feed');
    const label = document.getElementById('filter-name');
    
    if(video) {
        video.className = filters[currentFilterIndex];
    }
    if(label) {
        label.innerText = `< ${filterNames[currentFilterIndex]} >`;
    }
}

function takePhoto() {
    const video = document.getElementById('camera-feed');
    const canvas = document.getElementById('photo-canvas');
    if(!video || !canvas) return;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    
    // Draw video
    ctx.filter = getComputedStyle(video).filter;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    
    // Save
    const dataUrl = canvas.toDataURL('image/png');
    photos.push(dataUrl);
    
    playSound('select');
    showToast();
    
    // Update count in UI
    const countLabel = document.querySelector('span:nth-child(2)');
    if(countLabel) countLabel.innerText = `START: GALLERY (${photos.length})`;
}

function showToast() {
    const toast = document.getElementById('toast');
    if(toast) {
        toast.style.opacity = 1;
        setTimeout(() => toast.style.opacity = 0, 1000);
    }
}

function showGallery() {
    currentState = STATES.GALLERY; 
    
    if(photos.length === 0) {
        contentDiv.innerHTML = `<div style="text-align:center;">NO PHOTOS YET<br><br>PRESS B</div>`;
        return;
    }
    
    galleryIndex = photos.length - 1; // Start at most recent
    renderGalleryGrid();
}

function showMemories() {
    currentState = STATES.MEMORIES_GALLERY;
    
    // Ensure we attempt to load images (or they are preset logic)
    // For now we trust staticPhotos paths are valid
    
    if(staticPhotos.length === 0) {
        contentDiv.innerHTML = `<div style="text-align:center;">NO MEMORIES FOUND<br><br>PRESS B</div>`;
        return;
    }
    
    galleryIndex = 0;
    renderGalleryGrid();
}

// Helper to check if image exists (unused now as we trust staticPhotos)
/* function loadStaticPhotos() { ... } */

const staticPhotos = [
    { src: 'images/memory1.jpg', title: 'LEVEL UP', desc: 'Another year stronger!' },
    { src: 'images/memory2.jpg', title: 'PARTY TIME', desc: 'Let the celebrations begin.' },
    { src: 'images/memory3.jpg', title: 'SURPRISE', desc: 'What could it be?' }
];

function handleGalleryInput(key) {
    const isMemories = currentState === STATES.MEMORIES_GALLERY;
    const currentArray = isMemories ? staticPhotos : photos;
    
    if(key === 'ArrowRight') {
        galleryIndex = Math.min(currentArray.length - 1, galleryIndex + 1);
        renderGalleryGrid();
    }
    if(key === 'ArrowLeft') {
        galleryIndex = Math.max(0, galleryIndex - 1);
        renderGalleryGrid();
    }
    if(key === 'ArrowDown') {
        galleryIndex = Math.min(currentArray.length - 1, galleryIndex + 3);
        renderGalleryGrid();
    }
    if(key === 'ArrowUp') {
        galleryIndex = Math.max(0, galleryIndex - 3);
        renderGalleryGrid();
    }
    if(key === 'b') {
        showMenu(); // Always go back to Menu from Grid
    }
    if(key === 'a' || key === 'Enter') {
        viewSinglePhoto(galleryIndex);
    }
    if(key === 'Select' && !isMemories) { // Collage only for non-memories
        showCollageMenu();
    }
}

function showCollageMenu() {
    currentState = STATES.COLLAGE_MENU;
    collageMenuIndex = 0;
    
    contentDiv.innerHTML = `
        <div style="height: 100%; display: flex; flex-direction: column; justify-content: center; align-items: center;">
            <div style="margin-bottom: 20px;">CHOOSE LAYOUT</div>
            <div class="menu-item selected" id="c-0">GRID (4:3)</div>
            <div class="menu-item" id="c-1">PHOTO STRIP</div>
            <div style="margin-top: 20px; font-size: 8px;">A: SELECT | B: BACK</div>
        </div>
    `;
}

function updateCollageMenuHighlight() {
    const items = [document.getElementById('c-0'), document.getElementById('c-1')];
    items.forEach((item, i) => {
        if(i === collageMenuIndex) {
            item.classList.add('selected');
            item.innerText = '> ' + item.innerText.replace('> ', '');
        } else {
            item.classList.remove('selected');
            item.innerText = item.innerText.replace('> ', '');
        }
    });
}

const secretPhotos = [
    { src: 'secret_gallery/secret1.png', title: 'CLASSIFIED', desc: 'Eyes only.' },
    { src: 'secret_gallery/secret2.png', title: 'THE TRUTH', desc: 'We are not alone.' }
];

function showSecretMenu() {
    currentState = STATES.SECRET_GALLERY;
    galleryIndex = 0;
    
    // Apply Secret Style
    document.body.classList.add('secret-mode');
    
    if(secretPhotos.length === 0) {
        contentDiv.innerHTML = `<div style="text-align:center; color: red;">NO SECRETS FOUND</div>`;
        return;
    }
    renderGalleryGrid();
}

function handleGalleryInput(key) {
    const isMemories = currentState === STATES.MEMORIES_GALLERY;
    const isSecret = currentState === STATES.SECRET_GALLERY;
    
    let currentArray = photos;
    if(isMemories) currentArray = staticPhotos;
    if(isSecret) currentArray = secretPhotos;
    
    if(key === 'ArrowRight') {
        galleryIndex = Math.min(currentArray.length - 1, galleryIndex + 1);
        renderGalleryGrid();
    }
    if(key === 'ArrowLeft') {
        galleryIndex = Math.max(0, galleryIndex - 1);
        renderGalleryGrid();
    }
    if(key === 'ArrowDown') {
        galleryIndex = Math.min(currentArray.length - 1, galleryIndex + 3);
        renderGalleryGrid();
    }
    if(key === 'ArrowUp') {
        galleryIndex = Math.max(0, galleryIndex - 3);
        renderGalleryGrid();
    }
    if(key === 'b') {
        if(isSecret) {
            document.body.classList.remove('secret-mode'); // Exit secret mode
            showMenu();
        } else {
            showMenu(); 
        }
    }
    if(key === 'a' || key === 'Enter') {
        viewSinglePhoto(galleryIndex);
    }
    if(key === 'Select' && !isMemories && !isSecret) { // Collage only for photo booth
        showCollageMenu();
    }
}

function renderGalleryGrid() {
    const isMemories = currentState === STATES.MEMORIES_GALLERY;
    const isSecret = currentState === STATES.SECRET_GALLERY;
    
    let currentArray = photos;
    if(isMemories) currentArray = staticPhotos;
    if(isSecret) currentArray = secretPhotos;
    
    let gridHtml = currentArray.map((item, i) => {
        const src = (isMemories || isSecret) ? item.src : item;
        return `
            <div class="photo-card ${i === galleryIndex ? 'selected' : ''}" id="p-${i}">
                <img src="${src}">
            </div>
        `;
    }).join('');
    
    let footerText = "A: VIEW | SELECT: COLLAGE | B: BACK";
    if(isMemories) footerText = "A: VIEW | B: BACK";
    if(isSecret) footerText = "A: ACCESS | B: EXIT";

    contentDiv.innerHTML = `
        <div style="height: 100%; display: flex; flex-direction: column;">
            <div style="flex: 1; overflow: hidden;">
                <div class="gallery-grid" id="gallery-grid">
                    ${gridHtml}
                </div>
            </div>
            <div style="padding: 5px; font-size: 8px; text-align: center; border-top: 1px solid #555;">
                ${footerText}
            </div>
        </div>
    `;
    
    if(isSecret) {
        // Add Header
        contentDiv.insertAdjacentHTML('afterbegin', `<div style="text-align:center; color:red; margin-bottom:5px;">TOP SECRET</div>`);
    }
    
    const selected = document.getElementById(`p-${galleryIndex}`);
    if(selected) selected.scrollIntoView({ block: 'center', behavior: 'smooth' });
}

function viewSinglePhoto(index) {
    const isMemories = currentState === STATES.MEMORIES_GALLERY;
    const isSecret = currentState === STATES.SECRET_GALLERY;
    
    let currentArray = photos;
    if(isMemories) currentArray = staticPhotos;
    if(isSecret) currentArray = secretPhotos;
    
    const prevState = currentState;
    currentState = STATES.PHOTO_RESULT; 
    currentState.returnTo = prevState; 
    
    const item = currentArray[index];
    const src = (isMemories || isSecret) ? item.src : item;
    
    let metaHtml = '';
    if(isMemories || isSecret) {
        metaHtml = `
            <div style="margin-top: 5px; color: ${isSecret ? 'red' : '#ffeb3b'};">${item.title}</div>
            <div style="font-size: 6px; color: #ccc;">${item.desc}</div>
        `;
    }

    contentDiv.innerHTML = `
        <div class="full-photo-view">
            <img src="${src}" id="current-photo" style="${isSecret ? 'border-color:red;' : ''}">
            ${metaHtml}
            <div style="margin-top: 10px; font-size: 8px;">
                ${(isMemories || isSecret) ? 'B: BACK' : 'A: DOWNLOAD | B: BACK'}
            </div>
        </div>
    `;
}

function downloadCurrentPhoto() {
    const img = document.getElementById('current-photo');
    if(!img) return;
    
    const a = document.createElement('a');
    a.href = img.src;
    a.download = `retro-photo-${Date.now()}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    playSound('win');
}


// Music Logic
let musicInterval;
const NOTES = {
    'C4': 261.63, 'D4': 293.66, 'E4': 329.63, 'F4': 349.23,
    'G4': 392.00, 'A4': 440.00, 'B4': 493.88, 'C5': 523.25,
    'D5': 587.33, 'E5': 659.25, 'F5': 698.46, 'G5': 783.99
};

const birthdaySong = [
    { note: 'G4', dur: 0.3 }, { note: 'G4', dur: 0.1 }, { note: 'A4', dur: 0.4 }, { note: 'G4', dur: 0.4 }, { note: 'C5', dur: 0.4 }, { note: 'B4', dur: 0.8 },
    { note: 'G4', dur: 0.3 }, { note: 'G4', dur: 0.1 }, { note: 'A4', dur: 0.4 }, { note: 'G4', dur: 0.4 }, { note: 'D5', dur: 0.4 }, { note: 'C5', dur: 0.8 },
    { note: 'G4', dur: 0.3 }, { note: 'G4', dur: 0.1 }, { note: 'G5', dur: 0.4 }, { note: 'E5', dur: 0.4 }, { note: 'C5', dur: 0.4 }, { note: 'B4', dur: 0.4 }, { note: 'A4', dur: 0.4 }, // Fixed G5/E5
    { note: 'F5', dur: 0.3 }, { note: 'F5', dur: 0.1 }, { note: 'E5', dur: 0.4 }, { note: 'C5', dur: 0.4 }, { note: 'D5', dur: 0.4 }, { note: 'C5', dur: 0.8 }
];

function playBirddaySong() {
    let noteIndex = 0;
    
    // Stop any existing Loop
    stopMusic();

    function playNextNote() {
        if(currentState !== STATES.MESSAGE) {
             stopMusic(); // Ensure it stops if we left the state
             return;
        }
        
        const { note, dur } = birthdaySong[noteIndex];
        // Check if note exists
        if(NOTES[note]) {
            playTone(NOTES[note], dur);
        }
        
        const isLastNote = noteIndex === birthdaySong.length - 1;
        noteIndex = (noteIndex + 1) % birthdaySong.length;
        
        // Pause between notes, extra delay if looping
        const gap = isLastNote ? 2000 : 100; // Longer pause at end
        musicInterval = setTimeout(playNextNote, dur * 1000 + gap); 
    }
    
    playNextNote();
}

function playTone(freq, duration) {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    
    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    
    gain.gain.setValueAtTime(0.05, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
}

function stopMusic() {
    clearTimeout(musicInterval);
}

// Collage Logic
function downloadCollage(type = 'GRID') {
    if(photos.length === 0) return;
    
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const count = photos.length;
    
    // We need to load first image to get dimensions (assuming all are same form camera)
    const tempImg = new Image();
    tempImg.src = photos[0];
    
    tempImg.onload = () => {
        const imgW = tempImg.naturalWidth;
        const imgH = tempImg.naturalHeight;
        // Keep 4:3 ratio logic but use real dimensions
        // Actually, if we use natural dimensions, it will be correct.
        
        let cols, rows, cellW, cellH;
        
        if (type === 'GRID') {
            cols = Math.ceil(Math.sqrt(count));
            rows = Math.ceil(count / cols);
            cellW = 400; // Base width
            cellH = cellW * (imgH / imgW); // Keep aspect ratio
            
            canvas.width = cols * cellW;
            canvas.height = rows * cellH + 80; // +80 for footer
        } else {
            // STRIP
            cols = 1;
            rows = count;
            cellW = 400;
            cellH = cellW * (imgH / imgW);
            
            canvas.width = cellW + 40; // Padding
            canvas.height = (rows * cellH) + (rows * 20) + 100; // Spacing + Footer
        }
        
        // Fill background
        ctx.fillStyle = '#111';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        let loaded = 0;
        photos.forEach((src, i) => {
            const img = new Image();
            img.onload = () => {
                let x, y;
                
                if (type === 'GRID') {
                    const c = i % cols;
                    const r = Math.floor(i / cols);
                    x = c * cellW;
                    y = r * cellH;
                    ctx.drawImage(img, x, y, cellW, cellH);
                    ctx.strokeStyle = '#fff';
                    ctx.lineWidth = 5;
                    ctx.strokeRect(x, y, cellW, cellH);
                } else {
                    // STRIP
                    x = 20; // Padding
                    y = 20 + (i * (cellH + 20)); // Vertical Stack with spacing
                    ctx.drawImage(img, x, y, cellW, cellH);
                    ctx.strokeStyle = '#fff';
                    ctx.lineWidth = 5;
                    ctx.strokeRect(x, y, cellW, cellH);
                }
                
                loaded++;
                if(loaded === count) {
                    // Footer
                    ctx.fillStyle = '#fff';
                    ctx.font = '30px "Press Start 2P", monospace';
                    ctx.textAlign = 'center';
                    
                    const date = new Date().toLocaleDateString();
                    const text = type === 'GRID' ? 'HAPPY BIRTHDAY!' : `BDAY ${date}`;
                    
                    ctx.fillText(text, canvas.width / 2, canvas.height - 30);
                    
                    // Download
                    const a = document.createElement('a');
                    a.href = canvas.toDataURL('image/png');
                    a.download = `collage-${type}-${Date.now()}.png`;
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    playSound('win');
                }
            };
            img.src = src;
        });
    };
}

