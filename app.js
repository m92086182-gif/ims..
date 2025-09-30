(function(){
  const root = document.documentElement;
  const toggle = document.getElementById('toggle-dark');
  const bell = document.getElementById('notif-bell');
  const panel = document.getElementById('notif-panel');
  const closeNotif = document.getElementById('close-notif');
  const notifList = document.getElementById('notif-list');
  const notifCount = document.getElementById('notif-count');

  // Dark mode
  const saved = localStorage.getItem('theme');
  if (saved === 'dark') root.classList.add('dark');
  toggle.addEventListener('click', ()=>{
    root.classList.toggle('dark');
    localStorage.setItem('theme', root.classList.contains('dark') ? 'dark' : 'light');
  });

  // Notifications
  let lastTs = 0;
  let nativeAllowed = (typeof Notification !== 'undefined' && Notification.permission === 'granted');
  // If previously granted, remember
  if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
    localStorage.setItem('nativeNotifs', 'on');
  }
  if (localStorage.getItem('nativeNotifs') === 'on' && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
    nativeAllowed = true;
  }
  async function poll() {
    try {
      const res = await fetch(`/api/notifications?since=${lastTs}`);
      const items = await res.json();
      if (Array.isArray(items) && items.length) {
        items.forEach(n => {
          const li = document.createElement('li');
          const date = new Date(n.createdAt).toLocaleString('ar');
          li.textContent = `${n.message} — ${date}`;
          notifList.prepend(li);
          lastTs = Math.max(lastTs, n.createdAt);
          // Native notification
          if (nativeAllowed && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
            try { new Notification('IMSSMS', { body: n.message }); } catch(_){}
          }
        });
        // update badge
        const count = Number(notifCount.textContent || '0') + items.length;
        notifCount.textContent = String(count);
      }
    } catch (e) {
      // ignore
    }
  }
  setInterval(poll, 4000);
  bell.addEventListener('click', async ()=>{
    // Ask for permission when user clicks the bell
    if (typeof Notification !== 'undefined' && Notification.permission !== 'granted') {
      try {
        const perm = await Notification.requestPermission();
        if (perm === 'granted') {
          nativeAllowed = true;
          localStorage.setItem('nativeNotifs', 'on');
          try { new Notification('IMSSMS', { body: 'تم تفعيل إشعارات المتصفح' }); } catch(_){}
        }
      } catch(_){}
    } else if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      nativeAllowed = true;
      localStorage.setItem('nativeNotifs', 'on');
    }
    panel.classList.toggle('hidden');
    if (!panel.classList.contains('hidden')) notifCount.textContent = '0';
  });
  closeNotif.addEventListener('click', ()=>{
    panel.classList.add('hidden');
  });

  // Populate countries
  async function loadCountries(){
    const sel = document.getElementById('country');
    sel.innerHTML = '';
    const res = await fetch('/api/countries');
    const countries = await res.json();
    countries.forEach(c => {
      const opt = document.createElement('option');
      opt.value = c.code;
      const flag = flagEmoji(c.code);
      opt.textContent = `${flag} ${c.name}`;
      opt.dataset.ranges = JSON.stringify(c.ranges||[]);
      sel.appendChild(opt);
    });
    updateRangePlaceholder();
    sel.addEventListener('change', updateRangePlaceholder);
  }

  function updateRangePlaceholder(){
    const sel = document.getElementById('country');
    const input = document.getElementById('range');
    const opt = sel.options[sel.selectedIndex];
    try{
      const ranges = JSON.parse(opt.dataset.ranges||'[]');
      input.placeholder = ranges[0] || input.placeholder;
    }catch(_){/*noop*/}
  }

  function flagEmoji(code){
    // Two-letter ISO country code to emoji flag
    const cc = code.toUpperCase();
    if (cc.length !== 2) return '🏳️';
    const A = 0x1F1E6; // Regional Indicator Symbol Letter A
    return String.fromCodePoint(A + (cc.charCodeAt(0) - 65)) + String.fromCodePoint(A + (cc.charCodeAt(1) - 65));
  }

  // Handle request form
  document.getElementById('request-form').addEventListener('submit', async (e)=>{
    e.preventDefault();
    const countryCode = document.getElementById('country').value;
    const range = document.getElementById('range').value.trim();
    const count = document.getElementById('count').value;
    const username = document.getElementById('username').value.trim();
    try{
      const res = await fetch('/api/requests', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ countryCode, range, count, username }) });
      const data = await res.json();
      if (res.ok){
        alert('تم إرسال الطلب بنجاح');
        (e.target).reset();
        loadCountries();
      } else {
        alert(data.error || 'حدث خطأ');
      }
    }catch(_){alert('فشل الاتصال بالخادم');}
  });

  // Handle signup form
  document.getElementById('signup-form').addEventListener('submit', async (e)=>{
    e.preventDefault();
    const fullName = document.getElementById('fullName').value.trim();
    const whatsapp = document.getElementById('whatsapp').value.trim();
    const hasExperience = document.querySelector('input[name="hasExperience"]:checked')?.value === 'yes';
    try{
      const res = await fetch('/api/accounts', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ fullName, whatsapp, hasExperience }) });
      const data = await res.json();
      if (res.ok){
        alert('تم التسجيل بنجاح');
        (e.target).reset();
      } else {
        alert(data.error || 'حدث خطأ');
      }
    }catch(_){alert('فشل الاتصال بالخادم');}
  });

  // init
  loadCountries();
})();
