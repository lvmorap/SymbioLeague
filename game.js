/**
 * SymbioLeague: Reinventing Competition
 * =====================================
 * 
 * A futuristic abstract sport where competitors must cooperate to keep the sport alive,
 * while still competing for personal glory.
 * 
 * RULES:
 * - All players share a global "Spectacle Meter" - if it drops below threshold, the sport dies and nobody wins
 * - Each player has a personal "Spotlight Score" - the player with highest score wins (if sport survives)
 * - Spectacle Meter rises with: fast passes, wall bounces, close calls, stylish plays
 * - Spectacle Meter falls with: idle orb, hoarding, dropped passes
 * - Spotlight Score rises when you're part of stylish sequences or risky plays
 * 
 * THEME FIT ("Reinventing Competition"):
 * - Competition is redefined: the sport itself is the primary "team" that all players must protect
 * - The scoring system creates a tension between selfish and collaborative play
 * - Rule Pulses temporarily change what "good play" means, forcing adaptation
 * 
 * CONTROLS:
 * - WASD or Arrow Keys: Move
 * - Space: Dash
 * - J: Pass/Throw orb
 */

// =============================================================================
// CONSTANTS & CONFIGURATION
// =============================================================================

const CONFIG = {
    // Arena
    ARENA_WIDTH: 1200,
    ARENA_HEIGHT: 700,
    ARENA_PADDING: 60,
    WALL_THICKNESS: 8,
    
    // Player
    PLAYER_RADIUS: 22,
    PLAYER_SPEED: 280,
    PLAYER_ACCELERATION: 1200,
    PLAYER_FRICTION: 6,
    DASH_SPEED: 600,
    DASH_DURATION: 0.15,
    DASH_COOLDOWN: 0.8,
    
    // Orb
    ORB_RADIUS: 14,
    ORB_MAX_SPEED: 700,
    ORB_FRICTION: 0.5,
    PASS_SPEED: 550,
    CATCH_RADIUS: 45,
    WALL_BOUNCE_DAMPING: 0.85,
    
    // Scoring
    MATCH_DURATION: 75,
    SPECTACLE_MAX: 100,
    SPECTACLE_START: 60,
    SPECTACLE_THRESHOLD: 25,
    SPECTACLE_DECAY_RATE: 2,
    SPECTACLE_IDLE_PENALTY: 5,
    IDLE_TIME_THRESHOLD: 3,
    HOARD_TIME_THRESHOLD: 2.5,
    
    // Rule Pulses
    PULSE_INTERVAL: 18,
    PULSE_DURATION: 10,
    
    // Visual
    TRAIL_LENGTH: 12,
    SHAKE_DECAY: 8,
    
    // Colors
    COLORS: {
        BACKGROUND: '#0a0a12',
        ARENA_FLOOR: '#12121f',
        ARENA_BORDER: '#2a2a4a',
        WALL_GLOW: '#4a4a8a',
        ORB: '#ffffff',
        ORB_GLOW: '#88ccff',
        SPECTACLE_HIGH: '#00ff88',
        SPECTACLE_MID: '#ffcc00',
        SPECTACLE_LOW: '#ff4444',
        PLAYER_COLORS: ['#00ffff', '#ff00ff', '#ffff00', '#ff8800'],
        TEXT: '#ffffff',
        TEXT_DIM: '#888899',
        PULSE_BANNER: '#6644ff'
    }
};

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

const Utils = {
    lerp: (a, b, t) => a + (b - a) * t,
    
    clamp: (val, min, max) => Math.max(min, Math.min(max, val)),
    
    distance: (x1, y1, x2, y2) => Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2),
    
    normalize: (x, y) => {
        const len = Math.sqrt(x * x + y * y);
        if (len === 0) return { x: 0, y: 0 };
        return { x: x / len, y: y / len };
    },
    
    randomRange: (min, max) => Math.random() * (max - min) + min,
    
    easeOutQuad: (t) => t * (2 - t),
    
    easeOutElastic: (t) => {
        const p = 0.3;
        return Math.pow(2, -10 * t) * Math.sin((t - p / 4) * (2 * Math.PI) / p) + 1;
    },
    
    easeOutBack: (t) => {
        const c1 = 1.70158;
        const c3 = c1 + 1;
        return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
    },
    
    hexToRgb: (hex) => {
        const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        return result ? {
            r: parseInt(result[1], 16),
            g: parseInt(result[2], 16),
            b: parseInt(result[3], 16)
        } : null;
    },
    
    rgbToHex: (r, g, b) => {
        return '#' + [r, g, b].map(x => {
            const hex = Math.round(Utils.clamp(x, 0, 255)).toString(16);
            return hex.length === 1 ? '0' + hex : hex;
        }).join('');
    }
};

// =============================================================================
// TWEEN SYSTEM
// =============================================================================

class TweenManager {
    constructor() {
        this.tweens = [];
    }
    
    add(target, property, from, to, duration, easing = Utils.easeOutQuad, onComplete = null) {
        this.tweens.push({
            target,
            property,
            from,
            to,
            duration,
            elapsed: 0,
            easing,
            onComplete
        });
    }
    
    update(dt) {
        for (let i = this.tweens.length - 1; i >= 0; i--) {
            const tween = this.tweens[i];
            tween.elapsed += dt;
            const t = Utils.clamp(tween.elapsed / tween.duration, 0, 1);
            const easedT = tween.easing(t);
            tween.target[tween.property] = Utils.lerp(tween.from, tween.to, easedT);
            
            if (t >= 1) {
                if (tween.onComplete) tween.onComplete();
                this.tweens.splice(i, 1);
            }
        }
    }
    
    clear() {
        this.tweens = [];
    }
}

// =============================================================================
// PARTICLE SYSTEM
// =============================================================================

class Particle {
    constructor(x, y, vx, vy, color, life, size) {
        this.x = x;
        this.y = y;
        this.vx = vx;
        this.vy = vy;
        this.color = color;
        this.life = life;
        this.maxLife = life;
        this.size = size;
    }
    
    update(dt) {
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.life -= dt;
        this.vx *= 0.98;
        this.vy *= 0.98;
    }
    
    draw(ctx) {
        const alpha = this.life / this.maxLife;
        const rgb = Utils.hexToRgb(this.color);
        ctx.fillStyle = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size * alpha, 0, Math.PI * 2);
        ctx.fill();
    }
}

class ParticleSystem {
    constructor() {
        this.particles = [];
    }
    
