/**
 * ZenCanvas Ultimate Engine
 * Features: Specular Lighting, Particle Systems, Procedural Textures
 */

const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d', { alpha: false, desynchronized: true });
let width, height, pWidth, pHeight;
let activeEngine = null;
let particles = null;
let pixelRatio = Math.min(window.devicePixelRatio || 1, 2.5);
let isInteracting = false;
let pointer = { x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0 };

const vibrate = (pattern) => { 
    if(navigator.vibrate) navigator.vibrate(pattern); 
};

// --- Particle System ---
class ParticleSystem {
    constructor() { this.pool = []; }
    
    spawn(x, y, type, color, count=1) {
        for(let i=0; i<count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * 3 + 1;
            this.pool.push({
                x, y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - 2,
                life: 1,
                decay: Math.random() * 0.02 + 0.01,
                size: Math.random() * 3 + 2,
                color,
                type
            });
        }
    }
    
    update() {
        for(let i = this.pool.length - 1; i >= 0; i--) {
            const p = this.pool[i];
            p.vy += 0.2;
            p.x += p.vx;
            p.y += p.vy;
            p.life -= p.decay;
            
            if(p.life <= 0) {
                this.pool.splice(i, 1);
            }
        }
    }
    
    draw(ctx) {
        this.pool.forEach(p => {
            ctx.globalAlpha = p.life;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
        });
        ctx.globalAlpha = 1;
    }
    
    reset() { this.pool = []; }
}

// --- Base Engine ---
class Engine {
    init() {}
    reset() { this.init(); }
    resize() { this.init(); }
    interact(x, y, dx, dy, vel) {}
    update() {}
    draw() {}
}

// 1. SAND SIMULATION
class SandEngine extends Engine {
    constructor() {
        super();
        this.grid = null;
        this.temp = null;
        this.palette = [];
    }
    
    init() {
        this.cols = Math.floor(pWidth / 4);
        this.rows = Math.floor(pHeight / 4);
        this.cellSize = 4;
        
        this.grid = new Uint8Array(this.cols * this.rows);
        this.temp = new Uint8Array(this.cols * this.rows);
        
        const beige = [220, 200, 170];
        const brown = [160, 130, 100];
        this.palette = [];
        for(let i = 0; i < 256; i++) {
            const t = i / 255;
            const r = Math.floor(beige[0] * (1-t) + brown[0] * t);
            const g = Math.floor(beige[1] * (1-t) + brown[1] * t);
            const b = Math.floor(beige[2] * (1-t) + brown[2] * t);
            this.palette.push(`rgb(${r},${g},${b})`);
        }
    }
    
    interact(x, y, dx, dy, vel) {
        const px = Math.floor((x * pixelRatio) / this.cellSize);
        const py = Math.floor((y * pixelRatio) / this.cellSize);
        const radius = Math.floor(15 + vel * 0.5);
        
        for(let dy = -radius; dy <= radius; dy++) {
            for(let dx = -radius; dx <= radius; dx++) {
                if(dx*dx + dy*dy > radius*radius) continue;
                const nx = px + dx;
                const ny = py + dy;
                if(nx >= 0 && nx < this.cols && ny >= 0 && ny < this.rows) {
                    const idx = ny * this.cols + nx;
                    this.grid[idx] = Math.floor(Math.random() * 100 + 155);
                }
            }
        }
        
        if(vel > 2) particles.spawn(x, y, 'sand', this.palette[200], 3);
    }
    
    update() {
        this.temp.fill(0);
        
        for(let y = this.rows - 2; y >= 0; y--) {
            for(let x = 0; x < this.cols; x++) {
                const idx = y * this.cols + x;
                if(this.grid[idx] === 0) continue;
                
                const below = (y+1) * this.cols + x;
                const left = (y+1) * this.cols + (x-1);
                const right = (y+1) * this.cols + (x+1);
                
                if(this.temp[below] === 0) {
                    this.temp[below] = this.grid[idx];
                } else if(x > 0 && this.temp[left] === 0 && Math.random() > 0.5) {
                    this.temp[left] = this.grid[idx];
                } else if(x < this.cols - 1 && this.temp[right] === 0 && Math.random() > 0.5) {
                    this.temp[right] = this.grid[idx];
                } else {
                    this.temp[idx] = this.grid[idx];
                }
            }
        }
        
        [this.grid, this.temp] = [this.temp, this.grid];
    }
    
