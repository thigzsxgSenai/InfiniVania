
(() => {
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const W = canvas.width;
const H = canvas.height;
const keys = {};

const ui = {
  lives: document.getElementById('lives'),
  souls: document.getElementById('souls'),
  stage: document.getElementById('stage'),
  start: document.getElementById('startScreen'),
  end: document.getElementById('endScreen'),
  endTitle: document.getElementById('endTitle'),
  endText: document.getElementById('endText'),
  toast: document.getElementById('toast')
};

let running = false;
let last = 0;
let camera = 0;
let souls = 0;
let stage = 1;
let levelWidth = 2600;

let platforms = [];
let enemies = [];
let pickups = [];
let particles = [];
let exitX = 0;

const player = {
  x: 70,
  y: 300,
  w: 30,
  h: 43,
  vx: 0,
  vy: 0,
  ground: false,
  face: 1,
  hp: 3,
  inv: 0,
  attack: 0
};

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function makeLevel() {
  platforms = [
    { x: 0, y: 470, w: levelWidth, h: 70 }
  ];

  const ledges = [
    [240, 390, 150],
    [470, 330, 130],
    [680, 400, 170],
    [930, 345, 160],
    [1190, 390, 180],
    [1440, 320, 150],
    [1690, 390, 170],
    [1950, 335, 160],
    [2200, 390, 170]
  ];

  ledges.forEach(([x, y, w]) => {
    platforms.push({ x, y, w, h: 18 });
  });

  enemies = [];
  pickups = [];

  for (let i = 0; i < 9; i++) {
    let x = 300 + i * 250 + (i % 2) * 45;

    enemies.push({
      x,
      y: 425,
      w: 30,
      h: 35,
      vx: i % 2 ? 1.1 : -1.1,
      alive: true,
      hit: 0
    });
  }

  for (let i = 0; i < 18; i++) {
    pickups.push({
      x: 180 + i * 130,
      y: i % 3 === 0 ? 300 : 410,
      r: 8,
      taken: false
    });
  }

  exitX = levelWidth - 110;
}

function reset() {
  souls = 0;
  stage = 1;
  levelWidth = 2600;

  player.x = 70;
  player.y = 300;
  player.vx = 0;
  player.vy = 0;
  player.hp = 3;
  player.inv = 0;
  player.attack = 0;

  camera = 0;

  makeLevel();
  sync();
}

function sync() {
  ui.lives.textContent = player.hp;
  ui.souls.textContent = souls;
  ui.stage.textContent = String(stage).padStart(2, '0');
}

function toast(msg) {
  ui.toast.textContent = msg;
  ui.toast.classList.add('show');

  setTimeout(() => {
    ui.toast.classList.remove('show');
  }, 1300);
}

function rect(x, y, w, h, c) {
  ctx.fillStyle = c;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

function drawBackground() {
  const g = ctx.createLinearGradient(0, 0, 0, H);

  g.addColorStop(0, '#11172b');
  g.addColorStop(.65, '#282039');
  g.addColorStop(1, '#090c18');

  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Lua
  ctx.fillStyle = '#d5c5a0';
  ctx.globalAlpha = .12;

  ctx.beginPath();
  ctx.arc(770, 105, 54, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalAlpha = 1;

  // Castelo ao fundo
  for (let layer = 0; layer < 3; layer++) {
    let speed = .16 + layer * .13;
    let off = -(camera * speed) % 420;

    ctx.fillStyle = [
      '#17182a',
      '#131626',
      '#101321'
    ][layer];

    for (let x = off - 420; x < W + 420; x += 420) {
      let base = 390 + layer * 28;

      ctx.fillRect(x, base - 95, 90, 180);
      ctx.fillRect(x + 18, base - 155, 54, 70);

      ctx.beginPath();
      ctx.moveTo(x + 18, base - 155);
      ctx.lineTo(x + 45, base - 205);
      ctx.lineTo(x + 72, base - 155);
      ctx.fill();

      ctx.fillRect(x + 115, base - 65, 170, 160);
      ctx.fillRect(x + 145, base - 125, 110, 65);

      ctx.beginPath();
      ctx.moveTo(x + 145, base - 125);
      ctx.lineTo(x + 200, base - 180);
      ctx.lineTo(x + 255, base - 125);
      ctx.fill();
    }
  }

  // Estrelas
  for (let i = 0; i < 55; i++) {
    let x = (i * 173 - camera * .08) % W;

    if (x < 0) x += W;

    rect(x, (i * 71) % 260, 2, 2, '#b7a9a0');
  }
}

function drawWorld() {
  ctx.save();
  ctx.translate(-camera, 0);

  // Plataformas
  platforms.forEach(p => {
    rect(p.x, p.y, p.w, p.h, '#353247');
    rect(p.x, p.y, p.w, 5, '#9a7650');

    for (let x = p.x + 10; x < p.x + p.w; x += 34) {
      rect(x, p.y + 8, 2, 8, '#55465a');
    }
  });

  // Velas
  for (let x = 150; x < levelWidth; x += 360) {
    rect(x, 438, 8, 32, '#a88a68');
    rect(x + 2, 428, 4, 12, '#f0b85e');

    ctx.fillStyle = '#f0a84e66';
    ctx.beginPath();
    ctx.arc(x + 4, 432, 13, 0, Math.PI * 2);
    ctx.fill();
  }

  // Almas
  pickups.forEach(p => {
    if (!p.taken) {
      ctx.fillStyle = '#9ce5e8';
      ctx.shadowColor = '#72d8e8';
      ctx.shadowBlur = 13;

      ctx.beginPath();
      ctx.moveTo(p.x, p.y - 9);
      ctx.lineTo(p.x + 7, p.y);
      ctx.lineTo(p.x, p.y + 9);
      ctx.lineTo(p.x - 7, p.y);
      ctx.fill();

      ctx.shadowBlur = 0;
    }
  });

  // Inimigos
  enemies.forEach(e => {
    if (!e.alive) return;

    rect(e.x, e.y + 8, e.w, e.h - 8, '#572e48');
    rect(e.x + 5, e.y, e.w - 10, 14, '#8c4560');

    rect(e.x + 7, e.y + 15, 5, 5, '#ffcc75');
    rect(e.x + 19, e.y + 15, 5, 5, '#ffcc75');

    rect(e.x + 4, e.y + e.h - 3, 8, 8, '#211b2e');
    rect(e.x + 20, e.y + e.h - 3, 8, 8, '#211b2e');
  });

  // Portal
  ctx.fillStyle = '#e4b75b';
  ctx.shadowColor = '#e4b75b';
  ctx.shadowBlur = 18;

  ctx.beginPath();
  ctx.ellipse(exitX, 410, 25, 58, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.fillStyle = '#21182c';

  ctx.beginPath();
  ctx.ellipse(exitX, 410, 16, 48, 0, 0, Math.PI * 2);
  ctx.fill();

  // Personagem
  const x = player.x;
  const y = player.y;

  rect(x + 7, y + 5, 17, 17, '#e0c6a2');
  rect(x + 5, y + 2, 20, 9, '#201d2c');
  rect(x + 4, y + 20, 22, 18, '#343d58');
  rect(x + 2, y + 23, 8, 15, '#9c3f50');

  rect(x + 8, y + 37, 7, 7, '#171824');
  rect(x + 19, y + 37, 7, 7, '#171824');

  rect(
    x + player.face * 25,
    y + 24,
    player.face === 1 ? 18 : -18,
    4,
    '#c7c5d0'
  );

  // Efeito de ataque
  if (player.attack > 0) {
    ctx.strokeStyle = '#e8d8a6';
    ctx.lineWidth = 4;

    ctx.beginPath();
    ctx.arc(
      x + 15 + player.face * 22,
      y + 24,
      25,
      -.9,
      .9
    );

    ctx.stroke();
  }

  ctx.restore();
}

function draw() {
  drawBackground();
  drawWorld();

  // Vinheta
  const vg = ctx.createRadialGradient(
    W / 2, H / 2, 120,
    W / 2, H / 2, 600
  );

  vg.addColorStop(0, '#0000');
  vg.addColorStop(1, '#0009');

  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = '#d7c6a3';
  ctx.font = '12px Cinzel, serif';
  ctx.fillText('RUÍNAS DO CREPÚSCULO', 22, 28);
}

function collide(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

function update(dt) {
  const speed = 245;
  const gravity = 1450;

  // Movimentação
  if (keys.ArrowLeft || keys.a) {
    player.vx = -speed;
    player.face = -1;
  } else if (keys.ArrowRight || keys.d) {
    player.vx = speed;
    player.face = 1;
  } else {
    player.vx *= .78;
  }

  // Pulo
  if (
    (keys.Space || keys.ArrowUp || keys.w) &&
    player.ground
  ) {
    player.vy = -590;
    player.ground = false;
  }

  // Ataque
  if ((keys.x || keys.X) && player.attack <= 0) {
    player.attack = .22;

    enemies.forEach(e => {
      if (
        e.alive &&
        Math.abs(
          (e.x + e.w / 2) -
          (player.x + player.w / 2 + player.face * 27)
        ) < 48 &&
        Math.abs(e.y - player.y) < 55
      ) {
        e.alive = false;
        souls += 5;
        sync();
      }
    });
  }

  player.attack = Math.max(0, player.attack - dt);
  player.inv = Math.max(0, player.inv - dt);

  // Física
  player.vy += gravity * dt;
  player.x += player.vx * dt;
  player.y += player.vy * dt;

  player.x = clamp(player.x, 0, levelWidth - player.w);

  player.ground = false;

  // Colisão com plataformas
  platforms.forEach(p => {
    if (
      player.x + player.w > p.x &&
      player.x < p.x + p.w &&
      player.y + player.h >= p.y &&
      player.y + player.h <= p.y + Math.max(20, player.vy * dt + 10) &&
      player.vy >= 0
    ) {
      player.y = p.y - player.h;
      player.vy = 0;
      player.ground = true;
    }
  });

  // Inimigos
  enemies.forEach(e => {
    if (!e.alive) return;

    e.x += e.vx * 60 * dt;

    if (e.x < 80 || e.x > levelWidth - 150) {
      e.vx *= -1;
    }

    if (collide(player, e) && player.inv <= 0) {
      player.hp--;
      player.inv = 1.3;
      player.vy = -300;

      sync();

      if (player.hp <= 0) {
        finish(false);
      }
    }
  });

  // Coleta de almas
  pickups.forEach(p => {
    if (
      !p.taken &&
      Math.abs(player.x + 15 - p.x) < 22 &&
      Math.abs(player.y + 20 - p.y) < 35
    ) {
      p.taken = true;
      souls++;
      sync();
    }
  });

  // Queda
  if (player.y > H + 100) {
    player.hp--;
    player.x = Math.max(50, player.x - 160);
    player.y = 250;
    player.vy = 0;
    player.inv = 1.5;

    sync();

    if (player.hp <= 0) {
      finish(false);
    }
  }

  // Próxima fase
  if (player.x > exitX - 25) {
    stage++;
    levelWidth += 500;

    player.x = 65;
    camera = 0;

    makeLevel();
    sync();

    toast(
      'PORTAL ATRAVESSADO · FASE ' +
      String(stage).padStart(2, '0')
    );
  }

  // Câmera
  camera = clamp(
    player.x - W * .38,
    0,
    levelWidth - W
  );
}

function finish(win) {
  running = false;

  ui.end.classList.remove('hidden');

  ui.endTitle.textContent = win
    ? 'VITÓRIA'
    : 'FIM DE JOGO';

  ui.endText.textContent = win
    ? 'Você atravessou as sombras!'
    : 'As sombras venceram desta vez. Almas coletadas: ' + souls;
}

function loop(t) {
  if (!running) return;

  let dt = Math.min((t - last) / 1000, .033);
  last = t;

  update(dt);
  draw();

  if (running) {
    requestAnimationFrame(loop);
  }
}

// Iniciar e reiniciar
function start() {
  reset();

  ui.start.classList.add('hidden');
  ui.end.classList.add('hidden');

  running = true;
  last = performance.now();

  requestAnimationFrame(loop);
}

document.getElementById('startBtn')
  .addEventListener('click', start);

document.getElementById('restartBtn')
  .addEventListener('click', start);

// Controles
window.addEventListener('keydown', e => {
  if (
    ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'Space']
    .includes(e.code)
  ) {
    e.preventDefault();
  }

  keys[e.key] = true;

  if (e.code === 'Space') {
    keys.Space = true;
  }
});

window.addEventListener('keyup', e => {
  keys[e.key] = false;

  if (e.code === 'Space') {
    keys.Space = false;
  }
});

// Inicialização
makeLevel();
draw();

})();
