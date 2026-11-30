(() => {
  document.documentElement.classList.add('js');
  const S = window.SITE, FOTOS = window.FOTOS;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const igUrl = `https://www.instagram.com/${S.instagram}/`;
  const waLink = (msg) => S.whatsapp ? `https://wa.me/${S.whatsapp}?text=${encodeURIComponent(msg)}` : igUrl;

  // Menu móvel
  const menuBotao = $('.menu-botao'), menu = $('#menu');
  const fecharMenu = () => { menu.classList.remove('aberto'); menuBotao.setAttribute('aria-expanded', 'false'); };
  menuBotao.addEventListener('click', () => {
    const abrir = !menu.classList.contains('aberto');
    menu.classList.toggle('aberto', abrir);
    menuBotao.setAttribute('aria-expanded', String(abrir));
  });
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) fecharMenu(); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.classList.contains('aberto')) { fecharMenu(); menuBotao.focus(); }
  });

  // Telefones, endereço e horário ficam fixos no index.html (robôs sem JS também leem).
  if (S.pascoa.aberta) $('[data-pascoa]').textContent = 'A coleção desta Páscoa está aberta para consultas.';

  // Fotos
  const imgHtml = (f, sizes, lazy = true) =>
    `<img src="assets/img/${f.id}-${f.w}.webp" srcset="assets/img/${f.id}-480.webp 480w, assets/img/${f.id}-${f.w}.webp ${f.w}w"` +
    ` sizes="${sizes}" width="${f.w}" height="${f.h}" alt="${f.alt}"${lazy ? ' loading="lazy" decoding="async"' : ''}>`;
  const itemHtml = (f, sizes) =>
    `<li><button class="foto-botao" type="button" data-foto="${f.id}" aria-label="Ampliar: ${f.alt}">${imgHtml(f, sizes)}</button></li>`;

  let listaAtual = [], tudo = false;
  const INICIAIS = 12;
  const galeria = $('.galeria'), filtros = $('.filtros'), filtroTexto = $('.filtro-texto'), mais = $('.galeria-mais');
  // "Todos" intercala as categorias: bolo, docinho, salgado, bolo...
  // Foto usada fora da galeria não se repete nela, salvo [data-tambem-na-galeria] (a única foto de torta).
  const usadas = new Set($$('main img:not([data-tambem-na-galeria])').map((i) => (i.getAttribute('src').match(/img\/(.+)-\d+\.webp$/) || [])[1]));
  const livres = FOTOS.filter((f) => !usadas.has(f.id));
  const porCat = S.categorias.map((c) => livres.filter((f) => f.cat === c.id));
  const produtos = [];
  for (let i = 0; porCat.some((l) => i < l.length); i++) porCat.forEach((l) => l[i] && produtos.push(l[i]));
  const sizesGaleria = '(min-width: 1050px) 25vw, (min-width: 700px) 33vw, 50vw';

  const filtrar = (cat) => {
    const lista = cat === 'todos' ? produtos : produtos.filter((f) => f.cat === cat);
    const parcial = cat === 'todos' && !tudo && lista.length > INICIAIS + 2;
    galeria.innerHTML = (parcial ? lista.slice(0, INICIAIS) : lista).map((f) => itemHtml(f, sizesGaleria)).join('');
    mais.hidden = !parcial;
    mais.textContent = `Ver todas as ${lista.length} fotos`;
    galeria.dataset.lista = cat;
    $$('button', filtros).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cat === cat)));
    const c = S.categorias.find((c) => c.id === cat);
    filtroTexto.textContent = c ? c.texto : `${lista.length} fotos de bolos, doces, salgados e tortas.`;
  };
  filtros.innerHTML = [{ id: 'todos', nome: 'Todos' }, ...S.categorias]
    .map((c) => `<button type="button" data-cat="${c.id}" aria-pressed="false">${c.nome}</button>`).join('');
  filtros.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) filtrar(b.dataset.cat); });
  mais.addEventListener('click', () => {
    tudo = true; filtrar('todos');
    // o foco vai para a primeira foto nova, para quem navega pelo teclado
    const nova = $$('.foto-botao', galeria)[INICIAIS]; if (nova) nova.focus({ preventScroll: true });
  });
  filtrar('todos');

  // Quadros de categoria: filtram a galeria e descem até ela
  $$('[data-filtro]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    filtrar(a.dataset.filtro);
    $('#produtos').scrollIntoView();
  }));

  $$('[data-cat]').forEach((ul) => {
    if (ul.tagName !== 'UL') return;
    const sizes = ul.classList.contains('faixa') ? '(min-width: 760px) 260px, 62vw' : '(min-width: 700px) 25vw, 50vw';
    ul.innerHTML = livres.filter((f) => f.cat === ul.dataset.cat).map((f) => itemHtml(f, sizes)).join('');
  });

  // Foto ampliada
  const dlg = $('.ampliar'), dImg = document.createElement('img'), dCap = $('figcaption', dlg), dCont = $('.ampliar-contagem', dlg);
  dImg.decoding = 'async'; // abrir/trocar a foto não espera a decodificação (INP)
  $('figure', dlg).prepend(dImg);
  let indice = 0, origem = null;
  const exibir = (i) => {
    indice = (i + listaAtual.length) % listaAtual.length;
    const f = listaAtual[indice];
    dImg.src = `assets/img/${f.id}-${f.w}.webp`;
    dImg.width = f.w; dImg.height = f.h; dImg.alt = f.alt;
    dCap.textContent = f.alt;
    dCont.textContent = `${indice + 1} de ${listaAtual.length}`;
    // o link leva a equipe direto à foto (ver "?foto=" mais abaixo)
    $('[data-referencia]', dlg).href = waLink(`Olá, vi no site da Confeitaria Via Sabor esta foto: "${f.alt}".\n${location.origin + location.pathname}?foto=${f.id}\nGostaria de encomendar algo parecido.\nData:\nQuantidade (pessoas ou unidades):`);
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-foto]');
    if (!b) return;
    const ul = b.closest('ul');
    listaAtual = $$('[data-foto]', ul).map((x) => FOTOS.find((f) => f.id === x.dataset.foto));
    origem = b;
    exibir(listaAtual.findIndex((f) => f.id === b.dataset.foto));
    dlg.showModal();
    $('[data-fechar]', dlg).focus();
  });
  $('[data-anterior]', dlg).addEventListener('click', () => exibir(indice - 1));
  $('[data-proxima]', dlg).addEventListener('click', () => exibir(indice + 1));
  $('[data-fechar]', dlg).addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') exibir(indice - 1);
    if (e.key === 'ArrowRight') exibir(indice + 1);
  });
  dlg.addEventListener('close', () => { if (origem) origem.focus(); });

  // Link direto para uma foto (?foto=id), enviado na mensagem do WhatsApp
  const fotoLink = new URLSearchParams(location.search).get('foto');
  if (fotoLink && FOTOS.some((f) => f.id === fotoLink)) {
    tudo = true; filtrar('todos');
    const b = $$('[data-foto]').find((x) => x.dataset.foto === fotoLink);
    if (b) b.click();
  }

  // Encomenda: todos os botões [data-whatsapp] abrem a conversa com uma mensagem pronta.
  // Sem número configurado, caem no Instagram.
  $$('[data-whatsapp]').forEach((a) => {
    a.href = waLink(a.dataset.msg || 'Olá, vi o site da Confeitaria Via Sabor e gostaria de fazer uma encomenda.');
  });

  document.addEventListener('play', (e) => $$('video').forEach((v) => { if (v !== e.target) v.pause(); }), true);

  // Cardápio em abas (Bolos, Doces, Salgados, Tortas). Sem JavaScript, tudo fica aberto.
  const grade = $('.sabores-grade'), abas = $('.abas');
  if (grade && abas) {
    const grupos = $$('.sabores-grupo', grade);
    abas.innerHTML = grupos.map((g) =>
      `<button type="button" role="tab" id="aba-${g.id}" aria-controls="${g.id}">${$('h3', g).textContent}</button>`).join('');
    const botoes = $$('button', abas);
    grupos.forEach((g) => { g.setAttribute('role', 'tabpanel'); g.setAttribute('aria-labelledby', `aba-${g.id}`); g.tabIndex = 0; });
    const ativar = (i, foco) => {
      botoes.forEach((b, j) => { b.setAttribute('aria-selected', String(i === j)); b.tabIndex = i === j ? 0 : -1; });
      grupos.forEach((g, j) => { g.hidden = i !== j; });
      if (foco) botoes[i].focus();
    };
    abas.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) ativar(botoes.indexOf(b)); });
    abas.addEventListener('keydown', (e) => {
      const i = botoes.indexOf(document.activeElement); if (i < 0) return;
      const n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: botoes.length - 1 }[e.key];
      if (n === undefined) return;
      e.preventDefault(); ativar((n + botoes.length) % botoes.length, true);
    });
    abas.hidden = false;
    ativar(0);
  }

  // Menu: destaca a seção que está na tela
  if ('IntersectionObserver' in window) {
    const links = $$('#menu a[href^="#"]');
    const porId = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
    const io = new IntersectionObserver((itens) => itens.forEach((it) => {
      if (it.isIntersecting) links.forEach((a) => a.classList.toggle('ativo', a === porId.get(it.target.id)));
    }), { rootMargin: '-40% 0px -55% 0px' });
    $$('main section[id]').forEach((s) => io.observe(s)); // fora do menu (abertura, vídeos...) nenhum link fica marcado
  }
  // Sabores: fotos sobre a mesa. Passar o mouse, focar ou tocar numa foto troca o nome grande,
  // o texto, o botão do WhatsApp (com a mensagem daquele produto) e o link da galeria.
  const mesa = $('.mesa');
  if (mesa) {
    const fotosMesa = $$('.mesa-foto', mesa), nome = $('.mesa-nome', mesa), desc = $('.mesa-desc', mesa);
    const pedir = $('.mesa-pedir', mesa), cta = $('.mesa-cta', mesa), galLink = $('.mesa-galeria', mesa);
    const reanimar = (el) => { el.classList.remove('troca'); void el.offsetWidth; el.classList.add('troca'); };
    const escolher = (b) => {
      if (b.getAttribute('aria-pressed') === 'true') return;
      fotosMesa.forEach((f) => f.setAttribute('aria-pressed', String(f === b)));
      nome.textContent = b.dataset.nome; desc.textContent = b.dataset.desc;
      reanimar(nome); reanimar(desc);
      cta.textContent = b.dataset.cta;
      pedir.href = waLink(b.dataset.msg);
      galLink.dataset.filtro = b.dataset.galeria; galLink.textContent = b.dataset.galeriaLink;
    };
    const temMouse = matchMedia('(hover: hover)');
    fotosMesa.forEach((b) => {
      b.addEventListener('click', () => escolher(b));
      b.addEventListener('focus', () => escolher(b));
      b.addEventListener('mouseenter', () => { if (temMouse.matches) escolher(b); });
    });

    // Leve movimento das fotos com a rolagem: só no computador e para quem não pediu menos movimento.
    const itensMesa = $$('.mesa-item', mesa);
    const vel = itensMesa.map((li) => parseFloat(li.style.getPropertyValue('--v')) || 1);
    const calmo = matchMedia('(prefers-reduced-motion: reduce)'), largo = matchMedia('(min-width: 900px)');
    let quadro = 0, naTela = false;
    const mover = () => {
      quadro = 0;
      const r = mesa.getBoundingClientRect();
      const p = (innerHeight - r.top) / (innerHeight + r.height); // 0 ao entrar, 1 ao sair
      itensMesa.forEach((li, i) => li.style.setProperty('--sobe', `${((0.5 - p) * 150 * vel[i]).toFixed(1)}px`));
    };
    if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { naTela = e.isIntersecting; }).observe(mesa);
    addEventListener('scroll', () => {
      if (naTela && largo.matches && !calmo.matches && !quadro) quadro = requestAnimationFrame(mover);
    }, { passive: true });
    largo.addEventListener('change', () => { if (!largo.matches) itensMesa.forEach((li) => li.style.removeProperty('--sobe')); });
  }

  // Botão flutuante do WhatsApp (celular). Fica escondido onde já existe um botão grande de WhatsApp na tela
  // (topo, mesa de sabores, passos da encomenda, contato) e no rodapé.
  // Balança logo que aparece e depois a cada 8 s, no máximo 4 vezes; para quando a pessoa toca em qualquer botão do WhatsApp.
  const flut = $('.whats-flutuante'), acoesTopo = $('.abertura .acoes');
  const zonas = [acoesTopo, $('.mesa-acoes'), $('.encomenda-cta'), $('.canal-destaque'), $('.rodape')].filter(Boolean);
  if (flut && acoesTopo && 'IntersectionObserver' in window) {
    const naTelaZona = new Set([acoesTopo]);
    let balancos = 0, parou = false, jaApareceu = false;
    const balancar = () => {
      if (parou || balancos >= 4 || document.hidden || !flut.classList.contains('visivel')) return;
      balancos++; flut.classList.remove('balanca'); void flut.offsetWidth; flut.classList.add('balanca');
    };
    const atualizar = () => {
      const mostrar = naTelaZona.size === 0;
      flut.classList.toggle('visivel', mostrar);
      flut.tabIndex = mostrar ? 0 : -1;
      if (mostrar && !jaApareceu) { jaApareceu = true; setTimeout(balancar, 1400); }
    };
    const io = new IntersectionObserver((itens) => {
      itens.forEach((it) => {
        // o botão do topo ainda abaixo da tela (celular pequeno, recém-aberto) conta como "na tela"
        const dentro = it.isIntersecting || (it.target === acoesTopo && it.boundingClientRect.top > 0);
        if (dentro) naTelaZona.add(it.target); else naTelaZona.delete(it.target);
      });
      atualizar();
    });
    zonas.forEach((z) => io.observe(z));
    const relogio = setInterval(balancar, 8000);
    flut.addEventListener('animationend', () => flut.classList.remove('balanca'));
    document.addEventListener('click', (e) => { if (e.target.closest('[data-whatsapp]')) { parou = true; clearInterval(relogio); } });
  }
})();
