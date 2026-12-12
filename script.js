(() => {
  const canvas = document.getElementById('bubble-canvas');
  const ctx = canvas.getContext('2d');
  const helloText = document.getElementById('hello-text');

  const PALETTE = [
    { h: 330, s: 95, l: 70 }, // vibrant pink
    { h: 280, s: 90, l: 72 }, // electric violet
    { h: 195, s: 95, l: 65 }, // bright cyan
    { h: 155, s: 88, l: 64 }, // mint green
    { h: 45, s: 98, l: 66 },  // sunny gold
    { h: 14, s: 95, l: 68 },  // coral orange
  ];

  const MAX_BUBBLES = 220;
  const bubbles = [];

  function drawPolygon(points, fillStyle) {
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) {
      ctx.lineTo(points[i][0], points[i][1]);
    }
    ctx.closePath();
    ctx.fillStyle = fillStyle;
    ctx.fill();
  }

  const COIN_TYPES = [
    {
      name: 'bitcoin',
      chance: 0.1,
      stops: [
        [0, 'hsla(42, 100%, 78%, 0.95)'],
        [0.55, 'hsla(33, 95%, 54%, 0.88)'],
        [1, 'hsla(24, 92%, 44%, 0.95)'],
      ],
      rim: 'hsla(42, 100%, 76%, 0.9)',
      drawSymbol(radius) {
        ctx.font = `700 ${Math.round(radius * 1.15)}px system-ui, -apple-system, "Segoe UI", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
        ctx.shadowColor = 'rgba(120, 50, 0, 0.45)';
        ctx.shadowBlur = 4;
        ctx.fillText('₿', 0, radius * 0.04);
      },
    },
    {
      name: 'ethereum',
      chance: 0.1,
      stops: [
        [0, 'hsla(232, 100%, 86%, 0.95)'],
        [0.55, 'hsla(228, 78%, 62%, 0.88)'],
        [1, 'hsla(238, 66%, 44%, 0.95)'],
      ],
      rim: 'hsla(230, 100%, 85%, 0.9)',
      drawSymbol(radius) {
        const s = radius * 0.62;
        const w = s * 0.62;
        ctx.shadowColor = 'rgba(25, 30, 90, 0.45)';
        ctx.shadowBlur = 4;
        drawPolygon([[0, -s], [-w, s * 0.08], [0, s * 0.34]], 'rgba(255, 255, 255, 0.96)');
        drawPolygon([[0, -s], [w, s * 0.08], [0, s * 0.34]], 'rgba(220, 228, 255, 0.78)');
        drawPolygon([[-w, s * 0.22], [0, s * 0.48], [0, s]], 'rgba(255, 255, 255, 0.92)');
        drawPolygon([[w, s * 0.22], [0, s * 0.48], [0, s]], 'rgba(210, 220, 255, 0.72)');
      },
    },
    {
      name: 'solana',
      chance: 0.1,
      stops: [
        [0, 'hsla(170, 92%, 62%, 0.92)'],
        [0.5, 'hsla(258, 76%, 44%, 0.92)'],
        [1, 'hsla(265, 78%, 22%, 0.96)'],
      ],
      rim: 'hsla(164, 100%, 70%, 0.9)',
      drawSymbol(radius) {
        const w = radius * 0.44;
        const h = radius * 0.15;
        const gap = radius * 0.29;
        const skew = radius * 0.14;
        const grad = ctx.createLinearGradient(-w, gap, w, -gap);
        grad.addColorStop(0, '#00ffa3');
        grad.addColorStop(0.5, '#03e1ff');
        grad.addColorStop(1, '#f0a6ff');
        ctx.shadowColor = 'rgba(10, 10, 30, 0.55)';
        ctx.shadowBlur = 4;

        const bars = [
          { y: -gap, dir: 1 },
          { y: 0, dir: -1 },
          { y: gap, dir: 1 },
        ];
        for (const bar of bars) {
          const k = skew * bar.dir;
          const top = bar.y - h / 2;
          const bot = bar.y + h / 2;
          drawPolygon(
            [[-w + k, top], [w + k, top], [w - k, bot], [-w - k, bot]],
            grad
          );
        }
      },
    },
  ];

  function pickCoinType() {
    let roll = Math.random();
    for (const coin of COIN_TYPES) {
      if (roll < coin.chance) return coin;
      roll -= coin.chance;
    }
    return null;
  }

  let width = window.innerWidth;
  let height = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let lastPointer = null;
  let isHoveringText = false;

  function resizeCanvas() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function randomBetween(min, max) {
    return min + Math.random() * (max - min);
  }

  function createBubble(x, y, boost = 1) {
    const coin = pickCoinType();
    const color = PALETTE[Math.floor(Math.random() * PALETTE.length)];
    const angle = randomBetween(0, Math.PI * 2);
    const speed = randomBetween(0.8, 3.2) * boost;

    return {
      x: x + randomBetween(-10, 10),
      y: y + randomBetween(-10, 10),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - randomBetween(0.5, 1.8),
      targetRadius: coin
        ? randomBetween(16, 34) * (boost > 1 ? 1.1 : 1)
        : randomBetween(8, 32) * (boost > 1 ? 1.1 : 1),
      radius: 1,
      hue: color.h + randomBetween(-10, 10),
      sat: color.s,
      light: color.l,
      alpha: coin ? randomBetween(0.85, 1) : randomBetween(0.65, 0.95),
      age: 0,
      life: randomBetween(55, 115),
      wobblePhase: randomBetween(0, Math.PI * 2),
      wobbleSpeed: randomBetween(0.05, 0.12),
      wobbleAmp: randomBetween(0.25, 0.85),
      coin,
      tilt: coin ? randomBetween(-0.22, 0.22) : 0,
    };
  }

  function spawnAround(x, y, count, boost = 1) {
    for (let i = 0; i < count; i++) {
      if (bubbles.length >= MAX_BUBBLES) {
        bubbles.shift();
      }
      bubbles.push(createBubble(x, y, boost));
    }
  }

  function spawnAroundTextEdge(count) {
    const rect = helloText.getBoundingClientRect();
    for (let i = 0; i < count; i++) {
      const rx = randomBetween(rect.left + 12, rect.right - 12);
      const ry = randomBetween(rect.top + 12, rect.bottom - 12);
      if (bubbles.length >= MAX_BUBBLES) {
        bubbles.shift();
      }
      bubbles.push(createBubble(rx, ry, 1.15));
    }
  }

  function drawBubble(b) {
    const lifeProgress = b.age / b.life;
    const opacity = b.alpha * (1 - lifeProgress * lifeProgress);
    if (opacity <= 0.01 || b.radius <= 0.5) return;

    ctx.save();
    ctx.globalAlpha = opacity;

    // Iridescent body gradient (coin fill for special crypto bubbles)
    const grad = ctx.createRadialGradient(
      b.x - b.radius * 0.3,
      b.y - b.radius * 0.3,
      b.radius * 0.08,
      b.x,
      b.y,
      b.radius
    );
    if (b.coin) {
      for (const [offset, stopColor] of b.coin.stops) {
        grad.addColorStop(offset, stopColor);
      }
    } else {
      grad.addColorStop(0, `hsla(${b.hue}, ${b.sat}%, 95%, 0.45)`);
      grad.addColorStop(0.55, `hsla(${b.hue}, ${b.sat}%, ${b.light}%, 0.25)`);
      grad.addColorStop(0.88, `hsla(${(b.hue + 35) % 360}, ${b.sat}%, ${b.light}%, 0.55)`);
      grad.addColorStop(1, `hsla(${b.hue}, ${b.sat}%, 85%, 0.85)`);
    }

    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();

    // Rim highlight
    ctx.lineWidth = Math.max(1, b.radius * 0.06);
    ctx.strokeStyle = b.coin
      ? b.coin.rim
      : `hsla(${b.hue}, 100%, 88%, 0.65)`;
    ctx.stroke();

    // Centered crypto coin emblem
    if (b.coin && b.radius > 6) {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.tilt);
      b.coin.drawSymbol(b.radius);
      ctx.restore();
    }

    // Specular shine spot
    ctx.beginPath();
    ctx.arc(
      b.x - b.radius * 0.34,
      b.y - b.radius * 0.34,
      Math.max(1.5, b.radius * 0.2),
      0,
      Math.PI * 2
    );
    ctx.fillStyle = b.coin ? 'rgba(255, 255, 255, 0.45)' : 'rgba(255, 255, 255, 0.78)';
    ctx.fill();

    ctx.restore();
  }

  function animate() {
    ctx.clearRect(0, 0, width, height);

    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i];
      b.age += 1;

      if (b.age >= b.life) {
        bubbles.splice(i, 1);
        continue;
      }

      // Pop-in radius growth during first 12 frames
      const growT = Math.min(1, b.age / 12);
      const easeOut = 1 - Math.pow(1 - growT, 3);
      b.radius = b.targetRadius * easeOut;

      // Buoyant drift + gentle wobble + air drag
      b.wobblePhase += b.wobbleSpeed;
      b.vx *= 0.975;
      b.vy = b.vy * 0.98 - 0.035;
      b.x += b.vx + Math.sin(b.wobblePhase) * b.wobbleAmp;
      b.y += b.vy;

      drawBubble(b);
    }

    requestAnimationFrame(animate);
  }

  function handlePointerMove(e) {
    const x = e.clientX;
    const y = e.clientY;

    let dist = 12;
    if (lastPointer) {
      dist = Math.hypot(x - lastPointer.x, y - lastPointer.y);
    }
    lastPointer = { x, y };

    // Only spawn proportional to movement speed so stationary jitter doesn't flood
    if (dist < 2) return;

    const overText = e.target === helloText || helloText.contains(e.target);
    if (overText) {
      const count = Math.min(8, Math.max(3, Math.floor(dist / 6)));
      spawnAround(x, y, count, 1.35);
      // Add extra lively bubbles around the text itself
      if (Math.random() < 0.45) {
        spawnAroundTextEdge(2);
      }
    } else {
      const count = Math.min(4, Math.max(1, Math.floor(dist / 12)));
      spawnAround(x, y, count, 0.9);
    }
  }

  helloText.addEventListener('pointerenter', (e) => {
    isHoveringText = true;
    helloText.classList.add('is-active');
    spawnAround(e.clientX, e.clientY, 10, 1.4);
    spawnAroundTextEdge(8);
  });

  helloText.addEventListener('pointerleave', () => {
    isHoveringText = false;
    helloText.classList.remove('is-active');
  });

  window.addEventListener('pointermove', handlePointerMove, { passive: true });
  window.addEventListener('pointerdown', (e) => {
    const boost = isHoveringText ? 1.6 : 1.2;
    spawnAround(e.clientX, e.clientY, 14, boost);
  });
  window.addEventListener('resize', resizeCanvas);

  resizeCanvas();
  requestAnimationFrame(animate);
})();
