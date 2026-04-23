document.addEventListener('DOMContentLoaded', () => {
    initThreeJS();
    initCursorTrail();
    initCandles();
    setupStoryUI();
});

/* -------------------------------------
   Three.js 3D Background System
------------------------------------- */
let scene, camera, renderer;
let starField, crownGroup, balloons = [], confetti = [], flyingPages = [];
let flyingDiamonds = [];
let rotatingLight, rotatingLight2, rotatingLight3;
let glowMaterial;
let clock = new THREE.Clock();

// Transition variables
let isWarping = false;
let isWarping2 = false;
let finalWorldActive = false;
const targetBgColor = new THREE.Color(0xFFE4C4); // Dawn for Ch 5
let currentAmbientLight;

function initThreeJS() {
    const container = document.getElementById('canvas-container');
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0015);
    scene.fog = new THREE.FogExp2(0x0a0015, 0.001);

    camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 2000);
    camera.position.z = 100;

    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // Lights
    currentAmbientLight = new THREE.AmbientLight(0x1a0035, 2.0);
    scene.add(currentAmbientLight);

    const dirLight = new THREE.DirectionalLight(0xFFD700, 1.0);
    dirLight.position.set(50, 100, 50);
    scene.add(dirLight);

    // 3 Orbiting Lights
    rotatingLight = new THREE.PointLight(0xB76E79, 1.5, 300); // Rose Gold
    scene.add(rotatingLight);
    rotatingLight2 = new THREE.PointLight(0xFFD700, 1.5, 300); // Gold
    scene.add(rotatingLight2);
    rotatingLight3 = new THREE.PointLight(0xE6D5F7, 1.5, 300); // Lavender
    scene.add(rotatingLight3);

    // Star Field (5000)
    const starGeo = new THREE.BufferGeometry();
    const starCount = 5000;
    const starPositions = new Float32Array(starCount * 3);
    for(let i = 0; i < starCount * 3; i++) {
        const r = 800 * Math.cbrt(Math.random());
        const theta = Math.random() * 2 * Math.PI;
        const phi = Math.acos(2 * Math.random() - 1);
        starPositions[i] = r * Math.sin(phi) * Math.cos(theta);
        starPositions[i+1] = r * Math.sin(phi) * Math.sin(theta);
        starPositions[i+2] = r * Math.cos(phi);
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({ color: 0xFFFFFF, size: 1.2, transparent: true, opacity: 0.8 });
    starField = new THREE.Points(starGeo, starMat);
    scene.add(starField);

    // Shader Glow (With uniform color for transition)
    const glowGeo = new THREE.PlaneGeometry(120, 120);
    glowMaterial = new THREE.ShaderMaterial({
        vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `uniform float time; uniform vec3 glowColor; varying vec2 vUv; void main() {
            float dist = distance(vUv, vec2(0.5));
            float pulse = sin(time * 3.0) * 0.15 + 0.85;
            float alpha = smoothstep(0.5, 0.0, dist) * pulse;
            gl_FragColor = vec4(glowColor, alpha * 0.8);
        }`,
        uniforms: { 
            time: { value: 0 },
            glowColor: { value: new THREE.Color(0xFFD700) } // Starts gold
        },
        transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
    });
    const glowMesh = new THREE.Mesh(glowGeo, glowMaterial);
    glowMesh.position.set(0, -10, -5);
    scene.add(glowMesh);

    createCrown();
    createBalloons(15);
    createConfetti(100);
    createFlyingPages(30);

    window.addEventListener('resize', onWindowResize, false);
    animate();
}

function createFlyingPages(count) {
    const geo = new THREE.PlaneGeometry(5, 7);
    const mat = new THREE.MeshStandardMaterial({ color: 0xF5DEB3, roughness: 0.8, metalness: 0.1, side: THREE.DoubleSide });

    for(let i=0; i<count; i++) {
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set((Math.random()-0.5)*200, (Math.random()-0.5)*200, (Math.random()-0.5)*150);
        mesh.rotation.set(Math.random()*Math.PI, Math.random()*Math.PI, Math.random()*Math.PI);
        mesh.userData = { vy: Math.random()*0.2+0.05, rx: (Math.random()-0.5)*0.05, ry: (Math.random()-0.5)*0.05, rz: (Math.random()-0.5)*0.05 };
        flyingPages.push(mesh);
        scene.add(mesh);
    }
}

