(function(){
  const root = document.documentElement;
  const toggle = document.getElementById('toggle-dark');
  const saved = localStorage.getItem('theme');
  if (saved === 'dark') root.classList.add('dark');
  toggle?.addEventListener('click', ()=>{
    root.classList.toggle('dark');
    localStorage.setItem('theme', root.classList.contains('dark') ? 'dark' : 'light');
  });

  // Particles on canvas
  const canvas = document.getElementById('particles');
  if (canvas){
    const ctx = canvas.getContext('2d');
    function resize(){
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * devicePixelRatio;
      canvas.height = rect.height * devicePixelRatio;
      ctx.scale(devicePixelRatio, devicePixelRatio);
    }
    resize();
    window.addEventListener('resize', resize);

    let particles = [];
    const MAX = 120;
    function addParticle(x,y){
      particles.push({ x, y, vx:(Math.random()-.5)*1.2, vy:(Math.random()-.5)*1.2, life: 120 + Math.random()*60 });
      if (particles.length > MAX) particles.shift();
    }
    canvas.addEventListener('mousemove', (e)=>{
      const rect = canvas.getBoundingClientRect();
      addParticle(e.clientX-rect.left, e.clientY-rect.top);
      addParticle(e.clientX-rect.left+4, e.clientY-rect.top+2);
    });

    function step(){
      const w = canvas.clientWidth, h = canvas.clientHeight;
      const primary = getComputedStyle(document.documentElement).getPropertyValue('--primary').trim() || '#4f86ff';
      ctx.clearRect(0,0,w,h);
      // draw links
      for (let i=0;i<particles.length;i++){
        const a = particles[i];
        for (let j=i+1;j<particles.length;j++){
          const b = particles[j];
          const dx=a.x-b.x, dy=a.y-b.y; const d=Math.hypot(dx,dy);
          if (d<80){
            ctx.strokeStyle = primary;
            ctx.globalAlpha = 1 - d/80;
            ctx.beginPath(); ctx.moveTo(a.x,a.y); ctx.lineTo(b.x,b.y); ctx.stroke(); ctx.globalAlpha=1;
          }
        }
      }
      // draw particles
      particles.forEach(p=>{
        p.x+=p.vx; p.y+=p.vy; p.life-=1;
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life/180));
        ctx.beginPath(); ctx.arc(p.x,p.y,2.2,0,Math.PI*2); ctx.fill(); ctx.globalAlpha=1;
      });
      particles = particles.filter(p=>p.life>0 && p.x>-10 && p.y>-10 && p.x<canvas.clientWidth+10 && p.y<canvas.clientHeight+10);
      requestAnimationFrame(step);
    }
    step();

    document.getElementById('clearParticles')?.addEventListener('click', ()=>{ particles=[]; });
  }

  // Controls: colors & speed
  const c1 = document.getElementById('c1');
  const c2 = document.getElementById('c2');
  const c3 = document.getElementById('c3');
  const primaryColor = document.getElementById('primaryColor');
  const speed = document.getElementById('speed');
  function setVar(name, value){ document.documentElement.style.setProperty(name, value); }
  c1?.addEventListener('input', (e)=> setVar('--ani-c1', e.target.value));
  c2?.addEventListener('input', (e)=> setVar('--ani-c2', e.target.value));
  c3?.addEventListener('input', (e)=> setVar('--ani-c3', e.target.value));
  primaryColor?.addEventListener('input', (e)=> setVar('--primary', e.target.value));
  speed?.addEventListener('input', (e)=> setVar('--ani-speed', `${e.target.value}s`));

  // Tilt effect
  const tilt = document.getElementById('tiltCard');
  if (tilt){
    const maxTilt = 10; // deg
    tilt.addEventListener('mousemove', (e)=>{
      const r = tilt.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width; // 0..1
      const py = (e.clientY - r.top) / r.height;
      const rx = (py - .5) * -2 * maxTilt;
      const ry = (px - .5) * 2 * maxTilt;
      tilt.style.transform = `perspective(800px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
      tilt.style.boxShadow = `${-ry*1.2}px ${rx*1.2}px 24px rgba(0,0,0,.2)`;
    });
    tilt.addEventListener('mouseleave', ()=>{
      tilt.style.transform = 'perspective(800px) rotateX(0) rotateY(0)';
      tilt.style.boxShadow = '';
    });
  }

  // Confetti (simple canvas overlay)
  const confettiBtn = document.getElementById('confettiBtn');
  confettiBtn?.addEventListener('click', ()=>{
    const overlay = document.createElement('canvas');
    overlay.style.position = 'fixed';
    overlay.style.inset = '0';
    overlay.style.pointerEvents = 'none';
    overlay.width = innerWidth * devicePixelRatio;
    overlay.height = innerHeight * devicePixelRatio;
    const ctx = overlay.getContext('2d');
    ctx.scale(devicePixelRatio, devicePixelRatio);
    document.body.appendChild(overlay);

    const colors = [getVar('--ani-c1'), getVar('--ani-c2'), getVar('--ani-c3'), getVar('--primary')].map(c=>c.trim()||'#fff');
    const pieces = new Array(180).fill(0).map(()=>({
      x: Math.random()*innerWidth,
      y: -20 - Math.random()*innerHeight*0.3,
      w: 6+Math.random()*8,
      h: 8+Math.random()*10,
      r: Math.random()*360,
      rv: -6+Math.random()*12,
      vy: 2+Math.random()*4,
      vx: -1+Math.random()*2,
      color: colors[Math.floor(Math.random()*colors.length)]
    }));

    let t = 0; const duration = 2200;
    function loop(ts){
      if (!t) t = ts; const elapsed = ts - t;
      ctx.clearRect(0,0,innerWidth,innerHeight);
      pieces.forEach(p=>{
        p.x += p.vx; p.y += p.vy; p.r += p.rv; p.vy += 0.03;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.r * Math.PI/180);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w/2,-p.h/2,p.w,p.h);
        ctx.restore();
      });
      if (elapsed < duration){
        requestAnimationFrame(loop);
      } else {
        overlay.remove();
      }
    }
    requestAnimationFrame(loop);
  });

// Reveal effect
const revealBtn = document.getElementById('revealBtn');
const revealEl = document.getElementById('reveal');
revealBtn?.addEventListener('click', ()=>{
  if (!revealEl) return;
  revealEl.style.opacity = '1';
  revealEl.style.transform = 'translateY(0)';
});

})();
