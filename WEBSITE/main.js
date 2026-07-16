// --- Constants and Setup ---
const TOTAL_FRAMES = 210;
const images = [];
let loadedImagesCount = 0;

// Canvas DOM and Context
const canvas = document.getElementById('animation-canvas');
const ctx = canvas.getContext('2d');

// Element Selectors
const progressBar = document.getElementById('progress-bar');
const progressText = document.getElementById('progress-text');
const preloader = document.getElementById('preloader');

// Frame path formatting
const getFramePath = (index) => {
    // Map index 1..210 to '/assets/frames/ezgif-frame-001.jpg' .. '/assets/frames/ezgif-frame-210.jpg'
    const paddedIndex = index.toString().padStart(3, '0');
    return `/assets/frames/ezgif-frame-${paddedIndex}.jpg`;
};

// --- Image Preloading Core ---
function preloadFrames() {
    for (let i = 1; i <= TOTAL_FRAMES; i++) {
        const img = new Image();
        img.src = getFramePath(i);
        img.onload = () => handleImageLoad();
        img.onerror = () => handleImageLoad(); // progress anyway to avoid freezing
        images.push(img);
    }
}

function handleImageLoad() {
    loadedImagesCount++;
    updateProgress(loadedImagesCount);

    if (loadedImagesCount === TOTAL_FRAMES) {
        // Small delay to let final transitions feel smooth
        setTimeout(() => {
            startExperience();
        }, 600);
    }
}

function updateProgress(count) {
    const percent = Math.floor((count / TOTAL_FRAMES) * 100);
    if (progressBar) progressBar.style.width = `${percent}%`;
    if (progressText) progressText.innerText = `${percent}%`;
}

// --- Initialize and Run ---
function startExperience() {
    // Fade out loader
    if (preloader) {
        preloader.classList.add('fade-out');
    }

    // Adjust canvas bounds for DPR
    resizeCanvas();

    // Start the autoplay loop
    requestAnimationFrame(playAutoplayLoop);

    // Setup Event Listeners
    window.addEventListener('resize', resizeCanvas);
    window.addEventListener('scroll', handleScroll);

    // Setup Entrance Reveal Observer
    setupRevealObserver();

    // Setup Smooth Anchor Scrolling
    setupAnchorScrolling();
}

// --- Responsive Sizing & Canvas Painting ---
function resizeCanvas() {
    const dpr = window.devicePixelRatio || 1;

    // Fit to screen width/height
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;

    // Scale the drawings to account for high-DPI displays
    ctx.scale(dpr, dpr);

    // Redraw the current active frame on resize
    renderFrame(currentFrameIndex);
}

function renderFrame(index) {
    const img = images[index];
    if (!img || !img.complete) return;

    const canvasWidth = window.innerWidth;
    const canvasHeight = window.innerHeight;
    const imgWidth = img.naturalWidth;
    const imgHeight = img.naturalHeight;

    // Calculate background-cover aspect ratios
    const imgRatio = imgWidth / imgHeight;
    const canvasRatio = canvasWidth / canvasHeight;

    let drawWidth, drawHeight, drawX, drawY;

    if (canvasRatio > imgRatio) {
        // Canvas is wider than image aspect ratio -> crop vertically
        drawWidth = canvasWidth;
        drawHeight = canvasWidth / imgRatio;
        drawX = 0;
        drawY = (canvasHeight - drawHeight) / 2;
    } else {
        // Canvas is taller than image aspect ratio -> crop horizontally
        drawHeight = canvasHeight;
        drawWidth = canvasHeight * imgRatio;
        drawX = (canvasWidth - drawWidth) / 2;
        drawY = 0;
    }

    // Draw scaled image to fill viewport
    ctx.clearRect(0, 0, canvasWidth, canvasHeight);
    ctx.drawImage(img, drawX, drawY, drawWidth, drawHeight);
}

// --- Animation Loop ---
let currentFrameIndex = 0;
const FPS = 30; // Playback speed (30 frames per second)
let lastTimestamp = 0;

function playAutoplayLoop(timestamp) {
    if (!lastTimestamp) lastTimestamp = timestamp;
    const elapsed = timestamp - lastTimestamp;

    // Calculate frame index based on duration elapsed
    currentFrameIndex = Math.floor(elapsed / (1000 / FPS)) % TOTAL_FRAMES;

    renderFrame(currentFrameIndex);

    requestAnimationFrame(playAutoplayLoop);
}

let ticking = false;
function handleScroll() {
    if (!ticking) {
        requestAnimationFrame(() => {
            // 1. Experience Hero Parallax
            const experienceImg = document.getElementById('experience-hero');
            if (experienceImg) {
                const rect = experienceImg.parentElement.getBoundingClientRect();
                const visible = rect.top < window.innerHeight && rect.bottom > 0;
                if (visible) {
                    const speed = 0.2;
                    const yPos = (rect.top * speed);
                    experienceImg.style.transform = `translateY(${yPos}px)`;
                }
            }

            // 2. Hero Overlay Fade Out (Fades to 0 opacity by 30% of viewport scroll)
            const heroOverlay = document.getElementById('hero-overlay');
            if (heroOverlay) {
                const scrollY = window.scrollY;
                const viewportHeight = window.innerHeight;

                // Progress of scroll in the 100vh section (0 to 1)
                const progress = Math.min(1, Math.max(0, scrollY / viewportHeight));

                // Linear fade out up to 30% progress (0.3)
                const opacity = Math.max(0, 1 - (progress / 0.3));
                heroOverlay.style.opacity = opacity;

                // Hide overlay completely once faded out to prevent render overhead
                if (opacity === 0) {
                    heroOverlay.style.visibility = 'hidden';
                } else {
                    heroOverlay.style.visibility = 'visible';
                }
            }

            // 3. Navigation Bar Scrolled Styling Toggle
            const nav = document.getElementById('main-nav');
            if (nav) {
                if (window.scrollY > 40) {
                    nav.classList.add('scrolled', 'py-4');
                    nav.classList.remove('py-6');
                } else {
                    nav.classList.remove('scrolled', 'py-4');
                    nav.classList.add('py-6');
                }
            }

            ticking = false;
        });
        ticking = true;
    }
}

// --- Reveal Observer for Entrance Animations ---
function setupRevealObserver() {
    const revealOptions = {
        threshold: 0.15,
        rootMargin: '0px 0px -50px 0px'
    };

    const revealObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('active');
                revealObserver.unobserve(entry.target);
            }
        });
    }, revealOptions);

    document.querySelectorAll('.reveal').forEach(el => {
        revealObserver.observe(el);
    });
}

// --- Smooth Scroll Anchor Bindings ---
function setupAnchorScrolling() {
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            const targetId = this.getAttribute('href');
            if (targetId === '#') return;

            e.preventDefault();
            const target = document.querySelector(targetId);
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
}

// --- Run Preloader ---
preloadFrames();