function createCrown() {
    crownGroup = new THREE.Group();
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xFFD700, metalness: 1.0, roughness: 0.1 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(15, 15, 5, 32, 1, false), goldMat);
    crownGroup.add(base);
    const baseInner = new THREE.Mesh(new THREE.CylinderGeometry(14, 14, 5.1, 32, 1, false), goldMat);
    crownGroup.add(baseInner);

    for(let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2;
        const x = Math.cos(angle) * 14.5;
        const z = Math.sin(angle) * 14.5;

        const cone = new THREE.Mesh(new THREE.ConeGeometry(3.5, 15, 16), goldMat);
        cone.position.set(x, 7.5, z);
        cone.rotation.x = Math.sin(angle) * 0.15;
        cone.rotation.z = -Math.cos(angle) * 0.15;
        crownGroup.add(cone);

        const jewelMat = new THREE.MeshStandardMaterial({ color: [0xB76E79, 0xFFFFFF, 0x00FFFF][i%3], metalness: 0.9, roughness: 0.05 });
        const jewel = new THREE.Mesh(new THREE.SphereGeometry(1.8, 16, 16), jewelMat);
        jewel.position.set(x * 1.05, 15, z * 1.05);
        crownGroup.add(jewel);
    }
    const isMobile = window.innerWidth < 768;
    const initialY = isMobile ? 32 : 45;
    crownGroup.position.set(0, initialY, 0);
    scene.add(crownGroup);
}

function createBalloons(count) {
    const geo = new THREE.SphereGeometry(4, 32, 32);
    geo.scale(1, 1.25, 1);
    for(let i=0; i<count; i++) {
        const mat = new THREE.MeshPhongMaterial({ color: [0xB76E79, 0xE6D5F7, 0xF7E7CE][i%3], transparent: true, opacity: 0.8, shininess: 100 });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set((Math.random() - 0.5) * 160, (Math.random() - 0.5) * 200, (Math.random() - 0.5) * 100 - 30);
        mesh.userData = { vy: Math.random()*0.2+0.1, vx: Math.random()*0.03, ox: Math.random()*Math.PI*2, bx: mesh.position.x };
        balloons.push(mesh); scene.add(mesh);
    }
}

function createConfetti(count) {
    const geo = new THREE.PlaneGeometry(0.8, 1.5);
    for(let i=0; i<count; i++) {
        const mat = new THREE.MeshStandardMaterial({ color: [0xFFD700, 0xB76E79, 0xE6D5F7, 0xF7E7CE, 0xFFFFFF][i%5], metalness: 0.8, side: THREE.DoubleSide });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set((Math.random() - 0.5)*200, (Math.random() - 0.5)*200, (Math.random() - 0.5)*150);
        mesh.rotation.set(Math.random()*Math.PI, Math.random()*Math.PI, Math.random()*Math.PI);
        mesh.userData = { vy: Math.random()*0.4+0.2, rx: (Math.random()-0.5)*0.15, ry: (Math.random()-0.5)*0.15, rz: (Math.random()-0.5)*0.15 };
        confetti.push(mesh); scene.add(mesh);
    }
}

// Trigger Final World Event
function triggerFinalWorld() {
    isWarping2 = true;
    finalWorldActive = true;
    
    // Hide UI entirely
    const storyContainer = document.querySelector('.story-container');
    storyContainer.style.transition = 'opacity 2s ease, transform 2s ease';
    storyContainer.style.opacity = '0';
    storyContainer.style.transform = 'translateY(100px) translateZ(30px)';
    setTimeout(() => storyContainer.classList.add('hidden'), 2000);

    // Evolve the Name Plate
    const isMobile = window.innerWidth < 768;
    const finalScale = isMobile ? 1.05 : 1.4; // Responsive scaling
    const nameLabel = document.querySelector('.glowing-name');
    nameLabel.style.transition = 'all 3s cubic-bezier(0.25, 1, 0.5, 1)';
    nameLabel.style.transform = `rotateX(0deg) scale(${finalScale})`;
    nameLabel.style.textShadow = '0 0 20px #00ffff, 0 0 40px #00ffff, 0 0 80px #00ffff, 0 0 150px #ff00ff';
    nameLabel.style.color = '#ffffff';

    // Spawn Exploding Diamonds (Octahedrons)
    const diamondGeo = new THREE.OctahedronGeometry(4);
    const diamondMat = new THREE.MeshPhysicalMaterial({
        color: 0x00FFFF, // Cyan
        metalness: 0.9,
        roughness: 0.05,
        transmission: 0.9,
        thickness: 1.0,
        emissive: 0x002244,
        emissiveIntensity: 0.5
    });

    for(let i=0; i<100; i++) {
        const d = new THREE.Mesh(diamondGeo, diamondMat);
        d.position.set((Math.random()-0.5)*20, (Math.random()-0.5)*20, (Math.random()-0.5)*20);
        d.userData = { 
            vx: (Math.random()-0.5)*4, 
            vy: (Math.random()-0.5)*4, 
            vz: (Math.random()-0.5)*4,
            rx: Math.random()*0.2, 
            ry: Math.random()*0.2 
        };
        scene.add(d);
        flyingDiamonds.push(d);
    }
}