    emit(x, y, color, count = 10, speed = 100, life = 0.5, size = 4) {
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const spd = Utils.randomRange(speed * 0.5, speed);
            this.particles.push(new Particle(
                x, y,
                Math.cos(angle) * spd,
                Math.sin(angle) * spd,
                color,
                Utils.randomRange(life * 0.5, life),
                Utils.randomRange(size * 0.5, size)
            ));
        }
    }
    
    update(dt) {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            this.particles[i].update(dt);
            if (this.particles[i].life <= 0) {
                this.particles.splice(i, 1);
            }
        }
    }
    
    draw(ctx) {
        this.particles.forEach(p => p.draw(ctx));
    }
    
    clear() {
        this.particles = [];
    }
}

// =============================================================================
// TRAIL SYSTEM
// =============================================================================

class Trail {
    constructor(maxLength, color) {
        this.points = [];
        this.maxLength = maxLength;
        this.color = color;
    }
    
    addPoint(x, y) {
        this.points.unshift({ x, y });
        if (this.points.length > this.maxLength) {
            this.points.pop();
        }
    }
    
    draw(ctx) {
        if (this.points.length < 2) return;
        
        const rgb = Utils.hexToRgb(this.color);
        for (let i = 0; i < this.points.length - 1; i++) {
            const alpha = 1 - (i / this.points.length);
            const width = (1 - i / this.points.length) * 6;
            ctx.strokeStyle = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha * 0.5})`;
            ctx.lineWidth = width;
            ctx.beginPath();
            ctx.moveTo(this.points[i].x, this.points[i].y);
            ctx.lineTo(this.points[i + 1].x, this.points[i + 1].y);
            ctx.stroke();
        }
    }
    
    clear() {
        this.points = [];
    }
}

// =============================================================================
// SCREEN SHAKE
// =============================================================================

class ScreenShake {
    constructor() {
        this.intensity = 0;
        this.offsetX = 0;
        this.offsetY = 0;
    }
    
    shake(intensity) {
        this.intensity = Math.max(this.intensity, intensity);
    }
    
    update(dt) {
        if (this.intensity > 0) {
            this.offsetX = Utils.randomRange(-this.intensity, this.intensity);
            this.offsetY = Utils.randomRange(-this.intensity, this.intensity);
            this.intensity -= CONFIG.SHAKE_DECAY * dt * this.intensity;
            if (this.intensity < 0.5) {
                this.intensity = 0;
                this.offsetX = 0;
                this.offsetY = 0;
            }
        }
    }
}

// =============================================================================
// PLAYER CLASS
// =============================================================================

class Player {
    constructor(x, y, color, isHuman = false, id = 0) {
        this.x = x;
        this.y = y;
        this.vx = 0;
        this.vy = 0;
        this.color = color;
        this.isHuman = isHuman;
        this.id = id;
        this.radius = CONFIG.PLAYER_RADIUS;
        this.spotlightScore = 0;
        this.hasOrb = false;
        this.holdTime = 0;
        
        // Dash state
        this.isDashing = false;
        this.dashTime = 0;
        this.dashCooldown = 0;
        this.dashDirX = 0;
        this.dashDirY = 0;
        
        // Visual effects
        this.scale = 1;
        this.glowIntensity = 0;
        this.trail = new Trail(CONFIG.TRAIL_LENGTH, color);
        
        // AI state
        this.aiDecisionTimer = 0;
        this.aiTarget = null;
        this.aiAction = 'idle';
    }
    
    update(dt, input, arena, orb, players, game) {
        // Update cooldowns
        if (this.dashCooldown > 0) this.dashCooldown -= dt;
        
        // Handle dash
        if (this.isDashing) {
            this.dashTime -= dt;
            if (this.dashTime <= 0) {
                this.isDashing = false;
            } else {
                this.vx = this.dashDirX * CONFIG.DASH_SPEED;
                this.vy = this.dashDirY * CONFIG.DASH_SPEED;
            }
        } else {
            // Movement
            let moveX = 0, moveY = 0;
            
            if (this.isHuman) {
                moveX = (input.right ? 1 : 0) - (input.left ? 1 : 0);
                moveY = (input.down ? 1 : 0) - (input.up ? 1 : 0);
                
                // Dash input
                if (input.dash && this.dashCooldown <= 0 && (moveX !== 0 || moveY !== 0)) {
                    this.startDash(moveX, moveY, game);
                }
            } else {
                // AI logic
                const aiMove = this.updateAI(dt, orb, players, arena, game);
                moveX = aiMove.x;
                moveY = aiMove.y;
            }
            
            // Normalize diagonal movement
            if (moveX !== 0 || moveY !== 0) {
                const norm = Utils.normalize(moveX, moveY);
                this.vx += norm.x * CONFIG.PLAYER_ACCELERATION * dt;
                this.vy += norm.y * CONFIG.PLAYER_ACCELERATION * dt;
            }
            
            // Apply friction
            this.vx *= Math.pow(1 - CONFIG.PLAYER_FRICTION * dt, 1);
            this.vy *= Math.pow(1 - CONFIG.PLAYER_FRICTION * dt, 1);
        }
        
        // Clamp speed
        const speed = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
        const maxSpeed = this.isDashing ? CONFIG.DASH_SPEED : CONFIG.PLAYER_SPEED;
        if (speed > maxSpeed) {
            this.vx = (this.vx / speed) * maxSpeed;
            this.vy = (this.vy / speed) * maxSpeed;
        }
        
        // Move
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        
        // Arena collision
        this.constrainToArena(arena);
        
        // Update hold time
        if (this.hasOrb) {
            this.holdTime += dt;
        } else {
            this.holdTime = 0;
        }
        
        // Update trail
        if (speed > 50) {
            this.trail.addPoint(this.x, this.y);
        }
        
        // Decay glow
        this.glowIntensity *= 0.95;
    }
    
    startDash(dirX, dirY, game) {
        const norm = Utils.normalize(dirX, dirY);
        this.isDashing = true;
        this.dashTime = CONFIG.DASH_DURATION;
        this.dashCooldown = CONFIG.DASH_COOLDOWN;
        this.dashDirX = norm.x;
        this.dashDirY = norm.y;
        game.screenShake.shake(4);
        game.particles.emit(this.x, this.y, this.color, 8, 150, 0.3, 5);
    }
    
    updateAI(dt, orb, players, arena, game) {
        this.aiDecisionTimer -= dt;
        
        if (this.aiDecisionTimer <= 0) {
            this.aiDecisionTimer = Utils.randomRange(0.3, 0.8);
            this.makeAIDecision(orb, players, arena, game);
        }
        
        let moveX = 0, moveY = 0;
        
        if (this.hasOrb) {
            // If holding orb, consider passing - AI passes more frequently to keep spectacle up
            if (this.holdTime > Utils.randomRange(0.5, 1.2)) {
                // Find a good pass target
                const target = this.findPassTarget(players);
                if (target) {
                    this.passOrb(orb, target.x, target.y, game);
                }
            }
        } else {
            // Move toward orb or strategic position
            let targetX, targetY;
            
            if (orb.holder === null) {
                // Orb is free, go get it
                targetX = orb.x;
                targetY = orb.y;
            } else if (orb.holder === this) {
                // We have the orb, handled above
                return { x: 0, y: 0 };
            } else {
                // Someone else has the orb, position strategically
                const angle = Math.atan2(this.y - orb.y, this.x - orb.x);
                const dist = Utils.randomRange(150, 250);
                targetX = orb.x + Math.cos(angle + Utils.randomRange(-0.5, 0.5)) * dist;
                targetY = orb.y + Math.sin(angle + Utils.randomRange(-0.5, 0.5)) * dist;
            }
            
            const dx = targetX - this.x;
            const dy = targetY - this.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            
            if (dist > 30) {
                moveX = dx / dist;
                moveY = dy / dist;
                
                // Occasionally dash
                if (dist > 150 && this.dashCooldown <= 0 && Math.random() < 0.02) {
                    this.startDash(moveX, moveY, game);
                }
            }
        }
        
        return { x: moveX, y: moveY };
    }
    
    makeAIDecision(orb, players, arena, game) {
        // Simple decision making
        if (this.hasOrb && this.holdTime > 1.5 && Math.random() < 0.3) {
            const target = this.findPassTarget(players);
            if (target) {
                this.passOrb(orb, target.x, target.y, game);
            }
        }
    }
    
    findPassTarget(players) {
        // Find another player to pass to
        let bestTarget = null;
        let bestScore = -Infinity;
        
        for (const player of players) {
            if (player === this) continue;
            
            const dist = Utils.distance(this.x, this.y, player.x, player.y);
            // Prefer medium distance passes
            const score = -Math.abs(dist - 200) + Math.random() * 50;
            
            if (score > bestScore) {
                bestScore = score;
                bestTarget = player;
            }
        }
        
        return bestTarget;
    }
    
    passOrb(orb, targetX, targetY, game) {
        if (!this.hasOrb || orb.holder !== this) return;
        
        const dx = targetX - this.x;
        const dy = targetY - this.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        if (dist > 0) {
            orb.vx = (dx / dist) * CONFIG.PASS_SPEED;
            orb.vy = (dy / dist) * CONFIG.PASS_SPEED;
        }
        
        orb.holder = null;
        orb.lastHolder = this;
        orb.passTime = 0;
        this.hasOrb = false;
        
        // Visual feedback
        this.scale = 0.8;
        game.tweens.add(this, 'scale', 0.8, 1, 0.3, Utils.easeOutElastic);
        game.particles.emit(this.x, this.y, CONFIG.COLORS.ORB, 6, 80, 0.4, 3);
    }
    
    constrainToArena(arena) {
        const left = arena.left + this.radius;
        const right = arena.right - this.radius;
        const top = arena.top + this.radius;
        const bottom = arena.bottom - this.radius;
        
        if (this.x < left) { this.x = left; this.vx = 0; }
        if (this.x > right) { this.x = right; this.vx = 0; }
        if (this.y < top) { this.y = top; this.vy = 0; }
        if (this.y > bottom) { this.y = bottom; this.vy = 0; }
    }
    
    draw(ctx) {
        // Draw trail
        this.trail.draw(ctx);
        
        // Draw glow
        if (this.glowIntensity > 0.1) {
            const rgb = Utils.hexToRgb(this.color);
            const gradient = ctx.createRadialGradient(
                this.x, this.y, this.radius * 0.5,
                this.x, this.y, this.radius * 2.5
            );
            gradient.addColorStop(0, `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${this.glowIntensity * 0.5})`);
            gradient.addColorStop(1, `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0)`);
            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius * 2.5, 0, Math.PI * 2);
            ctx.fill();
        }
        
        // Draw player body (triangle pointing in velocity direction)
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.scale(this.scale, this.scale);
        
        let angle = Math.atan2(this.vy, this.vx);
        if (Math.abs(this.vx) < 1 && Math.abs(this.vy) < 1) {
            angle = 0;
        }
        ctx.rotate(angle);
        
        // Shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        ctx.beginPath();
        ctx.moveTo(this.radius * 1.2, 0);
        ctx.lineTo(-this.radius * 0.8, -this.radius * 0.7);
        ctx.lineTo(-this.radius * 0.8, this.radius * 0.7);
        ctx.closePath();
        ctx.fill();
        
        // Main body
        ctx.fillStyle = this.color;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(this.radius, 0);
        ctx.lineTo(-this.radius * 0.6, -this.radius * 0.6);
        ctx.lineTo(-this.radius * 0.6, this.radius * 0.6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        
        ctx.restore();
        
        // Orb indicator
        if (this.hasOrb) {
            ctx.strokeStyle = CONFIG.COLORS.ORB;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius + 8 + Math.sin(Date.now() * 0.01) * 3, 0, Math.PI * 2);
            ctx.stroke();
        }
    }
}

// =============================================================================
// ORB CLASS
// =============================================================================

class Orb {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.vx = 0;
        this.vy = 0;
        this.radius = CONFIG.ORB_RADIUS;
        this.holder = null;
        this.lastHolder = null;
        this.passTime = 0;
        this.idleTime = 0;
        this.scale = 1;
        this.trail = new Trail(CONFIG.TRAIL_LENGTH, CONFIG.COLORS.ORB_GLOW);
        this.bounceCount = 0;
        this.comboTimer = 0;
    }
    
    update(dt, arena, players, game) {
        if (this.holder) {
            // Follow holder
            this.x = this.holder.x;
            this.y = this.holder.y;
            this.vx = 0;
            this.vy = 0;
            this.idleTime += dt;
            this.bounceCount = 0;
            this.comboTimer = 0;
        } else {
            // Free movement
            this.passTime += dt;
            this.comboTimer -= dt;
            
            // Apply friction
            this.vx *= (1 - CONFIG.ORB_FRICTION * dt);
            this.vy *= (1 - CONFIG.ORB_FRICTION * dt);
            
            // Move
            this.x += this.vx * dt;
            this.y += this.vy * dt;
            
            // Wall collision
            this.handleWallCollision(arena, game);
            
            // Check for player catches
            this.checkPlayerCatch(players, game);
            
            // Update idle time
            const speed = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
            if (speed < 50) {
                this.idleTime += dt;
            } else {
                this.idleTime = 0;
            }
            
            // Update trail
            if (speed > 30) {
                this.trail.addPoint(this.x, this.y);
            }
        }
    }
    
    handleWallCollision(arena, game) {
        let bounced = false;
        
        if (this.x - this.radius < arena.left) {
            this.x = arena.left + this.radius;
            this.vx = -this.vx * CONFIG.WALL_BOUNCE_DAMPING;
            bounced = true;
        }
        if (this.x + this.radius > arena.right) {
            this.x = arena.right - this.radius;
            this.vx = -this.vx * CONFIG.WALL_BOUNCE_DAMPING;
            bounced = true;
        }
        if (this.y - this.radius < arena.top) {
            this.y = arena.top + this.radius;
            this.vy = -this.vy * CONFIG.WALL_BOUNCE_DAMPING;
            bounced = true;
        }
        if (this.y + this.radius > arena.bottom) {
            this.y = arena.bottom - this.radius;
            this.vy = -this.vy * CONFIG.WALL_BOUNCE_DAMPING;
            bounced = true;
        }
        
        if (bounced) {
            const speed = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
            if (speed > 100) {
                this.bounceCount++;
                this.comboTimer = 2;
                game.onWallBounce(this.bounceCount);
                game.particles.emit(this.x, this.y, CONFIG.COLORS.ORB_GLOW, 10, 120, 0.4, 4);
                game.screenShake.shake(3 + this.bounceCount);
            }
        }
    }
    
    checkPlayerCatch(players, game) {
        for (const player of players) {
            if (player === this.lastHolder && this.passTime < 0.2) continue;
            
            const dist = Utils.distance(this.x, this.y, player.x, player.y);
            if (dist < CONFIG.CATCH_RADIUS) {
                this.catchBy(player, game);
                break;
            }
        }
    }
    
    catchBy(player, game) {
        const wasPass = this.lastHolder !== null && this.lastHolder !== player;
        const catchSpeed = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
        
        this.holder = player;
        player.hasOrb = true;
        this.idleTime = 0;
        
        // Visual feedback
        this.scale = 1.3;
        game.tweens.add(this, 'scale', 1.3, 1, 0.25, Utils.easeOutElastic);
        player.scale = 1.2;
        game.tweens.add(player, 'scale', 1.2, 1, 0.3, Utils.easeOutElastic);
        player.glowIntensity = 1;
        
        // Scoring
        if (wasPass) {
            game.onSuccessfulPass(this.lastHolder, player, catchSpeed, this.bounceCount);
        }
        
        this.lastHolder = player;
        this.bounceCount = 0;
        this.comboTimer = 0;
        
        game.particles.emit(player.x, player.y, CONFIG.COLORS.ORB, 12, 100, 0.5, 5);
    }
    
    draw(ctx) {
        // Draw trail
        this.trail.draw(ctx);
        
        if (this.holder) return; // Don't draw when held
        
        // Glow
        const gradient = ctx.createRadialGradient(
            this.x, this.y, this.radius * 0.3,
            this.x, this.y, this.radius * 3
        );
        gradient.addColorStop(0, 'rgba(136, 204, 255, 0.6)');
        gradient.addColorStop(0.5, 'rgba(136, 204, 255, 0.2)');
        gradient.addColorStop(1, 'rgba(136, 204, 255, 0)');
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius * 3, 0, Math.PI * 2);
        ctx.fill();
        
        // Orb body
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.scale(this.scale, this.scale);
        
        ctx.fillStyle = CONFIG.COLORS.ORB;
        ctx.strokeStyle = CONFIG.COLORS.ORB_GLOW;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        
        // Inner shine
        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.beginPath();
        ctx.arc(-this.radius * 0.3, -this.radius * 0.3, this.radius * 0.3, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.restore();
    }
}

// =============================================================================
// ARENA CLASS
// =============================================================================

class Arena {
    constructor(width, height) {
        this.width = width;
        this.height = height;
        this.left = CONFIG.ARENA_PADDING;
        this.right = width - CONFIG.ARENA_PADDING;
        this.top = CONFIG.ARENA_PADDING;
        this.bottom = height - CONFIG.ARENA_PADDING;
        this.centerX = width / 2;
        this.centerY = height / 2;
    }
    
    draw(ctx) {
        // Floor
        ctx.fillStyle = CONFIG.COLORS.ARENA_FLOOR;
        ctx.fillRect(this.left, this.top, this.right - this.left, this.bottom - this.top);
        
        // Floor pattern
        ctx.strokeStyle = 'rgba(100, 100, 150, 0.1)';
        ctx.lineWidth = 1;
        const gridSize = 50;
        for (let x = this.left; x <= this.right; x += gridSize) {
            ctx.beginPath();
            ctx.moveTo(x, this.top);
            ctx.lineTo(x, this.bottom);
            ctx.stroke();
        }
        for (let y = this.top; y <= this.bottom; y += gridSize) {
            ctx.beginPath();
            ctx.moveTo(this.left, y);
            ctx.lineTo(this.right, y);
            ctx.stroke();
        }
        
        // Center circle
        ctx.strokeStyle = CONFIG.COLORS.WALL_GLOW;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(this.centerX, this.centerY, 60, 0, Math.PI * 2);
        ctx.stroke();
        
        // Center dot
        ctx.fillStyle = CONFIG.COLORS.WALL_GLOW;
        ctx.beginPath();
        ctx.arc(this.centerX, this.centerY, 5, 0, Math.PI * 2);
        ctx.fill();
        
        // Walls
        ctx.strokeStyle = CONFIG.COLORS.ARENA_BORDER;
        ctx.lineWidth = CONFIG.WALL_THICKNESS;
        ctx.strokeRect(this.left, this.top, this.right - this.left, this.bottom - this.top);
        
        // Wall glow
        ctx.strokeStyle = CONFIG.COLORS.WALL_GLOW;
        ctx.lineWidth = 2;
        ctx.strokeRect(this.left, this.top, this.right - this.left, this.bottom - this.top);
    }
}

// =============================================================================
// RULE PULSE SYSTEM
// =============================================================================

class RulePulse {
    constructor(name, description, color) {
        this.name = name;
        this.description = description;
        this.color = color;
    }
}

const RULE_PULSES = [
    new RulePulse('Assist Mania', 'Pass bonus doubled! Help others shine!', '#ff44ff'),
    new RulePulse('Selfless Streak', 'Holding orb drains Spotlight to Spectacle!', '#44ffff'),
    new RulePulse('Mirror Glory', 'Great plays boost everyone\'s Spectacle!', '#ffff44')
];

class RulePulseManager {
    constructor() {
        this.currentPulse = null;
        this.pulseTimer = 0;
        this.pulseActive = false;
        this.nextPulseTimer = CONFIG.PULSE_INTERVAL * 0.5;
        this.alpha = 0;
        this.bannerY = -50;
    }
    
    update(dt, game) {
        if (this.pulseActive) {
            this.pulseTimer -= dt;
            if (this.pulseTimer <= 0) {
                this.endPulse(game);
            }
        } else {
            this.nextPulseTimer -= dt;
            if (this.nextPulseTimer <= 0) {
                this.startRandomPulse(game);
            }
        }
    }
    
    startRandomPulse(game) {
        const index = Math.floor(Math.random() * RULE_PULSES.length);
        this.currentPulse = RULE_PULSES[index];
        this.pulseActive = true;
        this.pulseTimer = CONFIG.PULSE_DURATION;
        this.alpha = 0;
        this.bannerY = -50;
        
        game.tweens.add(this, 'alpha', 0, 1, 0.5, Utils.easeOutQuad);
        game.tweens.add(this, 'bannerY', -50, 20, 0.5, Utils.easeOutBack);
        game.screenShake.shake(5);
    }
    
    endPulse(game) {
        this.pulseActive = false;
        this.currentPulse = null;
        this.nextPulseTimer = CONFIG.PULSE_INTERVAL;
        
        game.tweens.add(this, 'alpha', 1, 0, 0.3, Utils.easeOutQuad);
    }
    
    isAssistMania() {
        return this.pulseActive && this.currentPulse?.name === 'Assist Mania';
    }
    
    isSelflessStreak() {
        return this.pulseActive && this.currentPulse?.name === 'Selfless Streak';
    }
    
    isMirrorGlory() {
        return this.pulseActive && this.currentPulse?.name === 'Mirror Glory';
    }
    
    draw(ctx, canvasWidth) {
        if (!this.currentPulse || this.alpha < 0.01) return;
        
        const rgb = Utils.hexToRgb(this.currentPulse.color);
        
        // Banner background
        ctx.fillStyle = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${this.alpha * 0.3})`;
        ctx.fillRect(0, this.bannerY, canvasWidth, 60);
        
        // Banner border
        ctx.strokeStyle = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${this.alpha})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, this.bannerY + 60);
        ctx.lineTo(canvasWidth, this.bannerY + 60);
        ctx.stroke();
        
        // Text
        ctx.fillStyle = `rgba(255, 255, 255, ${this.alpha})`;
        ctx.font = 'bold 20px Segoe UI, Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`⚡ ${this.currentPulse.name.toUpperCase()} ⚡`, canvasWidth / 2, this.bannerY + 28);
        
        ctx.font = '14px Segoe UI, Arial, sans-serif';
        ctx.fillStyle = `rgba(200, 200, 220, ${this.alpha})`;
        ctx.fillText(this.currentPulse.description, canvasWidth / 2, this.bannerY + 48);
        
        // Timer bar
        const timerWidth = 200;
        const timerX = (canvasWidth - timerWidth) / 2;
        const progress = this.pulseTimer / CONFIG.PULSE_DURATION;
        
        ctx.fillStyle = `rgba(50, 50, 80, ${this.alpha * 0.5})`;
        ctx.fillRect(timerX, this.bannerY + 55, timerWidth, 4);
        
        ctx.fillStyle = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${this.alpha})`;
        ctx.fillRect(timerX, this.bannerY + 55, timerWidth * progress, 4);
    }
}

// =============================================================================
// INPUT HANDLER
// =============================================================================

class InputHandler {
    constructor() {
        this.keys = {};
        this.up = false;
        this.down = false;
        this.left = false;
        this.right = false;
        this.dash = false;
        this.pass = false;
        this.passJustPressed = false;
        this.dashJustPressed = false;
        
        window.addEventListener('keydown', (e) => this.onKeyDown(e));
        window.addEventListener('keyup', (e) => this.onKeyUp(e));
    }
    
    onKeyDown(e) {
        if (this.keys[e.code]) return;
        this.keys[e.code] = true;
        
        if (e.code === 'Space') this.dashJustPressed = true;
        if (e.code === 'KeyJ') this.passJustPressed = true;
    }
    
    onKeyUp(e) {
        this.keys[e.code] = false;
    }
    
    update() {
        this.up = this.keys['KeyW'] || this.keys['ArrowUp'];
        this.down = this.keys['KeyS'] || this.keys['ArrowDown'];
        this.left = this.keys['KeyA'] || this.keys['ArrowLeft'];
        this.right = this.keys['KeyD'] || this.keys['ArrowRight'];
        this.dash = this.dashJustPressed;
        this.pass = this.passJustPressed;
        
        // Reset "just pressed" flags
        this.dashJustPressed = false;
        this.passJustPressed = false;
    }
}

// =============================================================================
// UI SYSTEM
// =============================================================================

class UI {
    constructor() {
        this.spectaclePulse = 0;
        this.lastSpectacle = CONFIG.SPECTACLE_START;
    }
    
    update(dt, spectacle) {
        // Pulse effect when spectacle changes significantly
        const change = spectacle - this.lastSpectacle;
        if (Math.abs(change) > 2) {
            this.spectaclePulse = Math.sign(change);
        }
        this.lastSpectacle = spectacle;
        this.spectaclePulse *= 0.95;
    }
    
    drawHUD(ctx, canvasWidth, canvasHeight, spectacle, players, matchTime) {
        // Spectacle Meter
        this.drawSpectacleMeter(ctx, canvasWidth, spectacle);
        
        // Match timer
        ctx.fillStyle = CONFIG.COLORS.TEXT;
        ctx.font = '24px Segoe UI, Arial, sans-serif';
        ctx.textAlign = 'center';
        const minutes = Math.floor(matchTime / 60);
        const seconds = Math.floor(matchTime % 60);
        ctx.fillText(`${minutes}:${seconds.toString().padStart(2, '0')}`, canvasWidth / 2, 130);
        
        // Player scores
        this.drawPlayerScores(ctx, canvasWidth, canvasHeight, players);
    }
    
    drawSpectacleMeter(ctx, canvasWidth, spectacle) {
        const barWidth = 400;
        const barHeight = 24;
        const x = (canvasWidth - barWidth) / 2;
        const y = 90;
        
        // Background
        ctx.fillStyle = 'rgba(30, 30, 50, 0.8)';
        ctx.fillRect(x - 4, y - 4, barWidth + 8, barHeight + 8);
        
        // Threshold line
        const thresholdX = x + (barWidth * CONFIG.SPECTACLE_THRESHOLD / CONFIG.SPECTACLE_MAX);
        ctx.strokeStyle = '#ff6666';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(thresholdX, y);
        ctx.lineTo(thresholdX, y + barHeight);
        ctx.stroke();
        ctx.setLineDash([]);
        
        // Meter fill
        const fillWidth = (barWidth * spectacle / CONFIG.SPECTACLE_MAX);
        let color;
        if (spectacle > 60) {
            color = CONFIG.COLORS.SPECTACLE_HIGH;
        } else if (spectacle > CONFIG.SPECTACLE_THRESHOLD) {
            color = CONFIG.COLORS.SPECTACLE_MID;
        } else {
            color = CONFIG.COLORS.SPECTACLE_LOW;
        }
        
        // Pulse effect
        const rgb = Utils.hexToRgb(color);
        const pulse = Math.abs(this.spectaclePulse);
        const brightness = 1 + pulse * 0.3;
        ctx.fillStyle = Utils.rgbToHex(
            rgb.r * brightness,
            rgb.g * brightness,
            rgb.b * brightness
        );
        ctx.fillRect(x, y, fillWidth, barHeight);
        
        // Glow on pulse
        if (pulse > 0.1) {
            ctx.shadowColor = color;
            ctx.shadowBlur = 20 * pulse;
            ctx.fillRect(x, y, fillWidth, barHeight);
            ctx.shadowBlur = 0;
        }
        
        // Border
        ctx.strokeStyle = '#6666aa';
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, barWidth, barHeight);
        
        // Label
        ctx.fillStyle = CONFIG.COLORS.TEXT;
        ctx.font = 'bold 14px Segoe UI, Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('SPECTACLE', canvasWidth / 2, y - 8);
        
        // Value
        ctx.font = '12px Segoe UI, Arial, sans-serif';
        ctx.fillText(`${Math.round(spectacle)}%`, canvasWidth / 2, y + barHeight + 16);
    }
    
    drawPlayerScores(ctx, canvasWidth, canvasHeight, players) {
        const panelWidth = 150;
        const panelHeight = 60;
        const startX = 20;
        const y = canvasHeight - panelHeight - 20;
        
        players.forEach((player, index) => {
            const x = startX + index * (panelWidth + 20);
            
            // Panel background
            const rgb = Utils.hexToRgb(player.color);
            ctx.fillStyle = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.2)`;
            ctx.fillRect(x, y, panelWidth, panelHeight);
            
            // Border
            ctx.strokeStyle = player.color;
            ctx.lineWidth = 2;
            ctx.strokeRect(x, y, panelWidth, panelHeight);
            
            // Player indicator
            ctx.fillStyle = player.color;
            ctx.beginPath();
            ctx.moveTo(x + 25, y + 20);
            ctx.lineTo(x + 10, y + 35);
            ctx.lineTo(x + 10, y + 25);
            ctx.closePath();
            ctx.fill();
            
            // Label
            ctx.fillStyle = CONFIG.COLORS.TEXT;
            ctx.font = '12px Segoe UI, Arial, sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText(player.isHuman ? 'YOU' : `BOT ${index}`, x + 35, y + 24);
            
            // Score
            ctx.font = 'bold 20px Segoe UI, Arial, sans-serif';
            ctx.fillText(Math.round(player.spotlightScore), x + 35, y + 48);
            
            // Spotlight label
            ctx.font = '10px Segoe UI, Arial, sans-serif';
            ctx.fillStyle = CONFIG.COLORS.TEXT_DIM;
            ctx.fillText('SPOTLIGHT', x + 80, y + 48);
        });
    }
}

