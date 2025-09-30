(function(){
  const root = document.documentElement;
  const toggle = document.getElementById('toggle-dark');
  const loginCard = document.getElementById('login-card');
  const adminPanel = document.getElementById('admin-panel');
  const reqTbody = document.getElementById('req-tbody');

  // Dark mode
  const saved = localStorage.getItem('theme');
  if (saved === 'dark') root.classList.add('dark');
  toggle.addEventListener('click', ()=>{
    root.classList.toggle('dark');
    localStorage.setItem('theme', root.classList.contains('dark') ? 'dark' : 'light');
  });

  document.getElementById('login-form').addEventListener('submit', async (e)=>{
    e.preventDefault();
    const username = document.getElementById('admin-username').value.trim();
    const password = document.getElementById('admin-password').value.trim();
    try{
      const res = await fetch('/api/admin/login', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ username, password }) });
      if (res.ok){
        loginCard.classList.add('hidden');
        adminPanel.classList.remove('hidden');
        await loadRequests();
      } else {
        alert('فشل تسجيل الدخول');
      }
    }catch(_){ alert('خطأ اتصال'); }
  });

  document.getElementById('logout').addEventListener('click', async ()=>{
    await fetch('/api/admin/logout', { method:'POST' });
    location.reload();
  });

  // Broadcast form
  const bcForm = document.getElementById('broadcast-form');
  bcForm?.addEventListener('submit', async (e)=>{
    e.preventDefault();
    const text = document.getElementById('broadcast-text').value.trim();
    if (!text) { alert('اكتب الرسالة أولاً'); return; }
    try{
      const res = await fetch('/api/admin/broadcast', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ message: text }) });
      const data = await res.json();
      if (res.ok){
        alert('تم إرسال الإشعار للجميع');
        (e.target).reset();
      } else {
        alert(data.error || 'فشل إرسال الإشعار');
      }
    }catch(_){ alert('خطأ اتصال'); }
  });

  document.getElementById('country-form').addEventListener('submit', async (e)=>{
    e.preventDefault();
    const name = document.getElementById('c-name').value.trim();
    const code = document.getElementById('c-code').value.trim();
    const rangesStr = document.getElementById('c-ranges').value.trim();
    const ranges = rangesStr ? rangesStr.split(',').map(s=>s.trim()).filter(Boolean) : [];
    try{
      const res = await fetch('/api/countries', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ name, code, ranges }) });
      const data = await res.json();
      if (res.ok){
        alert('تمت الإضافة');
        (e.target).reset();
      } else {
        alert(data.error || 'حدث خطأ');
      }
    }catch(_){ alert('خطأ اتصال'); }
  });

  async function loadRequests(){
    try{
      const res = await fetch('/api/requests');
      const items = await res.json();
      reqTbody.innerHTML = '';
      items.forEach(r => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td>${r.countryCode}</td>
          <td>${r.range}</td>
          <td>${r.count}</td>
          <td>${r.username}</td>
          <td>${r.status === 'executed' ? 'تم التنفيذ' : 'قيد الانتظار'}</td>
          <td>${r.status === 'pending' ? `<button data-id="${r.id}" class="btn primary exec">تنفيذ</button>` : ''}</td>
        `;
        reqTbody.appendChild(tr);
      });
      reqTbody.querySelectorAll('button.exec').forEach(btn=>{
        btn.addEventListener('click', async ()=>{
          const id = btn.getAttribute('data-id');
          const res2 = await fetch(`/api/requests/${id}/execute`, { method:'POST' });
          if (res2.ok){
            await loadRequests();
            alert('تم التنفيذ وإرسال إشعار');
          } else {
            alert('فشل التنفيذ');
          }
        });
      });
    }catch(_){ reqTbody.innerHTML = '<tr><td colspan="6">فشل تحميل الطلبات</td></tr>'; }
  }
})();