function animate() {
    requestAnimationFrame(animate);
    const time = clock.getElapsedTime();

    if (glowMaterial) glowMaterial.uniforms.time.value = time;

    const isMobile = window.innerWidth < 768;
    const crownBaseY = isMobile ? 32 : 45;

    // Transition 1: Ch 4 -> Ch 5
    if (isWarping && !isWarping2) {
        if (starField) { starField.rotation.y += 0.05; starField.rotation.x += 0.02; }
        flyingPages.forEach(p => {
            p.position.y += 2.0;
            p.rotation.x += 0.2; p.rotation.y += 0.2;
            if (p.position.y > 120) { p.position.y = -120; p.position.x = (Math.random() - 0.5) * 200; }
        });
        
        scene.background.lerp(targetBgColor, 0.015);
        scene.fog.color.lerp(targetBgColor, 0.015);
        currentAmbientLight.color.lerp(new THREE.Color(0xFFFAF0), 0.015);
    } 
    // Transition 2: Ch 5 -> Final Magic World
    else if (isWarping2) {
        if (starField) { starField.rotation.y += 0.005; }
        
        scene.background.lerp(new THREE.Color(0x05001A), 0.02); // Deep Space Ocean
        scene.fog.color.lerp(new THREE.Color(0x05001A), 0.02);
        currentAmbientLight.color.lerp(new THREE.Color(0x00FFFF), 0.02); // Cyan ambient
        
        if (glowMaterial) {
            glowMaterial.uniforms.glowColor.value.lerp(new THREE.Color(0x00FFFF), 0.02);
        }

        // Crown descends and scales up majestically above the name
        const finalCrownY = isMobile ? 18 : 22;
        const finalCrownScale = isMobile ? 1.0 : 1.4;
        if(crownGroup) {
            crownGroup.position.lerp(new THREE.Vector3(0, finalCrownY, 10), 0.02);
            crownGroup.scale.lerp(new THREE.Vector3(finalCrownScale, finalCrownScale, finalCrownScale), 0.02);
            crownGroup.rotation.y += 0.01;
            crownGroup.rotation.x = 0.2; // Tilt it forward
        }
    }
    // Normal State
    else {
        if (starField) { starField.rotation.y += 0.0005; starField.rotation.x += 0.0001; }
        if (crownGroup) { crownGroup.rotation.y += 0.008; crownGroup.position.y = crownBaseY + Math.sin(time * 1.5) * 2; }
        
        flyingPages.forEach(p => {
            p.position.y += p.userData.vy;
            p.rotation.x += p.userData.rx; p.rotation.y += p.userData.ry; p.rotation.z += p.userData.rz;
            if (p.position.y > 120) { p.position.y = -120; p.position.x = (Math.random() - 0.5) * 200; }
        });
    }

    // Update Diamonds in Final World
    if (finalWorldActive) {
        flyingDiamonds.forEach(d => {
            d.position.x += d.userData.vx;
            d.position.y += d.userData.vy;
            d.position.z += d.userData.vz;
            d.userData.vy += 0.01; // Magical anti-gravity curve
            d.rotation.x += d.userData.rx;
            d.rotation.y += d.userData.ry;
            if (d.position.y > 150) { 
                d.position.set((Math.random()-0.5)*200, -150, (Math.random()-0.5)*150);
                d.userData.vx = 0; d.userData.vz = 0; // stop exploding horizontally
                d.userData.vy = Math.random()*0.5 + 0.2; // normal float
            }
        });
    }

    // 3 Orbiting Lights
    if (rotatingLight) {
        rotatingLight.position.set(Math.sin(time) * 60, Math.sin(time * 0.5) * 20 + 20, Math.cos(time) * 60);
        rotatingLight2.position.set(Math.sin(time + 2) * 80, Math.cos(time * 0.8) * 30, Math.cos(time + 2) * 80);
        rotatingLight3.position.set(Math.cos(time + 4) * 50, Math.sin(time * 0.3) * 40, Math.sin(time + 4) * 50);
    }

    // Balloons & Confetti
    balloons.forEach(b => {
        b.position.y += b.userData.vy * (isWarping ? 5 : 1);
        b.position.x = b.userData.bx + Math.sin(time * b.userData.vx * 10 + b.userData.ox) * 5;
        if (b.position.y > 120) { b.position.y = -120; b.userData.bx = (Math.random() - 0.5) * 160; }
    });

    confetti.forEach(c => {
        c.position.y -= c.userData.vy * (isWarping ? 3 : 1);
        c.rotation.x += c.userData.rx; c.rotation.y += c.userData.ry; c.rotation.z += c.userData.rz;
        if (c.position.y < -120) { c.position.y = 120; c.position.x = (Math.random() - 0.5) * 200; }
    });

    renderer.render(scene, camera);
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    const canvas = document.getElementById('cursor-trail');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    
    // Re-init candles for new radius
    initCandles();
}