    draw() {
        const imageData = ctx.createImageData(this.cols, this.rows);
        const data = imageData.data;
        
        for(let i = 0; i < this.grid.length; i++) {
            const val = this.grid[i];
            const idx = i * 4;
            if(val > 0) {
                const beige = [220, 200, 170];
                const brown = [160, 130, 100];
                const t = val / 255;
                data[idx] = Math.floor(beige[0] * (1-t) + brown[0] * t);
                data[idx+1] = Math.floor(beige[1] * (1-t) + brown[1] * t);
                data[idx+2] = Math.floor(beige[2] * (1-t) + brown[2] * t);
                data[idx+3] = 255;
            } else {
                data[idx] = 30;
                data[idx+1] = 25;
                data[idx+2] = 20;
                data[idx+3] = 255;
            }
        }
        
        ctx.putImageData(imageData, 0, 0);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(ctx.canvas, 0, 0, this.cols, this.rows, 0, 0, pWidth, pHeight);
    }
}

// 2. WATER SIMULATION
class WaterEngine extends Engine {
    constructor() {
        super();
        this.current = null;
        this.previous = null;
    }
    
    init() {
        this.cols = Math.floor(pWidth / 3);
        this.rows = Math.floor(pHeight / 3);
        this.size = this.cols * this.rows;
        
        this.current = new Float32Array(this.size);
        this.previous = new Float32Array(this.size);
        this.damping = 0.99;
    }
    
    interact(x, y, dx, dy, vel) {
        const px = Math.floor((x * pixelRatio) / 3);
        const py = Math.floor((y * pixelRatio) / 3);
        const radius = Math.floor(8 + vel * 0.3);
        
        for(let dy = -radius; dy <= radius; dy++) {
            for(let dx = -radius; dx <= radius; dx++) {
                if(dx*dx + dy*dy > radius*radius) continue;
                const nx = px + dx;
                const ny = py + dy;
                if(nx > 0 && nx < this.cols-1 && ny > 0 && ny < this.rows-1) {
                    const idx = ny * this.cols + nx;
                    this.current[idx] = Math.min(255, vel * 30);
                }
            }
        }
        
        if(vel > 3) particles.spawn(x, y, 'water', '#4db8ff', 4);
    }
    
    update() {
        for(let y = 1; y < this.rows - 1; y++) {
            for(let x = 1; x < this.cols - 1; x++) {
                const idx = y * this.cols + x;
                this.current[idx] = (
                    this.previous[idx - 1] +
                    this.previous[idx + 1] +
                    this.previous[idx - this.cols] +
                    this.previous[idx + this.cols]
                ) / 2 - this.current[idx];
                
                this.current[idx] *= this.damping;
            }
        }
        
        [this.current, this.previous] = [this.previous, this.current];
    }
    
    draw() {
        const imageData = ctx.createImageData(this.cols, this.rows);
        const data = imageData.data;
        
        for(let i = 0; i < this.size; i++) {
            const val = Math.abs(this.current[i]);
            const idx = i * 4;
            const blue = Math.min(255, 100 + val * 2);
            
            data[idx] = 10;
            data[idx+1] = 30 + val * 0.5;
            data[idx+2] = blue;
            data[idx+3] = 255;
        }
        
        ctx.putImageData(imageData, 0, 0);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(ctx.canvas, 0, 0, this.cols, this.rows, 0, 0, pWidth, pHeight);
    }
}

// 3. GRASS FIELD
class GrassEngine extends Engine {
    constructor() { 
        super(); 
        this.blades = []; 
    }
    