// =============================================================================
// MAIN GAME CLASS
// =============================================================================

class Game {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.resize();
        
        // Systems
        this.tweens = new TweenManager();
        this.particles = new ParticleSystem();
        this.screenShake = new ScreenShake();
        this.input = new InputHandler();
        this.ui = new UI();
        this.rulePulseManager = new RulePulseManager();
        
        // Game state
        this.state = 'TITLE';
        this.matchTime = CONFIG.MATCH_DURATION;
        this.spectacle = CONFIG.SPECTACLE_START;
        
        // Game objects
        this.arena = null;
        this.players = [];
        this.orb = null;
        
        // Timing
        this.lastTime = 0;
        this.deltaTime = 0;
        
        // Screen transitions
        this.fadeAlpha = 1;
        this.transitionTarget = null;
        
        // Handle resize
        window.addEventListener('resize', () => this.resize());
        
        // Handle clicks
        this.canvas.addEventListener('click', (e) => this.onClick(e));
        
        // Start
        this.startTitleScreen();
        requestAnimationFrame((t) => this.loop(t));
    }
    
    resize() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
        this.canvasWidth = this.canvas.width;
        this.canvasHeight = this.canvas.height;
    }
    
    startTitleScreen() {
        this.state = 'TITLE';
        this.fadeAlpha = 1;
        this.tweens.add(this, 'fadeAlpha', 1, 0, 0.5, Utils.easeOutQuad);
    }
    
    startTutorial() {
        this.state = 'TUTORIAL';
        this.fadeAlpha = 0;
    }
    
    startMatch() {
        this.state = 'PLAYING';
        this.matchTime = CONFIG.MATCH_DURATION;
        this.spectacle = CONFIG.SPECTACLE_START;
        
        // Create arena
        this.arena = new Arena(this.canvasWidth, this.canvasHeight);
        
        // Create players
        this.players = [];
        const colors = CONFIG.COLORS.PLAYER_COLORS;
        const cx = this.arena.centerX;
        const cy = this.arena.centerY;
        const spawnRadius = 150;
        
        for (let i = 0; i < 4; i++) {
            const angle = (i / 4) * Math.PI * 2 - Math.PI / 2;
            const x = cx + Math.cos(angle) * spawnRadius;
            const y = cy + Math.sin(angle) * spawnRadius;
            const isHuman = i === 0;
            this.players.push(new Player(x, y, colors[i], isHuman, i));
        }
        
        // Create orb
        this.orb = new Orb(cx, cy);
        
        // Reset systems
        this.tweens.clear();
        this.particles.clear();
        this.rulePulseManager = new RulePulseManager();
        
        // Fade in
        this.fadeAlpha = 1;
        this.tweens.add(this, 'fadeAlpha', 1, 0, 0.5, Utils.easeOutQuad);
    }
    
    endMatch(showDeath) {
        this.state = 'RESULTS';
        this.matchResult = {
            showDeath,
            winner: showDeath ? null : this.getWinner()
        };
        this.fadeAlpha = 0;
    }
    
    getWinner() {
        let winner = this.players[0];
        for (const player of this.players) {
            if (player.spotlightScore > winner.spotlightScore) {
                winner = player;
            }
        }
        return winner;
    }
    
    onClick(e) {
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        if (this.state === 'TITLE') {
            // Check play button
            const btnX = this.canvasWidth / 2 - 100;
            const btnY = this.canvasHeight / 2 + 80;
            const btnW = 200;
            const btnH = 50;
            
            if (x >= btnX && x <= btnX + btnW && y >= btnY && y <= btnY + btnH) {
                this.startTutorial();
            }
        } else if (this.state === 'TUTORIAL') {
            this.startMatch();
        } else if (this.state === 'RESULTS') {
            // Check buttons
            const btnY = this.canvasHeight / 2 + 120;
            
            // Play Again button
            let btnX = this.canvasWidth / 2 - 220;
            if (x >= btnX && x <= btnX + 200 && y >= btnY && y <= btnY + 50) {
                this.startMatch();
            }
            
            // Back to Title button
            btnX = this.canvasWidth / 2 + 20;
            if (x >= btnX && x <= btnX + 200 && y >= btnY && y <= btnY + 50) {
                this.startTitleScreen();
            }
        }
    }
    
    loop(time) {
        // Calculate delta time
        this.deltaTime = Math.min((time - this.lastTime) / 1000, 0.05);
        this.lastTime = time;
        
        this.update(this.deltaTime);
        this.render();
        
        requestAnimationFrame((t) => this.loop(t));
    }
    
    update(dt) {
        this.input.update();
        this.tweens.update(dt);
        this.particles.update(dt);
        this.screenShake.update(dt);
        
        if (this.state === 'PLAYING') {
            this.updateMatch(dt);
        }
    }
    
    updateMatch(dt) {
        // Update rule pulses
        this.rulePulseManager.update(dt, this);
        
        // Update players
        const humanPlayer = this.players.find(p => p.isHuman);
        for (const player of this.players) {
            player.update(dt, player.isHuman ? this.input : null, this.arena, this.orb, this.players, this);
            
            // Handle pass input for human player
            if (player.isHuman && this.input.pass && player.hasOrb) {
                // Pass toward mouse or nearest other player
                const target = this.findBestPassTarget(player);
                if (target) {
                    player.passOrb(this.orb, target.x, target.y, this);
                }
            }
        }
        
        // Update orb
        this.orb.update(dt, this.arena, this.players, this);
        
        // Spectacle decay and rules
        this.updateSpectacle(dt);
        
        // Selfless Streak rule
        if (this.rulePulseManager.isSelflessStreak()) {
            for (const player of this.players) {
                if (player.hasOrb && player.holdTime > 1) {
                    const drain = dt * 5;
                    player.spotlightScore = Math.max(0, player.spotlightScore - drain);
                    this.spectacle = Math.min(CONFIG.SPECTACLE_MAX, this.spectacle + drain * 0.5);
                }
            }
        }
        
        // Update UI
        this.ui.update(dt, this.spectacle);
        
        // Match timer
        this.matchTime -= dt;
        if (this.matchTime <= 0) {
            this.endMatch(this.spectacle < CONFIG.SPECTACLE_THRESHOLD);
        }
        
        // Check spectacle death
        if (this.spectacle <= 0) {
            this.endMatch(true);
        }
    }
    
    findBestPassTarget(fromPlayer) {
        let best = null;
        let bestScore = -Infinity;
        
        for (const player of this.players) {
            if (player === fromPlayer) continue;
            
            const dist = Utils.distance(fromPlayer.x, fromPlayer.y, player.x, player.y);
            const score = -Math.abs(dist - 250) + (player.isHuman ? -100 : 0);
            
            if (score > bestScore) {
                bestScore = score;
                best = player;
            }
        }
        
        return best;
    }
    
    updateSpectacle(dt) {
        // Natural decay
        this.spectacle -= CONFIG.SPECTACLE_DECAY_RATE * dt;
        
        // Idle penalty
        if (this.orb.idleTime > CONFIG.IDLE_TIME_THRESHOLD) {
            this.spectacle -= CONFIG.SPECTACLE_IDLE_PENALTY * dt;
        }
        
        // Hoard penalty
        if (this.orb.holder && this.orb.holder.holdTime > CONFIG.HOARD_TIME_THRESHOLD) {
            this.spectacle -= CONFIG.SPECTACLE_IDLE_PENALTY * dt * 0.5;
        }
        
        // Clamp
        this.spectacle = Utils.clamp(this.spectacle, 0, CONFIG.SPECTACLE_MAX);
    }
    
    onWallBounce(bounceCount) {
        // Spectacle bonus for wall bounces
        const bonus = 3 + bounceCount * 2;
        this.spectacle = Math.min(CONFIG.SPECTACLE_MAX, this.spectacle + bonus);
    }
    
    onSuccessfulPass(passer, catcher, speed, bounces) {
        // Base spectacle gain
        let spectacleGain = 5;
        let spotlightGain = 3;
        
        // Speed bonus
        if (speed > 300) {
            spectacleGain += 3;
            spotlightGain += 2;
        }
        
        // Bounce combo bonus
        if (bounces > 0) {
            spectacleGain += bounces * 4;
            spotlightGain += bounces * 2;
        }
        
        // Assist Mania doubles pass bonus
        if (this.rulePulseManager.isAssistMania()) {
            spectacleGain *= 2;
            spotlightGain *= 2;
        }
        
        // Apply gains
        this.spectacle = Math.min(CONFIG.SPECTACLE_MAX, this.spectacle + spectacleGain);
        passer.spotlightScore += spotlightGain * 0.4;
        catcher.spotlightScore += spotlightGain * 0.6;
        
        // Mirror Glory: small spectacle boost for everyone
        if (this.rulePulseManager.isMirrorGlory()) {
            this.spectacle = Math.min(CONFIG.SPECTACLE_MAX, this.spectacle + 2);
        }
        
        // Visual feedback
        this.screenShake.shake(2 + bounces);
    }
    
    render() {
        const ctx = this.ctx;
        
        // Apply screen shake
        ctx.save();
        ctx.translate(this.screenShake.offsetX, this.screenShake.offsetY);
        
        // Clear
        ctx.fillStyle = CONFIG.COLORS.BACKGROUND;
        ctx.fillRect(-10, -10, this.canvasWidth + 20, this.canvasHeight + 20);
        
        switch (this.state) {
            case 'TITLE':
                this.renderTitle(ctx);
                break;
            case 'TUTORIAL':
                this.renderTutorial(ctx);
                break;
            case 'PLAYING':
                this.renderMatch(ctx);
                break;
            case 'RESULTS':
                this.renderResults(ctx);
                break;
        }
        
        // Fade overlay
        if (this.fadeAlpha > 0.01) {
            ctx.fillStyle = `rgba(10, 10, 18, ${this.fadeAlpha})`;
            ctx.fillRect(0, 0, this.canvasWidth, this.canvasHeight);
        }
        
        ctx.restore();
    }
    
    renderTitle(ctx) {
        const cx = this.canvasWidth / 2;
        const cy = this.canvasHeight / 2;
        
        // Title
        ctx.fillStyle = CONFIG.COLORS.TEXT;
        ctx.font = 'bold 48px Segoe UI, Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('SYMBIOLEAGUE', cx, cy - 80);
        
        // Subtitle
        ctx.font = '20px Segoe UI, Arial, sans-serif';
        ctx.fillStyle = CONFIG.COLORS.PLAYER_COLORS[0];
        ctx.fillText('REINVENTING COMPETITION', cx, cy - 40);
        
        // Tagline
        ctx.font = '16px Segoe UI, Arial, sans-serif';
        ctx.fillStyle = CONFIG.COLORS.TEXT_DIM;
        ctx.fillText('A sport where you must keep the show alive while stealing the spotlight.', cx, cy + 20);
        
        // Play button
        const btnX = cx - 100;
        const btnY = cy + 80;
        const btnW = 200;
        const btnH = 50;
        
        ctx.fillStyle = CONFIG.COLORS.PLAYER_COLORS[1];
        ctx.fillRect(btnX, btnY, btnW, btnH);
        
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.strokeRect(btnX, btnY, btnW, btnH);
        
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 20px Segoe UI, Arial, sans-serif';
        ctx.fillText('PLAY', cx, btnY + 33);
        
        // Decorative elements
        const time = Date.now() * 0.001;
        for (let i = 0; i < 4; i++) {
            const angle = (i / 4) * Math.PI * 2 + time * 0.5;
            const r = 200;
            const x = cx + Math.cos(angle) * r;
            const y = cy + Math.sin(angle) * r;
            
            ctx.fillStyle = CONFIG.COLORS.PLAYER_COLORS[i];
            ctx.beginPath();
            ctx.arc(x, y, 15, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    
    renderTutorial(ctx) {
        const cx = this.canvasWidth / 2;
        const cy = this.canvasHeight / 2;
        
        // Background panel
        ctx.fillStyle = 'rgba(20, 20, 40, 0.9)';
        ctx.fillRect(cx - 350, cy - 200, 700, 400);
        
        ctx.strokeStyle = CONFIG.COLORS.WALL_GLOW;
        ctx.lineWidth = 2;
        ctx.strokeRect(cx - 350, cy - 200, 700, 400);
        
        // Title
        ctx.fillStyle = CONFIG.COLORS.TEXT;
        ctx.font = 'bold 28px Segoe UI, Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('HOW TO PLAY', cx, cy - 150);
        
        // Instructions
        ctx.font = '18px Segoe UI, Arial, sans-serif';
        ctx.textAlign = 'left';
        const lines = [
            '🎮  WASD or Arrows: Move',
            '⚡  SPACE: Dash (short burst with cooldown)',
            '🏀  J: Pass the orb',
            '',
            '📊  SPECTACLE METER (top): Keep it above the red line!',
            '     - Rises with fast passes, wall bounces, combos',
            '     - Falls when the orb is idle or hoarded',
            '',
            '✨  SPOTLIGHT SCORE (bottom): Be the star!',
            '     - Gain points by making stylish plays',
            '',
            '🏆  WIN: Have the highest Spotlight when time runs out,',
            '     but only if the Spectacle survives!'
        ];
        
        lines.forEach((line, i) => {
            ctx.fillStyle = line.startsWith('🏆') ? CONFIG.COLORS.SPECTACLE_HIGH : CONFIG.COLORS.TEXT;
            ctx.fillText(line, cx - 300, cy - 100 + i * 28);
        });
        
        // Click to start
        ctx.fillStyle = CONFIG.COLORS.PLAYER_COLORS[1];
        ctx.font = 'bold 20px Segoe UI, Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Click anywhere to start!', cx, cy + 170);
    }
    
    renderMatch(ctx) {
        // Arena
        this.arena.draw(ctx);
        
        // Particles (under players)
        this.particles.draw(ctx);
        
        // Orb
        this.orb.draw(ctx);
        
        // Players
        for (const player of this.players) {
            player.draw(ctx);
        }
        
        // HUD
        this.ui.drawHUD(ctx, this.canvasWidth, this.canvasHeight, this.spectacle, this.players, this.matchTime);
        
        // Rule pulse banner
        this.rulePulseManager.draw(ctx, this.canvasWidth);
    }
    
    renderResults(ctx) {
        const cx = this.canvasWidth / 2;
        const cy = this.canvasHeight / 2;
        
        // Background panel
        ctx.fillStyle = 'rgba(20, 20, 40, 0.95)';
        ctx.fillRect(cx - 300, cy - 180, 600, 360);
        
        if (this.matchResult.showDeath) {
            // Sport died
            ctx.strokeStyle = CONFIG.COLORS.SPECTACLE_LOW;
            ctx.lineWidth = 3;
            ctx.strokeRect(cx - 300, cy - 180, 600, 360);
            
            ctx.fillStyle = CONFIG.COLORS.SPECTACLE_LOW;
            ctx.font = 'bold 32px Segoe UI, Arial, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('THE CROWD LEFT', cx, cy - 100);
            
            ctx.font = '24px Segoe UI, Arial, sans-serif';
            ctx.fillStyle = CONFIG.COLORS.TEXT_DIM;
            ctx.fillText('The sport died. Nobody wins.', cx, cy - 50);
        } else {
            // Winner
            const winner = this.matchResult.winner;
            ctx.strokeStyle = winner.color;
            ctx.lineWidth = 3;
            ctx.strokeRect(cx - 300, cy - 180, 600, 360);
            
            ctx.fillStyle = winner.color;
            ctx.font = 'bold 32px Segoe UI, Arial, sans-serif';
            ctx.textAlign = 'center';
            
            if (winner.isHuman) {
                ctx.fillText('YOU WIN!', cx, cy - 100);
            } else {
                ctx.fillText(`BOT ${winner.id} WINS!`, cx, cy - 100);
            }
            
            ctx.font = '20px Segoe UI, Arial, sans-serif';
            ctx.fillStyle = CONFIG.COLORS.TEXT;
            ctx.fillText('You stole the spotlight and kept the show alive!', cx, cy - 50);
        }
        
        // Show all scores
        ctx.font = '16px Segoe UI, Arial, sans-serif';
        ctx.textAlign = 'left';
        this.players.forEach((player, i) => {
            const y = cy + i * 30;
            ctx.fillStyle = player.color;
            ctx.fillText(`${player.isHuman ? 'YOU' : 'BOT ' + i}:`, cx - 100, y);
            ctx.fillStyle = CONFIG.COLORS.TEXT;
            ctx.fillText(`${Math.round(player.spotlightScore)} spotlight`, cx, y);
        });
        
        // Buttons
        const btnY = cy + 120;
        
        // Play Again
        ctx.fillStyle = CONFIG.COLORS.PLAYER_COLORS[0];
        ctx.fillRect(cx - 220, btnY, 200, 50);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.strokeRect(cx - 220, btnY, 200, 50);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 18px Segoe UI, Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('PLAY AGAIN', cx - 120, btnY + 32);
        
        // Back to Title
        ctx.fillStyle = CONFIG.COLORS.PLAYER_COLORS[2];
        ctx.fillRect(cx + 20, btnY, 200, 50);
        ctx.strokeRect(cx + 20, btnY, 200, 50);
        ctx.fillStyle = '#ffffff';
        ctx.fillText('BACK TO TITLE', cx + 120, btnY + 32);
    }
}

// =============================================================================
// INITIALIZATION
// =============================================================================

window.addEventListener('load', () => {
    const canvas = document.getElementById('gameCanvas');
    window.game = new Game(canvas);
});