/* -------------------------------------
   2D Canvas Cursor Trail
------------------------------------- */
function initCursorTrail() {
    const canvas = document.getElementById('cursor-trail');
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    let particles = [];
    const glyphs = ['✨', '✦', '★', '📝', '📖'];

    // For mobile touch drag
    window.addEventListener('touchmove', (e) => {
        if(e.touches.length > 0) {
            spawnParticles(e.touches[0].clientX, e.touches[0].clientY);
        }
    }, {passive: true});

    window.addEventListener('mousemove', (e) => {
        spawnParticles(e.clientX, e.clientY);
    });

    function spawnParticles(x, y) {
        for(let i=0; i<2; i++) {
            particles.push({
                x: x,
                y: y,
                vx: (Math.random() - 0.5) * 4,
                vy: (Math.random() - 0.5) * 4 + 2,
                life: 1,
                glyph: glyphs[Math.floor(Math.random() * glyphs.length)],
                size: Math.random() * 10 + 10,
                rot: Math.random() * Math.PI * 2,
                rotSpeed: (Math.random() - 0.5) * 0.2
            });
        }
    }

    function renderTrail() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        for(let i = particles.length - 1; i >= 0; i--) {
            let p = particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.rot += p.rotSpeed;
            p.life -= 0.02;

            if(p.life <= 0) {
                particles.splice(i, 1);
            } else {
                ctx.save();
                ctx.translate(p.x, p.y);
                ctx.rotate(p.rot);
                ctx.globalAlpha = p.life;
                ctx.font = `${p.size}px Arial`;
                
                if (finalWorldActive) {
                    ctx.fillStyle = Math.random() > 0.5 ? '#00FFFF' : '#FF00FF';
                    ctx.shadowColor = '#00FFFF';
                } else {
                    ctx.fillStyle = '#FFD700';
                    ctx.shadowColor = '#FFD700';
                }
                
                ctx.shadowBlur = 10;
                ctx.fillText(p.glyph, 0, 0);
                ctx.restore();
            }
        }
        requestAnimationFrame(renderTrail);
    }
    renderTrail();
}

/* -------------------------------------
   Story & UI Logic
------------------------------------- */
const chapters = [
    {
        title: "الفصل الأول: البنت اللي بتقرأ للنجوم",
        text: "كان يا ما كان، فتاةٌ عيناها تلمعان بشغف الحكايات، تجلس كل ليلة لتروي للنجوم قصصاً، فتنصت السماء لها وتتوهج."
    },
    {
        title: "الفصل الثاني: المكتبة عند نهاية العالم",
        text: "في خيالها، بنت أميرة مكتبةً سحرية على حافة الزمن، حيث كل كتاب يخفي عالماً، وكل رف يفتح باباً لمغامرة جديدة."
    },
    {
        title: "الفصل الثالث: التنين اللي خاف من قلمها",
        text: "لم تكن بحاجة لسيف لتنتصر، فقلمها كان يخلق عوالم ويروض وحوشاً، حتى التنين الأعظم انحنى أمام إبداع حروفها."
    },
    {
        title: "الفصل الرابع: الليلة اللي القمر طلب منها قصة",
        text: "وفي ليلة هادئة، نزل القمر من مداره ليجلس بجوار شباكها، هامساً: يا أميرة، احكي لي قصة لأضيء بها الكون."
    },
    {
        title: "الفصل الخامس: أميرة كل القصص",
        text: "واليوم نطوي صفحة عام مضى، لنبدأ فصلاً جديداً من روايتك الأجمل. كل عام وأنتِ البطلة، كل عام وأنتِ أميرة كل القصص! ✨"
    }
];