    init() {
        this.blades = [];
        const count = Math.floor((width * height) / 3000);
        
        for(let i = 0; i < count; i++) {
            this.blades.push({
                x: Math.random() * width,
                y: Math.random() * height,
                height: Math.random() * 40 + 30,
                angle: 0,
                vel: 0,
                stiffness: Math.random() * 0.05 + 0.08
            });
        }
    }
    
    interact(x, y, dx, dy, vel) {
        this.blades.forEach(b => {
            const dist = Math.hypot(b.x - x, b.y - y);
            if(dist < 100) {
                const force = (1 - dist/100) * vel * 0.3;
                const angle = Math.atan2(b.y - y, b.x - x);
                b.vel = force * Math.cos(angle);
            }
        });
        
        if(vel > 2) particles.spawn(x, y, 'leaf', '#90EE90', 2);
    }
    
    update() {
        this.blades.forEach(b => {
            b.vel += -b.angle * b.stiffness;
            b.vel *= 0.9;
            b.angle += b.vel;
        });
    }
    
    draw() {
        ctx.fillStyle = '#1a3a1a';
        ctx.fillRect(0, 0, pWidth, pHeight);
        
        ctx.save();
        ctx.scale(pixelRatio, pixelRatio);
        
        this.blades.forEach(b => {
            ctx.save();
            ctx.translate(b.x, b.y);
            ctx.rotate(b.angle);
            
            const grad = ctx.createLinearGradient(0, 0, 0, -b.height);
            grad.addColorStop(0, '#4a7c4a');
            grad.addColorStop(1, '#90EE90');
            
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.moveTo(-2, 0);
            ctx.quadraticCurveTo(-1, -b.height/2, 0, -b.height);
            ctx.quadraticCurveTo(1, -b.height/2, 2, 0);
            ctx.closePath();
            ctx.fill();
            
            ctx.restore();
        });
        
        ctx.restore();
    }
}

// 4. PEBBLE PHYSICS
class PebbleEngine extends Engine {
    constructor() { 
        super(); 
        this.stones = []; 
        this.stoneImages = [];
    }
    
    createStoneTexture(size) {
        const temp = document.createElement('canvas');
        temp.width = temp.height = size * 2;
        const tCtx = temp.getContext('2d');
        
        const grad = tCtx.createRadialGradient(size, size, 0, size, size, size);
        const gray = Math.floor(Math.random() * 60 + 80);
        grad.addColorStop(0, `rgb(${gray+30},${gray+30},${gray+30})`);
        grad.addColorStop(1, `rgb(${gray},${gray},${gray})`);
        
        tCtx.fillStyle = grad;
        tCtx.beginPath();
        tCtx.arc(size, size, size, 0, Math.PI * 2);
        tCtx.fill();
        
        for(let i = 0; i < 20; i++) {
            const x = Math.random() * size * 2;
            const y = Math.random() * size * 2;
            const r = Math.random() * 2 + 1;
            tCtx.fillStyle = `rgba(0,0,0,${Math.random() * 0.1})`;
            tCtx.beginPath();
            tCtx.arc(x, y, r, 0, Math.PI * 2);
            tCtx.fill();
        }
        
        return temp;
    }
    
    init() {
        this.stones = [];
        this.stoneImages = [];
        
        for(let i = 0; i < 4; i++) {
            const size = Math.random() * 20 + 30;
            this.stoneImages.push(this.createStoneTexture(size));
        }
    }
    
    interact(x, y, dx, dy, vel) {
        if(vel < 2) return;
        
        const r = Math.random() * 20 + 25;
        const px = x * pixelRatio;
        const py = y * pixelRatio;
        
        this.stones.push({
            x: px, y: py,
            vx: dx * pixelRatio * 2,
            vy: dy * pixelRatio * 2,
            r: r * pixelRatio,
            img: this.stoneImages[Math.floor(Math.random() * this.stoneImages.length)]
        });
        
        if(this.stones.length > 50) this.stones.shift();
        
        particles.spawn(x, y, 'dust', '#999', 3);
    }
    
