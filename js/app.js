/* app.js - funcionalidades front-end (localStorage simulation)
   - exibe projetos
   - permite admin adicionar/editar projetos simples
   - cadastro com máscaras (CPF, telefone, CEP) e validação HTML5
   - simula doação e inscrição de voluntário
*/

(function(){
  'use strict';

  /* ---------- Helpers ---------- */
  const $ = sel => document.querySelector(sel);
  const $$ = sel => Array.from(document.querySelectorAll(sel));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2,7);

  /* ---------- Default Data ---------- */
  const DEFAULT_PROJECTS = [
    {id:'p1', title:'Apoio à Educação', desc:'Reforma de salas e distribuição de kits escolares', category:'Educação', img:'https://picsum.photos/seed/edu/800/500', goal:12000, raised:4800},
    {id:'p2', title:'Mutirão Ambiental', desc:'Recuperação de trilhas e plantio de árvores', category:'Meio Ambiente', img:'https://picsum.photos/seed/env/800/500', goal:8000, raised:5200},
    {id:'p3', title:'Saúde Comunitária', desc:'Campanhas de vacinação e orientação', category:'Saúde', img:'https://picsum.photos/seed/saude/800/500', goal:15000, raised:9000}
  ];

  const PKEY = 'ong:projects:v1';
  function loadProjects(){ try{ const raw=localStorage.getItem(PKEY); return raw?JSON.parse(raw):DEFAULT_PROJECTS.slice(); } catch(e){ return DEFAULT_PROJECTS.slice(); } }
  function saveProjects(list){ localStorage.setItem(PKEY, JSON.stringify(list)); }

  /* ---------- Rendering ---------- */
  function renderProjectsGrid(){
    const container = document.getElementById('projectsList');
    if(!container) return;
    const projects = loadProjects();
    container.innerHTML = '';
    projects.forEach(p => {
      const card = document.createElement('article');
      card.className = 'card project';
      card.innerHTML = `
        <img src="${p.img}" alt="${escapeHtml(p.title)}" loading="lazy">
        <div class="p-body">
          <h3>${escapeHtml(p.title)}</h3>
          <p class="muted">${escapeHtml(p.desc)}</p>
          <div style="margin-top:.6rem" class="flex">
            <button data-id="${p.id}" class="btn-apply">Quero Voluntariar</button>
            <button data-id="${p.id}" class="btn-donate secondary">Doar</button>
            <button data-id="${p.id}" class="btn-edit secondary">Editar</button>
          </div>
          <div style="margin-top:.6rem">
            <div class="small muted">Meta: R$ ${p.goal.toLocaleString()}</div>
            <div class="progress" aria-hidden="true" style="margin-top:.4rem"><i style="width:${Math.min(100, Math.round((p.raised/p.goal)*100))}%"></i></div>
          </div>
        </div>
      `;
      container.appendChild(card);
    });
  }

  /* escape */
  function escapeHtml(s){ return String(s || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

  /* ---------- Admin add/edit (simple modal) ---------- */
  function openProjectForm(data){
    // data == null => new
    const formHtml = `
      <div class="card" id="pf">
        <h3>${data? 'Editar Projeto' : 'Novo Projeto'}</h3>
        <label>Título</label><input id="pfTitle" value="${data?escapeHtml(data.title):''}" />
        <label>Descrição</label><textarea id="pfDesc">${data?escapeHtml(data.desc):''}</textarea>
        <label>Imagem (URL)</label><input id="pfImg" value="${data?escapeHtml(data.img):''}" />
        <label>Meta (R$)</label><input id="pfGoal" type="number" min="0" value="${data?data.goal:1000}" />
        <div style="margin-top:.6rem" class="flex">
          <button id="pfSave">${data? 'Salvar' : 'Criar'}</button>
          <button id="pfCancel" class="secondary">Cancelar</button>
        </div>
      </div>
    `;
    const mount = document.createElement('div');
    mount.id = 'pfMount';
    mount.style.position = 'fixed';
    mount.style.inset = '0';
    mount.style.display = 'flex';
    mount.style.alignItems = 'center';
    mount.style.justifyContent = 'center';
    mount.style.padding = '1rem';
    mount.style.background = 'rgba(8,10,20,.45)';
    mount.innerHTML = formHtml;
    document.body.appendChild(mount);

    $('#pfCancel').addEventListener('click', ()=> mount.remove());
    $('#pfSave').addEventListener('click', ()=>{
      const title = $('#pfTitle').value.trim();
      const desc = $('#pfDesc').value.trim();
      const img = $('#pfImg').value.trim() || `https://picsum.photos/seed/${uid()}/800/500`;
      const goal = Math.max(0, Number($('#pfGoal').value) || 0);
      if(!title){ alert('Título obrigatório'); return; }
      const projects = loadProjects();
      if(data){ // edit
        const idx = projects.findIndex(x=>x.id===data.id);
        if(idx>=0){ projects[idx] = {...projects[idx], title, desc, img, goal}; saveProjects(projects); }
      } else {
        projects.unshift({id:uid(), title, desc, img, goal, raised:0, category:'Geral'});
        saveProjects(projects);
      }
      mount.remove();
      renderProjectsGrid();
    });
  }

  /* ---------- Masks (CPF, phone, CEP) ---------- */
  function maskCPF(v){
    v = v.replace(/\D/g,'').slice(0,11);
    v = v.replace(/^(\d{3})(\d)/,'$1.$2');
    v = v.replace(/^(\d{3})\.(\d{3})(\d)/,'$1.$2.$3');
    v = v.replace(/(\d{3})(\d{1,2})$/,'$1-$2');
    return v;
  }
  function maskPhone(v){
    v = v.replace(/\D/g,'').slice(0,11);
    if(v.length <= 10){
      v = v.replace(/^(\d{2})(\d)/,'($1) $2');
      v = v.replace(/(\d{4})(\d)/,'$1-$2');
    } else {
      v = v.replace(/^(\d{2})(\d)/,'($1) $2');
      v = v.replace(/(\d{5})(\d)/,'$1-$2');
    }
    return v;
  }
  function maskCEP(v){
    v = v.replace(/\D/g,'').slice(0,8);
    v = v.replace(/^(\d{5})(\d)/,'$1-$2');
    return v;
  }

  /* attach masks if elements exist */
  function attachMasks(){
    const cpf = document.getElementById('cpf');
    const tel = document.getElementById('telefone');
    const cep = document.getElementById('cep');
    if(cpf) cpf.addEventListener('input', e=> e.target.value = maskCPF(e.target.value));
    if(tel) tel.addEventListener('input', e=> e.target.value = maskPhone(e.target.value));
    if(cep) cep.addEventListener('input', e=> e.target.value = maskCEP(e.target.value));
  }

  /* ---------- Forms: cadastro (client-side) ---------- */
  function setupCadastroForm(){
    const form = document.getElementById('cadForm');
    if(!form) return;
    form.addEventListener('submit', function(e){
      if(!form.checkValidity()){
        e.preventDefault();
        form.reportValidity();
        const msg = document.getElementById('formMsg');
        if(msg) msg.textContent = 'Corrija os campos em destaque.';
        return;
      }
      // simulate server save
      e.preventDefault();
      const data = Object.fromEntries(new FormData(form).entries());
      // ensure CPF only digits
      data.cpf = (data.cpf || '').replace(/\D/g,'');
      // save volunteer into storage for demo
      const VKEY = 'ong:vols:v1';
      const list = JSON.parse(localStorage.getItem(VKEY) || '[]');
      list.push({id:uid(), ...data, createdAt: new Date().toISOString()});
      localStorage.setItem(VKEY, JSON.stringify(list));
      const msg = document.getElementById('formMsg');
      if(msg){ msg.innerHTML = '<span style="color:var(--success)">Cadastro realizado com sucesso — obrigado!</span>'; }
      form.reset();
    });
  }

  /* ---------- Event delegation (projects page) ---------- */
  function setupProjectsActions(){
    const root = document.getElementById('projectsList');
    if(!root) return;
    root.addEventListener('click', function(e){
      const btn = e.target.closest('button');
      if(!btn) return;
      const id = btn.dataset.id;
      if(btn.classList.contains('btn-apply')){
        // simulate applying as volunteer
        alert('Inscrição recebida para o projeto: ' + id);
      } else if(btn.classList.contains('btn-donate')){
        const projects = loadProjects(); const p = projects.find(x=>x.id===id); 
        const val = prompt('Valor para doar (R$):', '50');
        if(val && !isNaN(Number(val))){
          p.raised = (p.raised || 0) + Number(val);
          saveProjects(projects);
          renderProjectsGrid();
          alert('Obrigado pela doação de R$ ' + Number(val).toFixed(2));
        }
      } else if(btn.classList.contains('btn-edit')){
        const projects = loadProjects(); const p = projects.find(x=>x.id===id);
        if(p) openProjectForm(p);
      }
    });
  }

  /* ---------- Admin quick button (only on pages that include it) ---------- */
  function bindAdminCreate(){
    const newBtn = document.getElementById('adminNewProject');
    if(newBtn) newBtn.addEventListener('click', ()=> openProjectForm(null));
  }

  /* ---------- Init ---------- */
  document.addEventListener('DOMContentLoaded', function(){
    renderProjectsGrid();
    attachMasks();
    setupCadastroForm();
    setupProjectsActions();
    bindAdminCreate();
  });

  // expose some functions for debugging (optional)
  window.__ONG = { loadProjects, saveProjects, renderProjectsGrid };

})();