let currentChapter = 0;
let isTyping = false;
let typeTimeout;

function setupStoryUI() {
    const openBtn = document.getElementById('open-book-btn');
    const introScreen = document.getElementById('intro-screen');
    const mainScene = document.getElementById('main-scene');
    const nextBtn = document.getElementById('next-btn');

    openBtn.addEventListener('click', () => {
        introScreen.classList.add('fade-out');
        setTimeout(() => {
            introScreen.classList.add('hidden');
            mainScene.classList.remove('hidden');
            void mainScene.offsetWidth; 
            mainScene.classList.add('visible');
            
            setTimeout(() => playChapter(currentChapter), 1500);
        }, 1500);
    });

    nextBtn.addEventListener('click', () => {
        if(isTyping) return;
        currentChapter++;
        if(currentChapter < chapters.length) {
            playChapter(currentChapter);
        }
    });
}

function playChapter(index) {
    const titleEl = document.getElementById('chapter-title');
    const textEl = document.getElementById('chapter-text');
    const nextBtn = document.getElementById('next-btn');
    
    // Transition 1: After Ch 4 -> Ch 5
    if (index === 4) {
        titleEl.innerHTML = ''; textEl.innerHTML = '';
        nextBtn.classList.add('hidden');
        
        const glass = document.querySelector('.glass-panel');
        glass.style.transition = 'opacity 1s ease';
        glass.style.opacity = '0';
        
        isWarping = true;
        
        setTimeout(() => {
            isWarping = false; 
            glass.style.opacity = '1'; 
            
            isTyping = true;
            typeText(titleEl, chapters[index].title, 50, () => {
                setTimeout(() => {
                    typeText(textEl, chapters[index].text, 35, () => {
                        isTyping = false;
                        nextBtn.classList.remove('hidden');
                        
                        nextBtn.innerText = 'اكتشفي مملكتك 🏰✨';
                        nextBtn.onclick = () => {
                            triggerFinalWorld(); 
                        };
                    });
                }, 500);
            });
            
        }, 3500);
        
        return; 
    }

    // Normal execution for chapters 1-4
    titleEl.innerHTML = '';
    textEl.innerHTML = '';
    nextBtn.classList.add('hidden');
    isTyping = true;
    
    const chapter = chapters[index];
    
    typeText(titleEl, chapter.title, 50, () => {
        setTimeout(() => {
            typeText(textEl, chapter.text, 35, () => {
                isTyping = false;
                nextBtn.classList.remove('hidden');
            });
        }, 500);
    });
}

function typeText(element, text, speed, callback) {
    let i = 0;
    element.innerHTML = '<span class="typewriter-cursor"></span>';
    
    function typeChar() {
        if (i < text.length) {
            const char = text.charAt(i);
            element.innerHTML = element.innerHTML.replace('<span class="typewriter-cursor"></span>', char + '<span class="typewriter-cursor"></span>');
            i++;
            typeTimeout = setTimeout(typeChar, speed);
        } else {
            element.innerHTML = element.innerHTML.replace('<span class="typewriter-cursor"></span>', '');
            if(callback) callback();
        }
    }
    typeChar();
}

function initCandles() {
    const ring = document.getElementById('candles-ring');
    if(!ring) return;
    ring.innerHTML = ''; 
    const numCandles = 12;
    
    let radius = 320;
    if(window.innerWidth < 480) radius = 100;
    else if(window.innerWidth < 768) radius = 140;
    
    for(let j = 0; j < numCandles; j++) {
        const angle = (j / numCandles) * Math.PI * 2;
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius;
        
        const candle = document.createElement('div');
        candle.className = 'candle';
        candle.style.left = `calc(50% + ${x}px - 5px)`;
        candle.style.top = `calc(50% + ${y}px - 15px)`;
        
        const flame = document.createElement('div');
        flame.className = 'flame';
        flame.style.animationDelay = `${Math.random()}s`;
        
        candle.appendChild(flame);
        ring.appendChild(candle);
    }
}