    update() {
        this.stones.forEach(s => {
            s.vy += 0.5 * pixelRatio;
            s.x += s.vx;
            s.y += s.vy;
            s.vx *= 0.99;
            s.vy *= 0.99;
            
            if(s.y + s.r > pHeight) {
                s.y = pHeight - s.r;
                s.vy *= -0.6;
                s.vx *= 0.8;
            }
            if(s.x - s.r < 0) { s.x = s.r; s.vx *= -0.8; }
            if(s.x + s.r > pWidth) { s.x = pWidth - s.r; s.vx *= -0.8; }
        });
        
        for(let i = 0; i < this.stones.length; i++) {
            for(let j = i + 1; j < this.stones.length; j++) {
                const a = this.stones[i];
                const b = this.stones[j];
                const dx = b.x - a.x;
                const dy = b.y - a.y;
                const d = Math.sqrt(dx * dx + dy * dy);
                const min = a.r + b.r;
                
                if(d < min && d > 0) {
                    const pen = (min - d) / 2;
                    const nx = dx / d;
                    const ny = dy / d;
                    
                    a.x -= nx * pen;
                    a.y -= ny * pen;
                    b.x += nx * pen;
                    b.y += ny * pen;
                    
                    const vRel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
                    if(vRel > 0) continue;
                    
                    const imp = vRel * 1.5;
                    a.vx -= imp * nx;
                    a.vy -= imp * ny;
                    b.vx += imp * nx;
                    b.vy += imp * ny;
                }
            }
        }
    }
    
    draw() {
        ctx.fillStyle = '#222';
        ctx.fillRect(0, 0, pWidth, pHeight);
        
        this.stones.forEach(s => {
            ctx.fillStyle = 'rgba(0,0,0,0.5)';
            ctx.beginPath();
            ctx.arc(s.x + 5, s.y + 5, s.r, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.drawImage(s.img, s.x - s.r, s.y - s.r);
            
            ctx.fillStyle = 'rgba(255,255,255,0.05)';
            ctx.beginPath();
            ctx.arc(s.x - s.r * 0.3, s.y - s.r * 0.3, s.r * 0.4, 0, Math.PI * 2);
            ctx.fill();
        });
    }
}

// 5. SLIME MESH
class SlimeEngine extends Engine {
    constructor() { 
        super(); 
        this.nodes = []; 
    }
    
    init() {
        this.resize();
    }
    
    resize() {
        this.nodes = [];
        const cols = 15;
        const rows = 25;
        const sx = pWidth / cols;
        const sy = pHeight / rows;
        
        for(let y = 0; y <= rows; y++) {
            for(let x = 0; x <= cols; x++) {
                this.nodes.push({
                    x: x * sx,
                    y: y * sy,
                    ox: x * sx,
                    oy: y * sy,
                    vx: 0,
                    vy: 0,
                    locked: (x === 0 || x === cols || y === 0 || y === rows)
                });
            }
        }
    }
    
    interact(x, y, dx, dy, vel) {
        const px = x * pixelRatio;
        const py = y * pixelRatio;
        
        this.nodes.forEach(n => {
            if(n.locked) return;
            const d = Math.hypot(n.x - px, n.y - py);
            if(d < 200 * pixelRatio) {
                const f = (1 - d / (200 * pixelRatio)) * 0.8;
                n.vx += dx * pixelRatio * f;
                n.vy += dy * pixelRatio * f;
            }
        });
    }
    
    update() {
        this.nodes.forEach(n => {
            if(n.locked) return;
            n.vx += (n.ox - n.x) * 0.05;
            n.vy += (n.oy - n.y) * 0.05;
            n.vx *= 0.9;
            n.vy *= 0.9;
            n.x += n.vx;
            n.y += n.vy;
        });
    }
    
    draw() {
        ctx.fillStyle = '#050a05';
        ctx.fillRect(0, 0, pWidth, pHeight);
        ctx.strokeStyle = '#0f0';
        ctx.lineWidth = 2 * pixelRatio;
        ctx.lineJoin = 'round';
        
        ctx.shadowBlur = 15;
        ctx.shadowColor = '#0f0';
        
        const cols = 15;
        for(let i = 0; i < this.nodes.length; i++) {
            const n = this.nodes[i];
            
            if((i + 1) % (cols + 1) !== 0) {
                const r = this.nodes[i + 1];
                ctx.beginPath();
                ctx.moveTo(n.x, n.y);
                ctx.lineTo(r.x, r.y);
                ctx.stroke();
            }
            
            if(i + (cols + 1) < this.nodes.length) {
                const b = this.nodes[i + cols + 1];
                ctx.beginPath();
                ctx.moveTo(n.x, n.y);
                ctx.lineTo(b.x, b.y);
                ctx.stroke();
            }
        }
        
        ctx.shadowBlur = 0;
    }
}

// --- Main Logic ---
const engines = {
    sand: new SandEngine(),
    water: new WaterEngine(),
    grass: new GrassEngine(),
    pebbles: new PebbleEngine(),
    slime: new SlimeEngine()
};

particles = new ParticleSystem();

function setEngine(name) {
    if(activeEngine) activeEngine.reset();
    activeEngine = engines[name];
    activeEngine.init();
    particles.reset();
    
    document.querySelectorAll('.icon-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.engine === name);
    });
    
    vibrate(10);
}

function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    pWidth = Math.floor(width * pixelRatio);
    pHeight = Math.floor(height * pixelRatio);
    
    if(canvas.width !== pWidth || canvas.height !== pHeight) {
        canvas.width = pWidth;
        canvas.height = pHeight;
    }
    
    Object.values(engines).forEach(e => e.resize());
}

function loop() {
    if(activeEngine) {
        if(activeEngine instanceof GrassEngine) {
            ctx.clearRect(0, 0, pWidth, pHeight);
        }

        if(isInteracting) {
            const dx = pointer.x - pointer.px;
            const dy = pointer.y - pointer.py;
            const vel = Math.hypot(dx, dy);
            activeEngine.interact(pointer.x, pointer.y, dx, dy, vel);
        }
        
        activeEngine.update();
        activeEngine.draw();
        
        if(particles.pool.length > 0) {
            ctx.save();
            ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
            particles.update();
            particles.draw(ctx);
            ctx.restore();
        }

        pointer.px = pointer.x;
        pointer.py = pointer.y;
    }
    
    requestAnimationFrame(loop);
}

// --- Event Handlers ---
let resizeTimeout;
window.addEventListener('resize', () => {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(resize, 100);
});

const updatePointer = (e) => {
    const t = e.touches ? e.touches[0] : e;
    pointer.x = t.clientX;
    pointer.y = t.clientY;
};

// Mouse Events
canvas.addEventListener('mousedown', e => {
    isInteracting = true;
    updatePointer(e);
    pointer.px = pointer.x;
    pointer.py = pointer.y;
});

window.addEventListener('mousemove', e => {
    if(isInteracting) updatePointer(e);
});

window.addEventListener('mouseup', () => {
    isInteracting = false;
});

// Touch Events
canvas.addEventListener('touchstart', e => {
    isInteracting = true;
    updatePointer(e);
    pointer.px = pointer.x;
    pointer.py = pointer.y;
    e.preventDefault();
}, { passive: false });

canvas.addEventListener('touchmove', e => {
    if(isInteracting) updatePointer(e);
    e.preventDefault();
}, { passive: false });

canvas.addEventListener('touchend', () => {
    isInteracting = false;
});

// UI Controls
document.querySelectorAll('.icon-btn[data-engine]').forEach(b => {
    b.addEventListener('click', () => setEngine(b.dataset.engine));
});

document.getElementById('reset-btn').addEventListener('click', () => {
    if(activeEngine) {
        activeEngine.reset();
        vibrate(20);
    }
});

document.getElementById('toggle-btn').addEventListener('click', () => {
    document.getElementById('ui-layer').classList.toggle('hidden');
});

// Boot Sequence
window.addEventListener('load', () => {
    resize();
    setEngine('sand');
    
    setTimeout(() => {
        const loader = document.getElementById('loader');
        loader.style.opacity = 0;
        setTimeout(() => loader.remove(), 800);
        loop();
    }, 1000);
});
