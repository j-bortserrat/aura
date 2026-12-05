// Año dinámico
document.getElementById('year').textContent = new Date().getFullYear();

// Estado abierto / cerrado en tiempo real
// Horario: lunes a viernes 9:00–19:00, sábado y domingo 9:00–18:00
const OPEN_MIN = 9 * 60;
const closeMinDe = (fecha) => ([0, 6].includes(fecha.getDay()) ? 18 : 19) * 60;

const isEN = document.documentElement.lang === 'en';
const isUK = document.documentElement.lang === 'uk';
const L3 = (es, en, uk) => (isUK ? uk : isEN ? en : es); // textos de interfaz en los tres idiomas
const msgEN = isEN || isUK; // mensajes que recibe AURA (WhatsApp, correo): desde la web ucraniana van en inglés

function updateOpenStatus() {
  const now = new Date();
  const mins = now.getHours() * 60 + now.getMinutes();
  const CLOSE_MIN = closeMinDe(now);
  const cierreTxt = `${CLOSE_MIN / 60}:00`;
  const isOpen = mins >= OPEN_MIN && mins < CLOSE_MIN;

  const state = isOpen ? 'is-open' : 'is-closed';
  const label = isOpen ? L3('Abierto', 'Open', 'Відчинено') : L3('Cerrado', 'Closed', 'Зачинено');
  const detail = isOpen
    ? L3(`Cierra a las ${cierreTxt}`, `Closes at ${cierreTxt}`, `Зачиняємось о ${cierreTxt}`)
    : (mins < OPEN_MIN
        ? L3('Abre hoy a las 9:00', 'Opens today at 9:00', 'Сьогодні відчиняємось о 9:00')
        : L3('Abre mañana a las 9:00', 'Opens tomorrow at 9:00', 'Завтра відчиняємось о 9:00'));

  // Botón flotante de horario
  const statusFloat = document.getElementById('statusFloat');
  if (statusFloat) {
    statusFloat.classList.remove('is-open', 'is-closed');
    statusFloat.classList.add(state);
    statusFloat.querySelector('.txt').innerHTML = `<b>${label}</b><span class="status-detail"> · ${detail}</span>`;
  }
}
updateOpenStatus();
setInterval(updateOpenStatus, 60 * 1000);

// Nav: sombra al hacer scroll
const nav = document.querySelector('.nav');
const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 30);
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

// Burger menu
const burger = document.querySelector('.nav__burger');
const links  = document.querySelector('.nav__links');
burger.addEventListener('click', () => {
  const open = links.classList.toggle('is-open');
  burger.setAttribute('aria-expanded', String(open));
});

// Scroll suave del hero hacia "El lugar" (dentro de la misma página)
const heroScroll = document.getElementById('heroScroll');
if (heroScroll) {
  heroScroll.addEventListener('click', e => {
    e.preventDefault();
    document.getElementById('about').scrollIntoView({ behavior: 'smooth' });
  });
}

// Reveal en scroll
const io = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      e.target.classList.add('is-visible');
      io.unobserve(e.target);
    }
  });
}, { threshold: 0.12 });

document.querySelectorAll('.section, .card, .gallery__item').forEach(el => {
  el.classList.add('reveal');
  io.observe(el);
});

// Tabs de la carta
const tabs   = document.querySelectorAll('.menu__tab');
const panels = document.querySelectorAll('.menu__panel');
tabs.forEach(tab => {
  tab.addEventListener('click', () => {
    const target = tab.dataset.tab;
    tabs.forEach(t => t.classList.toggle('is-active', t === tab));
    panels.forEach(p => p.classList.toggle('is-active', p.dataset.panel === target));
    tab.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  });
});

// Filtros de la carta: Vegetariano / Vegano / Keto / Sin gluten. Los botones
// viven fuera de los paneles (que renderCarta() destruye y reconstruye al
// llegar los datos de la Sheet), así que sobreviven al re-render — solo hace
// falta volver a aplicar el filtro activo después de cada reconstrucción
// (por eso aplicarFiltrosCarta() también se llama desde dentro de renderCarta).
const filtroCartaBtns = document.querySelectorAll('.menu__filter');
function aplicarFiltrosCarta() {
  const activos = Array.from(filtroCartaBtns)
    .filter((b) => b.classList.contains('is-active'))
    .map((b) => b.dataset.filter);

  document.querySelectorAll('.menu__panel').forEach((panel) => {
    let visiblesEnPanel = 0;
    panel.querySelectorAll('.menu__col').forEach((col) => {
      let visiblesEnCol = 0;
      col.querySelectorAll('.menu__item').forEach((item) => {
        const cumple = activos.every((f) => item.dataset[f] === '1' || (f === 'veg' && item.dataset.vegan === '1')); // vegano también cuenta como vegetariano
        item.hidden = !cumple;
        if (cumple) visiblesEnCol++;
      });
      col.hidden = activos.length > 0 && visiblesEnCol === 0;
      visiblesEnPanel += visiblesEnCol;
    });

    let vacio = panel.querySelector('.menu__empty');
    if (activos.length && visiblesEnPanel === 0) {
      if (!vacio) {
        vacio = document.createElement('p');
        vacio.className = 'menu__empty';
        vacio.textContent = L3('De momento no hay platos con estos filtros.', 'No dishes match these filters yet.', 'Поки немає страв за цими фільтрами.');
        panel.appendChild(vacio);
      }
      vacio.hidden = false;
    } else if (vacio) {
      vacio.hidden = true;
    }
  });
}
filtroCartaBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    btn.classList.toggle('is-active');
    aplicarFiltrosCarta();
  });
});

// Enlaces con filtro preactivado, p.ej. carta.html?filtro=vegan (chips de Inicio)
new URLSearchParams(location.search).getAll('filtro').forEach((f) => {
  document.querySelector(`.menu__filter[data-filter="${f}"]`)?.classList.add('is-active');
});
aplicarFiltrosCarta();

// Ficha de plato: al pulsar (o Enter/Espacio) sobre cualquier ítem de la carta
// se abre con su nombre, precio, descripción y foto (foto temporal hasta que
// Aura mande las fotos reales de cada plato). También se puede enlazar
// directamente con #plato-... en la URL — lo usa el CTA del açaí en Inicio.
const ficha = document.getElementById('fichaPlato');
const fichaNombre = ficha?.querySelector('.ficha__nombre');
const fichaPrecio = ficha?.querySelector('.ficha__precio');
const fichaDesc = ficha?.querySelector('.ficha__descripcion');
const fichaTags = ficha?.querySelector('.ficha__tags');
const fichaCerrar = ficha?.querySelector('.ficha__cerrar');
const fichaPrev = ficha?.querySelector('.ficha__nav--prev');
const fichaNext = ficha?.querySelector('.ficha__nav--next');
let fichaUltimoFoco = null;
let fichaActual = null;

// Todos los platos visibles ahora mismo (respeta los filtros de dieta activos),
// en el mismo orden en que aparecen en la carta — de aquí sale el "anterior"/
// "siguiente" de la ficha, recorriendo toda la carta, no solo la pestaña actual.
function fichaListaNavegable() {
  return Array.from(document.querySelectorAll('.menu__panel'))
    .flatMap((panel) => Array.from(panel.querySelectorAll('.menu__item')))
    .filter((it) => !it.hidden);
}

function fichaDietaTags(item) {
  const dietas = { veg: ['Vegetariano', 'Vegetarian', 'Вегетаріанське'], vegan: ['Vegano', 'Vegan', 'Веганське'], keto: ['Keto', 'Keto', 'Кето'], gf: ['Sin gluten', 'Gluten-free', 'Без глютену'], lac: ['Sin lactosa', 'Lactose-free', 'Без лактози'] };
  const esBebida = ['bebidas-calientes', 'bebidas-frias', 'bebidas'].includes(item.closest('.menu__panel')?.dataset.panel);
  if (esBebida) return [];
  return Object.entries(dietas).filter(([k]) => item.dataset[k] === '1').map(([k, l]) => [k, L3(l[0], l[1], l[2])]);
}

// ---- Móvil: carrusel con un trozo de la ficha anterior y la siguiente a los lados ----
const fichaMovil = () => matchMedia('(max-width: 700px)').matches;
let fichaTrack = null, fichaX = null, fichaScrollT = null, fichaTocando = false, fichaTabPendiente = null;

function crearSlide(item, centro) {
  const nombreEl = item.querySelector('.menu__name');
  const nombre = nombreEl ? nombreEl.firstChild.textContent.trim() : '';
  const descEl = item.querySelector('p');
  const slide = document.createElement('div');
  slide.className = 'ficha__slide' + (centro ? ' ficha__slide--c' : '');
  slide.innerHTML = `<div class="ficha__card"><div class="ficha__foto"><img class="ficha__img" alt="" /><img class="ficha__ph" src="assets/brand/logo-circular-transparent.png" alt="" aria-hidden="true" /><span class="ficha__foto-nota">${L3('Foto próximamente', 'Photo coming soon', 'Фото незабаром')}</span></div><div class="ficha__body"><div class="ficha__tags"></div><h3 class="ficha__nombre"></h3><p class="ficha__precio"></p><p class="ficha__descripcion"></p></div></div>`;
  slide.querySelector('.ficha__nombre').textContent = nombre;
  slide.querySelector('.ficha__precio').textContent = item.querySelector('.price')?.textContent.trim() || '';
  const d = slide.querySelector('.ficha__descripcion');
  d.textContent = descEl ? descEl.textContent.trim() : ''; d.hidden = !descEl;
  const tags = slide.querySelector('.ficha__tags');
  const et = fichaDietaTags(item);
  tags.innerHTML = et.map(([k, t]) => `<span class="ficha__tag"><span class="diet-ico diet-ico--${k}"></span>${t}</span>`).join('');
  tags.hidden = !et.length;
  if (item.dataset.img) {
    const foto = slide.querySelector('.ficha__foto'), img = slide.querySelector('.ficha__img');
    img.onload = () => foto.classList.add('has-photo');
    img.onerror = () => { if (item.dataset.imgRemote && img.src !== item.dataset.imgRemote) img.src = item.dataset.imgRemote; };
    img.alt = nombre; img.decoding = 'async'; img.src = item.dataset.img;
  }
  return slide;
}

function centrarTrack() {
  const c = fichaTrack.querySelector('.ficha__slide--c');
  fichaTrack.scrollTo({ left: c.offsetLeft - (fichaTrack.clientWidth - c.offsetWidth) / 2, behavior: 'instant' });
}

function construirTrack(item) {
  if (!fichaTrack) {
    fichaTrack = document.createElement('div'); fichaTrack.className = 'ficha__track';
    fichaX = document.createElement('button'); fichaX.type = 'button'; fichaX.className = 'ficha__x'; fichaX.innerHTML = '&times;'; fichaX.setAttribute('aria-label', L3('Cerrar', 'Close', 'Закрити'));
    fichaX.addEventListener('click', cerrarFicha);
    ficha.append(fichaTrack, fichaX);
    fichaTrack.addEventListener('click', (e) => { if (e.target === fichaTrack) cerrarFicha(); });
    fichaTrack.addEventListener('touchstart', () => { fichaTocando = true; }, { passive: true });
    fichaTrack.addEventListener('touchend', () => { fichaTocando = false; }, { passive: true });
    const evaluar = () => {
      if (fichaTocando || ficha.hidden || !ficha.classList.contains('is-open')) return;
      const slides = [...fichaTrack.children];
      if (slides.length < 2) return;
      const mid = fichaTrack.scrollLeft + fichaTrack.clientWidth / 2;
      let best = 0, dist = Infinity;
      slides.forEach((sl, i) => { const d = Math.abs(sl.offsetLeft + sl.offsetWidth / 2 - mid); if (d < dist) { dist = d; best = i; } });
      const centro = slides.findIndex((sl) => sl.classList.contains('ficha__slide--c'));
      if (best !== centro) irFicha(best < centro ? -1 : 1);
    };
    if ('onscrollend' in window) fichaTrack.addEventListener('scrollend', evaluar);
    fichaTrack.addEventListener('scroll', () => {
      clearTimeout(fichaScrollT);
      fichaScrollT = setTimeout(evaluar, 'onscrollend' in window ? 400 : 70);
    }, { passive: true });
  }
  const lista = fichaListaNavegable();
  const idx = lista.indexOf(item), n = lista.length;
  fichaTrack.innerHTML = '';
  if (n > 1) fichaTrack.append(crearSlide(lista[(idx - 1 + n) % n], false));
  fichaTrack.append(crearSlide(item, true));
  if (n > 1) fichaTrack.append(crearSlide(lista[(idx + 1) % n], false));
  centrarTrack();
}

function abrirFicha(item) {
  if (!ficha) return;
  fichaActual = item;
  const swipe = fichaMovil();
  if (!swipe) {
  const nombreEl = item.querySelector('.menu__name');
  fichaNombre.textContent = nombreEl ? nombreEl.firstChild.textContent.trim() : '';
  fichaPrecio.textContent = item.querySelector('.price')?.textContent.trim() || '';
  const descEl = item.querySelector('p');
  fichaDesc.textContent = descEl ? descEl.textContent.trim() : '';
  fichaDesc.hidden = !descEl;

  const etiquetas = fichaDietaTags(item);
  fichaTags.innerHTML = etiquetas.map(([k, t]) => `<span class="ficha__tag"><span class="diet-ico diet-ico--${k}"></span>${t}</span>`).join('');
  fichaTags.hidden = !etiquetas.length;

  const hayVarios = fichaListaNavegable().length > 1;
  if (fichaPrev) fichaPrev.hidden = !hayVarios;
  if (fichaNext) fichaNext.hidden = !hayVarios;

  const foto = ficha.querySelector('.ficha__foto');
  const img = foto.querySelector('.ficha__img');
  foto.classList.remove('has-photo');
  img.removeAttribute('src');
  if (item.dataset.img) {
    img.onload = () => foto.classList.add('has-photo');
    img.onerror = () => {
      if (item.dataset.imgRemote && img.src !== item.dataset.imgRemote) img.src = item.dataset.imgRemote;
      else foto.classList.remove('has-photo');
    };
    img.alt = fichaNombre.textContent;
    img.src = item.dataset.img;
  }

  }

  fichaUltimoFoco = document.activeElement;
  ficha.classList.toggle('ficha--swipe', swipe);
  ficha.hidden = false;
  if (swipe) construirTrack(item);
  requestAnimationFrame(() => ficha.classList.add('is-open'));
  document.body.classList.add('ficha-open');
  if (!swipe) fichaCerrar.focus();
  history.replaceState(null, '', '#' + item.id);
}

function irFicha(dir) {
  const lista = fichaListaNavegable();
  const idx = lista.indexOf(fichaActual);
  if (!lista.length || idx === -1) return;
  const item = lista[(idx + dir + lista.length) % lista.length];
  const panel = item.closest('.menu__panel');
  const tab = panel && !panel.classList.contains('is-active') ? document.querySelector(`.menu__tab[data-tab="${panel.dataset.panel}"]`) : null;
  if (ficha.classList.contains('ficha--swipe') && !ficha.hidden && fichaTrack && lista.length >= 3) {
    // Móvil: se reaprovechan las otras dos fichas (sin recargar fotos) y el cambio de
    // pestaña de fondo, que repinta media carta, se aplaza hasta cerrar.
    fichaTabPendiente = tab;
    moverTrack(dir, item, lista);
    return;
  }
  if (tab) tab.click();
  abrirFicha(item);
}

function moverTrack(dir, item, lista) {
  const n = lista.length, idx = lista.indexOf(item);
  const slides = [...fichaTrack.children];
  fichaActual = item;
  if (dir > 0) {
    slides[0].remove();
    slides[1].classList.remove('ficha__slide--c');
    slides[2].classList.add('ficha__slide--c');
    fichaTrack.append(crearSlide(lista[(idx + 1) % n], false));
  } else {
    slides[2].remove();
    slides[1].classList.remove('ficha__slide--c');
    slides[0].classList.add('ficha__slide--c');
    fichaTrack.prepend(crearSlide(lista[(idx - 1 + n) % n], false));
  }
  centrarTrack();
  history.replaceState(null, '', '#' + item.id);
}

function cerrarFicha() {
  if (!ficha || ficha.hidden) return;
  clearTimeout(fichaScrollT);
  ficha.classList.remove('is-open');
  document.body.classList.remove('ficha-open');
  setTimeout(() => { ficha.hidden = true; }, 200);
  if (fichaTabPendiente) { const t = fichaTabPendiente; fichaTabPendiente = null; setTimeout(() => t.click(), 220); }
  if (fichaUltimoFoco) fichaUltimoFoco.focus();
}

function abrirFichaDesdeHash() {
  if (!ficha) return;
  const id = decodeURIComponent(location.hash.slice(1));
  if (!id) return;
  const item = document.getElementById(id);
  if (!item || !item.classList.contains('menu__item')) return;
  const panel = item.closest('.menu__panel');
  if (panel) {
    const tab = document.querySelector(`.menu__tab[data-tab="${panel.dataset.panel}"]`);
    if (tab && !tab.classList.contains('is-active')) tab.click();
  }
  document.getElementById('carta')?.scrollIntoView();
  abrirFicha(item);
}

if (ficha) {
  document.querySelectorAll('.menu').forEach((menuEl) => {
    menuEl.addEventListener('click', (e) => {
      const item = e.target.closest('.menu__item');
      if (item) abrirFicha(item);
    });
    menuEl.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const item = e.target.closest('.menu__item');
      if (item) { e.preventDefault(); abrirFicha(item); }
    });
  });
  fichaCerrar.addEventListener('click', cerrarFicha);
  ficha.addEventListener('click', (e) => { if (e.target === ficha) cerrarFicha(); });
  fichaPrev?.addEventListener('click', () => irFicha(-1));
  fichaNext?.addEventListener('click', () => irFicha(1));
  document.addEventListener('keydown', (e) => {
    if (ficha.hidden) return;
    if (e.key === 'Escape') cerrarFicha();
    else if (e.key === 'ArrowLeft') irFicha(-1);
    else if (e.key === 'ArrowRight') irFicha(1);
  });
  abrirFichaDesdeHash();
}

// ---------- Cookies + iframe de terceros con consentimiento (Google Maps) ----------
(function () {
  const KEY = 'aura_cookies';
  const banner = document.getElementById('cookieBanner');
  const mapWrap = document.getElementById('mapWrap');
  const mapFrame = document.getElementById('mapFrame');

  function loadThirdPartyFrames() {
    if (mapFrame && !mapFrame.src) mapFrame.src = mapFrame.dataset.src;
    if (mapWrap) mapWrap.classList.add('ok');
  }
  // Etiqueta de Google Ads: solo se carga con consentimiento.
  function loadGoogleAds() {
    if (window.gtag) return;
    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=AW-11180807341';
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', 'AW-11180807341');
  }
  function setChoice(v) {
    try { localStorage.setItem(KEY, v); } catch (e) {}
    if (banner) banner.classList.remove('show');
    if (v === 'accept') { loadThirdPartyFrames(); loadGoogleAds(); }
  }
  let choice = null;
  try { choice = localStorage.getItem(KEY); } catch (e) {}
  if (choice === 'accept') { loadThirdPartyFrames(); loadGoogleAds(); }
  else if (!choice && banner) banner.classList.add('show');

  document.getElementById('ckAccept')?.addEventListener('click', () => setChoice('accept'));
  document.getElementById('ckReject')?.addEventListener('click', () => setChoice('reject'));
  document.getElementById('mapAccept')?.addEventListener('click', () => setChoice('accept'));
  document.getElementById('ckReset')?.addEventListener('click', () => { if (banner) banner.classList.add('show'); });
})();

// ---------- Aviso "Amigos de AURA" (registro en Comeback) ----------
// Sale una vez por visitante, después del banner de cookies para no taparlo.
// "Ahora no" lo oculta 14 días; "Registrarme" no lo vuelve a mostrar.
(function () {
  const URL_REGISTRO = L3('amigos.html', 'en-amigos.html', 'uk-amigos.html'); // formulario de Comeback incrustado
  const KEY = 'aura_amigos';
  const DIAS_OCULTO = 14;
  // No en las páginas legales, en el canal de acoso ni en la propia página de registro.
  if (/(acoso|legal|privacidad|cookies|amigos)\.html$/.test(location.pathname)) return;

  let guardado = null;
  try { guardado = localStorage.getItem(KEY); } catch (e) {}
  if (guardado === 'registrado') return;
  if (guardado && Date.now() - Number(guardado) < DIAS_OCULTO * 864e5) return;

  function guardar(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }

  function mostrar() {
    const fondo = document.createElement('div');
    fondo.className = 'amigos';
    fondo.innerHTML = `
      <div class="amigos__caja" role="dialog" aria-modal="true" aria-labelledby="amigosTitulo">
        <button class="amigos__cerrar" type="button" aria-label="${L3('Cerrar', 'Close', 'Закрити')}">&times;</button>
        <img class="amigos__logo" src="assets/brand/logo-circular-transparent.png" alt="" width="84" height="84" />
        <p class="amigos__eyebrow">${L3('Amigos de AURA', 'Friends of AURA', 'Друзі AURA')}</p>
        <h2 class="amigos__titulo" id="amigosTitulo">${L3('Hazte amigo de AURA', 'Become a Friend of AURA', 'Станьте другом AURA')}</h2>
        <p class="amigos__texto">${L3(
          'Regístrate para formar parte de los amigos de AURA y no perderte novedades, talleres y ventajas para la comunidad.',
          'Sign up to join the Friends of AURA and be the first to hear about news, workshops and perks for the community.',
          'Зареєструйтеся, щоб стати другом AURA й першими дізнаватися про новини, майстер-класи та переваги для спільноти.'
        )}</p>
        <div class="amigos__btns">
          <a class="btn btn--primary amigos__si" href="${URL_REGISTRO}">${L3('Registrarme', 'Sign up', 'Зареєструватися')}</a>
          <button class="amigos__no" type="button">${L3('Ahora no', 'Not now', 'Не зараз')}</button>
        </div>
      </div>`;
    document.body.appendChild(fondo);
    requestAnimationFrame(() => fondo.classList.add('show'));
    fondo.querySelector('.amigos__si').focus({ preventScroll: true });

    function cerrar(v) {
      guardar(v);
      fondo.classList.remove('show');
      document.removeEventListener('keydown', onKey);
      setTimeout(() => fondo.remove(), 300);
    }
    function onKey(e) { if (e.key === 'Escape') cerrar(String(Date.now())); }
    document.addEventListener('keydown', onKey);
    fondo.addEventListener('click', (e) => { if (e.target === fondo) cerrar(String(Date.now())); });
    fondo.querySelector('.amigos__cerrar').addEventListener('click', () => cerrar(String(Date.now())));
    fondo.querySelector('.amigos__no').addEventListener('click', () => cerrar(String(Date.now())));
    fondo.querySelector('.amigos__si').addEventListener('click', () => cerrar('registrado'));
  }

  // Si el banner de cookies está a la vista, esperamos a que elijan.
  const banner = document.getElementById('cookieBanner');
  if (banner && banner.classList.contains('show')) {
    ['ckAccept', 'ckReject'].forEach((id) =>
      document.getElementById(id)?.addEventListener('click', () => setTimeout(mostrar, 1200), { once: true }));
  } else {
    setTimeout(mostrar, 2500);
  }
})();

// ---------- Reservas: mesa automática (Sheet de Mesas + Google Calendar), ----------
// ---------- con WhatsApp como respaldo para grupos grandes o sin hueco. ----------
// Pega aquí la "Web app URL" del Apps Script una vez desplegado (ver
// scripts/apps-script-reservas.gs para el código y las instrucciones).
// Mientras esté vacía, toda reserva se gestiona por WhatsApp, como antes.
const RESERVAS_APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbxOhVAbFYcNpxgaKOiaDtH09IAIpVSaNQ6o-HDXktt8qTilbodoECFEWZdIkoe02NO33Q/exec';
const RESERVAS_MAX_PERSONAS_AUTOMATICO = 12; // el servidor decide según mesas/grupos de cada zona

// Teléfono con prefijo de país: formato automático y validación nativa (pattern + title).
function initTelefono(prefijoSelect, telefonoInput) {
  const PATRON_TELEFONO_ES = '[6-9][0-9]{2} [0-9]{2} [0-9]{2} [0-9]{2}';
  function actualizarPatronTelefono() {
    if (!telefonoInput) return;
    if (prefijoSelect.value === '+34') {
      telefonoInput.pattern = PATRON_TELEFONO_ES;
      telefonoInput.title = L3('9 dígitos, empezando por 6, 7, 8 o 9', '9 digits, starting with 6, 7, 8 or 9', '9 цифр, починаючи з 6, 7, 8 або 9');
    } else {
      telefonoInput.removeAttribute('pattern');
      telefonoInput.title = '';
    }
  }
  if (telefonoInput) {
    actualizarPatronTelefono();
    telefonoInput.addEventListener('input', () => {
      let digitos = telefonoInput.value.replace(/\D/g, '');
      if (prefijoSelect.value === '+34') {
        digitos = digitos.slice(0, 9);
        telefonoInput.value = [digitos.slice(0, 3), digitos.slice(3, 5), digitos.slice(5, 7), digitos.slice(7, 9)]
          .filter(Boolean).join(' ');
      } else {
        telefonoInput.value = digitos;
      }
    });
    prefijoSelect?.addEventListener('change', () => {
      telefonoInput.value = '';
      actualizarPatronTelefono();
    });
  }
}

// Calendario propio (mismo estilo que la web) para un campo de texto + un campo oculto ISO.
function initDatePicker(fechaTexto, fechaReal, onChange) {
  if (!fechaTexto || !fechaReal) return;
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);

  const dp = document.createElement('div');
  dp.className = 'reservas__datepicker';
  dp.hidden = true;
  dp.innerHTML = `
    <div class="reservas__dp-head">
      <button type="button" class="reservas__dp-nav" data-dir="-1" aria-label="${L3('Mes anterior', 'Previous month', 'Попередній місяць')}">‹</button>
      <span class="reservas__dp-label"></span>
      <button type="button" class="reservas__dp-nav" data-dir="1" aria-label="${L3('Mes siguiente', 'Next month', 'Наступний місяць')}">›</button>
    </div>
    <div class="reservas__dp-weekdays"></div>
    <div class="reservas__dp-grid"></div>
  `;
  fechaTexto.parentElement.appendChild(dp);

  const dpLabel = dp.querySelector('.reservas__dp-label');
  const dpWeekdays = dp.querySelector('.reservas__dp-weekdays');
  const dpGrid = dp.querySelector('.reservas__dp-grid');

  const nombresMes = L3(
    ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
    ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    ['січень', 'лютий', 'березень', 'квітень', 'травень', 'червень', 'липень', 'серпень', 'вересень', 'жовтень', 'листопад', 'грудень']);
  const nombresDia = L3(['L', 'M', 'X', 'J', 'V', 'S', 'D'], ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'], ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд']);

  let vista = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
  let seleccionada = null;

  function pintarCalendario() {
    dpLabel.textContent = `${nombresMes[vista.getMonth()]} ${vista.getFullYear()}`;
    dpWeekdays.innerHTML = nombresDia.map((d) => `<span>${d}</span>`).join('');

    const primerDiaSemana = (vista.getDay() + 6) % 7; // semana empieza en lunes
    const diasEnMes = new Date(vista.getFullYear(), vista.getMonth() + 1, 0).getDate();

    let celdas = '';
    for (let i = 0; i < primerDiaSemana; i++) {
      celdas += '<span class="reservas__dp-day reservas__dp-day--vacio"></span>';
    }
    for (let d = 1; d <= diasEnMes; d++) {
      const fecha = new Date(vista.getFullYear(), vista.getMonth(), d);
      const iso = `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const pasado = fecha < hoy;
      const clases = ['reservas__dp-day'];
      if (pasado) clases.push('reservas__dp-day--disabled');
      if (seleccionada === iso) clases.push('reservas__dp-day--selected');
      if (fecha.getTime() === hoy.getTime()) clases.push('reservas__dp-day--today');
      celdas += `<button type="button" class="${clases.join(' ')}" ${pasado ? 'disabled' : ''} data-fecha="${iso}">${d}</button>`;
    }
    dpGrid.innerHTML = celdas;
  }

  function abrirCalendario() {
    pintarCalendario();
    dp.hidden = false;
  }
  function cerrarCalendario() {
    dp.hidden = true;
  }

  fechaTexto.addEventListener('click', (e) => {
    e.stopPropagation();
    if (dp.hidden) abrirCalendario(); else cerrarCalendario();
  });

  dp.addEventListener('click', (e) => {
    e.stopPropagation();
    const navBtn = e.target.closest('.reservas__dp-nav');
    if (navBtn) {
      vista = new Date(vista.getFullYear(), vista.getMonth() + Number(navBtn.dataset.dir), 1);
      pintarCalendario();
      return;
    }
    const dayBtn = e.target.closest('.reservas__dp-day[data-fecha]');
    if (dayBtn && !dayBtn.disabled) {
      const iso = dayBtn.dataset.fecha;
      const [y, m, d] = iso.split('-');
      seleccionada = iso;
      fechaReal.value = iso;
      fechaTexto.value = `${d}/${m}/${y}`;
      cerrarCalendario();
      if (onChange) onChange(iso);
    }
  });

  document.addEventListener('click', (e) => {
    if (!dp.hidden && !dp.contains(e.target) && e.target !== fechaTexto) cerrarCalendario();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !dp.hidden) cerrarCalendario();
  });
}

(function () {
  const form = document.getElementById('reservasForm');
  if (!form) return;
  const WHATSAPP_NUMBER = '34612422574';
  const status = document.getElementById('reservasStatus');
  const whatsappManual = document.getElementById('reservasWhatsappManual');
  const submitBtn = form.querySelector('.reservas__submit');
  const submitTxt = form.querySelector('.reservas__submit-txt');
  const personasInput = form.querySelector('[name="personas"]');

  function setStatus(kind, texto) {
    if (!status) return;
    status.className = 'reservas__status' + (kind ? ` reservas__status--${kind}` : '');
    status.textContent = texto;
    status.hidden = !texto;
  }

  // El botón de WhatsApp manual solo aparece cuando de verdad puede aportar
  // algo (mesas sin gestionar que quizá estén libres, o un fallo de red del
  // que no sabemos nada): es la persona quien decide si lo pulsa, nunca se
  // abre WhatsApp por su cuenta.
  function mostrarWhatsappManual(url) {
    if (!whatsappManual) return;
    whatsappManual.href = url;
    whatsappManual.hidden = false;
  }
  function ocultarWhatsappManual() {
    if (!whatsappManual) return;
    whatsappManual.hidden = true;
  }

  // El botón solo se viste de WhatsApp cuando de verdad va a abrir WhatsApp
  // (grupos de más de 12): para 12 o menos, la reserva puede confirmarse
  // sola sin pasar por WhatsApp, así que el botón no debe insinuar que sí.
  function actualizarModoBoton() {
    const personas = parseInt(personasInput.value, 10) || 0;
    const esWhatsapp = personas > RESERVAS_MAX_PERSONAS_AUTOMATICO;
    submitBtn.classList.toggle('reservas__submit--whatsapp', esWhatsapp);
    if (submitTxt) {
      submitTxt.textContent = esWhatsapp
        ? L3('Reservar por WhatsApp', 'Book via WhatsApp', 'Забронювати через WhatsApp')
        : L3('Reservar mesa', 'Book table', 'Забронювати столик');
    }
  }
  personasInput?.addEventListener('input', actualizarModoBoton);
  actualizarModoBoton();

  // ---- Fecha: campo de texto (DD/MM/AAAA, sin día preseleccionado) que ----
  // ---- abre un calendario propio, dibujado con el estilo de la web — ----
  // ---- el selector nativo del navegador no se puede maquetar y además ----
  // ---- tenía un bug conocido al abrir/cerrar, así que aquí no se usa. ----
  // Horas de reserva: cada 30 min desde las 9:00 hasta (cierre − 90 min):
  // L-V 17:30, S-D 16:30. Se recalculan al elegir la fecha.
  const horaSelect = form.querySelector('select[name="hora"]');
  function rellenarHorasReserva(iso) {
    const dia = iso ? new Date(iso + 'T12:00:00').getDay() : 1;
    const ultima = ([0, 6].includes(dia) ? 16.5 : 17.5);
    const previa = horaSelect.value || '10:00';
    horaSelect.innerHTML = '';
    for (let h = 9; h <= ultima; h += 0.5) {
      const v = `${String(Math.floor(h)).padStart(2, '0')}:${h % 1 ? '30' : '00'}`;
      horaSelect.add(new Option(`${Math.floor(h)}:${h % 1 ? '30' : '00'}`, v));
    }
    horaSelect.value = [...horaSelect.options].some((o) => o.value === previa) ? previa : '10:00';
  }
  if (horaSelect) rellenarHorasReserva(null);
  initDatePicker(form.querySelector('#fechaTexto'), form.querySelector('#fechaReal'), rellenarHorasReserva);

  // ---- Teléfono: prefijo de país + número, con formato automático. La ----
  // ---- validación es del propio formulario (pattern + title HTML) — al ----
  // ---- pulsar "Reservar mesa", el navegador dice si el campo es válido. ----
  const prefijoSelect = form.querySelector('#reservasPrefijo');
  const telefonoInput = form.querySelector('#reservasTelefono');
  initTelefono(prefijoSelect, telefonoInput);

  // ---- Mensajes de validación: el aviso nativo del navegador sale en el ----
  // ---- idioma del propio navegador (no en el de la página), así que lo ----
  // ---- sustituimos por texto en el idioma correcto con setCustomValidity. ----
  function mensajeValidez(input) {
    const v = input.validity;
    if (v.valid) return '';
    if (input === telefonoInput && v.patternMismatch) {
      return L3('Escribe 9 dígitos, empezando por 6, 7, 8 o 9.', 'Enter 9 digits, starting with 6, 7, 8 or 9.', 'Введіть 9 цифр, починаючи з 6, 7, 8 або 9.');
    }
    if (input.type === 'email' && v.typeMismatch) {
      return L3('Escribe un email válido.', 'Enter a valid email address.', 'Введіть дійсну адресу електронної пошти.');
    }
    if (v.rangeUnderflow || v.rangeOverflow) {
      return L3(`Escribe un número entre ${input.min} y ${input.max}.`, `Enter a number between ${input.min} and ${input.max}.`, `Введіть число від ${input.min} до ${input.max}.`);
    }
    if (v.valueMissing) {
      return L3('Rellena este campo.', 'Please fill in this field.', 'Заповніть це поле.');
    }
    return L3('Revisa este campo.', 'Check this field.', 'Перевірте це поле.');
  }
  form.querySelectorAll('input, select').forEach((input) => {
    input.addEventListener('input', () => input.setCustomValidity(''));
    input.addEventListener('change', () => input.setCustomValidity(''));
    input.addEventListener('invalid', () => input.setCustomValidity(mensajeValidez(input)));
  });

  // ---- Zona / tipo de mesa: "Tipo" solo tiene sentido si la zona es "Dentro". ----
  const zonaSelect = form.querySelector('#reservasZona');
  const tipoRow = form.querySelector('#reservasTipoRow');
  function actualizarZona() {
    const esDentro = zonaSelect.value === 'Dentro';
    tipoRow.hidden = !esDentro;
  }
  zonaSelect?.addEventListener('change', actualizarZona);
  actualizarZona();

  function zonaTipoTexto(zona, tipo) {
    if (zona === 'Dentro') return msgEN ? `Inside, ${tipo === 'Baja' ? 'low' : 'high'} table` : `Dentro, mesa ${tipo === 'Baja' ? 'baja' : 'alta'}`;
    return msgEN ? 'Outside (terrace)' : 'Fuera (terraza)';
  }

  function construirUrlWhatsapp(nombre, personas, fecha, hora, comentario, zona, tipo) {
    const fechaFmt = fecha
      ? new Date(fecha + 'T00:00:00').toLocaleDateString(msgEN ? 'en-GB' : 'es-ES', { day: 'numeric', month: 'long' })
      : '';
    let msg = msgEN
      ? `Hi AURA! I'd like to book a table for ${personas} on ${fechaFmt} at ${hora}. Name: ${nombre}. Preference: ${zonaTipoTexto(zona, tipo)}.`
      : `¡Hola AURA! Querría reservar mesa para ${personas} personas el ${fechaFmt} a las ${hora}. Nombre: ${nombre}. Preferencia: ${zonaTipoTexto(zona, tipo)}.`;
    if (comentario) msg += msgEN ? ` Note: ${comentario}` : ` Comentario: ${comentario}`;
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
  }

  function irPorWhatsapp(nombre, personas, fecha, hora, comentario, zona, tipo) {
    window.open(construirUrlWhatsapp(nombre, personas, fecha, hora, comentario, zona, tipo), '_blank', 'noopener');
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return; // el propio formulario avisa si algo no es válido (email, teléfono...)

    const data = new FormData(form);
    const nombre = (data.get('nombre') || '').trim();
    const telefono = telefonoInput ? `${prefijoSelect.value} ${telefonoInput.value}`.trim() : '';
    const email = (data.get('email') || '').trim();
    const personas = parseInt(data.get('personas'), 10);
    const fecha = data.get('fecha');
    const hora = data.get('hora');
    const zona = data.get('zona') || 'Fuera';
    const tipo = zona === 'Dentro' ? (data.get('tipo') || 'Alta') : '';
    const comentario = (data.get('comentario') || '').trim();

    // Grupos grandes: se gestionan a mano, para poder juntar mesas.
    if (personas > RESERVAS_MAX_PERSONAS_AUTOMATICO) {
      setStatus('info', L3(
        'Los grupos de más de 12 personas los gestionamos por WhatsApp para poder juntar mesas — abriendo WhatsApp…',
        'Groups over 12 people go through WhatsApp so we can arrange the tables — opening WhatsApp…',
        'Групи понад 12 осіб бронюють через WhatsApp, щоб ми могли зсунути столики. Відкриваємо WhatsApp…'));
      irPorWhatsapp(nombre, personas, fecha, hora, comentario, zona, tipo);
      return;
    }
    // Sin Apps Script configurado todavía: mismo comportamiento que antes.
    if (!RESERVAS_APPS_SCRIPT_URL) {
      irPorWhatsapp(nombre, personas, fecha, hora, comentario, zona, tipo);
      return;
    }

    submitBtn.disabled = true;
    if (submitTxt) submitTxt.textContent = L3('Comprobando disponibilidad…', 'Checking availability…', 'Перевіряємо наявність місць…');
    setStatus('info', L3('Comprobando disponibilidad…', 'Checking availability…', 'Перевіряємо наявність місць…'));
    ocultarWhatsappManual(); // por si quedó visible de un intento anterior

    // Si Apps Script tarda demasiado (arranque en frío, red lenta…): a los 5 s
    // avisamos de que seguimos intentándolo, y a los 10 s se cancela la espera.
    // Ojo: cancelar aquí no cancela la reserva en el servidor, que puede acabar
    // registrándose igualmente — por eso el mensaje de timeout no manda directo a WhatsApp.
    const timeoutMs = 10000;
    const controller = new AbortController();
    let agotado = false;
    const timeoutId = setTimeout(() => { agotado = true; controller.abort(); }, timeoutMs);
    const avisoId = setTimeout(() => {
      setStatus('info', L3('Estamos tratando de confirmar tu reserva…', "We're still trying to confirm your booking…", 'Ми ще намагаємося підтвердити ваше бронювання…'));
    }, 5000);

    fetch(RESERVAS_APPS_SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // evita el preflight CORS de Apps Script
      body: JSON.stringify({ fecha, hora, personas, nombre, telefono, email, comentario, zona, tipo, idioma: msgEN ? 'en' : 'es' }),
      signal: controller.signal,
    })
      .then((r) => r.json())
      .then((res) => {
        if (res.ok) {
          setStatus('ok', L3(
            `¡Mesa confirmada para ${personas} personas el ${fecha} a las ${hora}! Te esperamos.`,
            `Table confirmed for ${personas} on ${fecha} at ${hora}. See you soon!`,
            `Столик для ${personas} осіб підтверджено на ${fecha} о ${hora}. Чекаємо на вас!`));
          form.reset();
          actualizarModoBoton();
          actualizarZona();
          return;
        }
        // Sin mesa automática: no abrimos WhatsApp solos. Distinguimos entre
        // "no queda nada que comprobar" (sin botón) y "puede que sí haya
        // mesas sin gestionar, o ha fallado el sistema y no lo sabemos"
        // (mostramos el contacto, pero lo pulsa la persona si quiere).
        const faltaInfoParaDecidir = res.reason !== 'sin_disponibilidad' && res.reason !== 'sin_mesas_esa_zona';
        if (res.hayMesasSinReserva || faltaInfoParaDecidir) {
          setStatus('info', faltaInfoParaDecidir
            ? L3(
              'No hemos podido procesar la reserva automáticamente. Contáctanos por WhatsApp si quieres.',
              "We couldn't process the reservation automatically. Contact us on WhatsApp if you'd like.",
              'Не вдалося автоматично обробити бронювання. Якщо хочете, напишіть нам у WhatsApp.')
            : L3(
              'No hemos podido confirmar mesa automática para esa hora, pero puede que aún queden mesas libres que no gestionamos online — contáctanos y lo comprobamos.',
              "We couldn't confirm a table automatically for that time, but there may still be tables free that we don't manage online — contact us and we'll check.",
              'Не вдалося автоматично підтвердити столик на цей час, але можуть бути вільні столики, які ми не бронюємо онлайн. Напишіть нам, і ми перевіримо.'));
          mostrarWhatsappManual(construirUrlWhatsapp(nombre, personas, fecha, hora, comentario, zona, tipo));
        } else {
          setStatus('error', L3(
            'No hay disponibilidad para esa hora. Prueba con otra hora o fecha.',
            'There is no availability for that time. Try a different time or date.',
            'На цей час немає вільних місць. Спробуйте інший час або дату.'));
        }
      })
      .catch(() => {
        setStatus('info', agotado
          ? L3(
            'No hemos podido confirmar la reserva a tiempo, pero puede que se haya registrado. Si en unos minutos no te llega el correo de confirmación, contáctanos por WhatsApp.',
            "We couldn't confirm your booking in time, but it may have gone through. If you don't get a confirmation email in a few minutes, contact us on WhatsApp.",
            'Не вдалося вчасно підтвердити бронювання, але воно могло зареєструватися. Якщо за кілька хвилин не отримаєте лист із підтвердженням, напишіть нам у WhatsApp.')
          : L3(
            'No hemos podido conectar con el sistema de reservas. Contáctanos por WhatsApp si quieres.',
            "We couldn't reach the booking system. Contact us on WhatsApp if you'd like.",
            'Не вдалося з’єднатися із системою бронювання. Якщо хочете, напишіть нам у WhatsApp.'));
        mostrarWhatsappManual(construirUrlWhatsapp(nombre, personas, fecha, hora, comentario, zona, tipo));
      })
      .finally(() => {
        clearTimeout(timeoutId);
        clearTimeout(avisoId);
        submitBtn.disabled = false;
        actualizarModoBoton();
      });
  });
})();

// ---------- Talleres ----------
// Vacía a propósito, igual que la carta: los talleres no se leen en directo de la
// Hoja. Los escribe cada día en el HTML scripts/bake-content.mjs (la URL de la
// Hoja vive allí), así lo que ve la gente es lo mismo que lee Google. Con una
// URL de exportación CSV aquí, se volverían a repintar en vivo al abrir la página.
const TALLERES_SHEET_CSV_URL = '';

function parseCSV(text) {
  const rows = [];
  let row = [], field = '', inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else inQuotes = false; }
      else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\r') { /* ignorado, lo maneja \n */ }
    else if (c === '\n') { row.push(field); field = ''; rows.push(row); row = []; }
    else field += c;
  }
  if (field.length || row.length) { row.push(field); rows.push(row); }
  return rows;
}

function csvToObjects(text) {
  const rows = parseCSV(text.trim());
  if (!rows.length) return [];
  // Cabeceras en minúsculas: así da igual si en la Sheet se escriben
  // "Plazas", "PLAZAS" o "plazas" — el código siempre las lee igual.
  const headers = rows[0].map((h) => h.trim().toLowerCase());
  return rows.slice(1)
    .filter((r) => r.some((cell) => cell.trim() !== ''))
    .map((r) => {
      const obj = {};
      headers.forEach((h, i) => { obj[h] = (r[i] || '').trim(); });
      if (obj.alergenos) obj.alergenos = obj.alergenos.replace(/^(\d{1,2}),(\d{1,2}),20(\d{2})$/, (m, a, b, y) => `${a},${b},${+y}`); // Sheets convierte "1,8,9" en fecha "1,8,2009"
      return obj;
    });
}

// Normaliza enlaces de Google Drive (cualquier formato que dé "Copiar enlace")
// a una URL de imagen directa, usable en <img>/background-image.
function normalizeImageUrl(url) {
  if (!url) return '';
  url = url.trim();
  const m = url.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?id=)([\w-]+)/);
  return m ? `https://lh3.googleusercontent.com/d/${m[1]}=w1200` : url;
}

// Mismo ID que usa el horneado (scripts/bake-content.mjs) para cachear la
// foto en images/talleres/. Si ya está horneada, se usa esa copia propia en
// vez de pedirle la imagen a Google directamente desde el navegador —
// algunos bloqueadores de anuncios/extensiones de privacidad impiden
// incrustar imágenes de googleusercontent.com como <img>, aunque el enlace
// funcione perfectamente si se abre directamente.
function driveFileId(url) {
  if (!url) return null;
  const m = url.trim().match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?id=)([\w-]+)/);
  return m ? m[1] : null;
}

// Formatea una fecha "dd/mm/aaaa" (la que da Google Sheets) a algo legible.
function formatFecha(raw) {
  const m = (raw || '').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) return raw || '';
  const d = new Date(+m[3], +m[2] - 1, +m[1]);
  return d.toLocaleDateString(L3('es-ES', 'en-GB', 'uk-UA'), { weekday: 'short', day: 'numeric', month: 'short' });
}

function parseFechaDate(raw) {
  const m = (raw || '').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) return null;
  return new Date(+m[3], +m[2] - 1, +m[1]);
}

// De todos los talleres publicados, se queda con los que aún no han
// pasado (ordenados por fecha) + el último que ya se hizo (si lo hay).
// Los que no tienen fecha (compatibilidad con talleres.json) se muestran
// siempre, al final.
function seleccionarTalleres(items) {
  const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
  const conFecha = items
    .map((t) => ({ t, fecha: parseFechaDate(t.fecha) }))
    .filter((x) => x.fecha);
  const sinFecha = items.filter((t) => !parseFechaDate(t.fecha));

  const proximos = conFecha.filter((x) => x.fecha >= hoy).sort((a, b) => b.fecha - a.fecha);
  const pasados = conFecha.filter((x) => x.fecha < hoy).sort((a, b) => b.fecha - a.fecha);

  const resultado = proximos.map((x) => x.t);
  if (pasados.length) resultado.push(pasados[0].t);
  resultado.push(...sinFecha);
  return resultado;
}

// Columna del taller en el idioma de la página: en ucraniano usa *_uk si existe y, si no, el inglés.
const campoTaller = (t, k) => (isUK ? (t[k + '_uk'] || t[k + '_en'] || t[k]) : isEN ? (t[k + '_en'] || t[k]) : t[k]);

// Construye el subtítulo a partir de columnas sueltas (fecha, hora, plazas)
// si existen; si no, usa la columna de texto libre subtitulo/subtitulo_en.
function buildSubtitulo(t) {
  const partes = [];
  if (t.fecha) partes.push(formatFecha(t.fecha));
  if (t.hora) partes.push(t.hora);
  if (t.plazas) partes.push(L3(`${t.plazas} plazas`, `${t.plazas} spots`, `${t.plazas} місць`));
  if (partes.length) return partes.join(' · ');
  return campoTaller(t, 'subtitulo') || '';
}

function escapeHtml(str) {
  return String(str || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

const WHATSAPP_ICON_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.2c-5.4 0-9.8 4.4-9.8 9.8 0 1.7.5 3.4 1.3 4.9L2 22l5.2-1.4c1.4.8 3.1 1.2 4.8 1.2 5.4 0 9.8-4.4 9.8-9.8s-4.4-9.8-9.8-9.8zm0 17.9c-1.5 0-3-.4-4.3-1.2l-.3-.2-3.1.8.8-3-.2-.3c-.8-1.3-1.3-2.9-1.3-4.5 0-4.6 3.7-8.3 8.3-8.3s8.3 3.7 8.3 8.3-3.7 8.4-8.2 8.4zm4.5-6.2c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1-.2.2-.7.8-.8 1-.2.2-.3.2-.5.1-.2-.1-1-.4-1.9-1.2-.7-.6-1.2-1.4-1.3-1.6-.1-.2 0-.4.1-.5.1-.1.2-.3.3-.4.1-.1.2-.2.2-.4.1-.2 0-.3 0-.4-.1-.1-.6-1.4-.8-1.9-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.6.3-.2.2-.8.8-.8 1.9 0 1.1.8 2.2.9 2.4.1.2 1.6 2.5 4 3.5.6.2 1 .4 1.3.5.6.2 1.1.2 1.5.1.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2-.1-.1-.2-.2-.4-.3z"/></svg>';
const WHATSAPP_NUMBER_TALLERES = '34612422574';

(function () {
  const grid = document.getElementById('talleresGrid');
  if (!grid) return;

  let imageMap = {};

  function paint(items) {
    const visibles = items.filter((t) => String(t.publicar || 'si').toLowerCase() !== 'no');
    if (!visibles.length) throw new Error('sin talleres publicados');
    const seleccion = seleccionarTalleres(visibles);

    const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    grid.innerHTML = seleccion.map((t) => {
      const titulo = campoTaller(t, 'titulo');
      const subtitulo = buildSubtitulo(t);
      const texto = campoTaller(t, 'texto');
      const fileId = driveFileId(t.imagen);
      const imagen = (fileId && imageMap[fileId]) || normalizeImageUrl(t.imagen);
      const fecha = parseFechaDate(t.fecha);
      const pasado = fecha && fecha < hoy;
      const cuando = fecha ? `${formatFecha(t.fecha)}${t.hora ? ' · ' + t.hora : ''}` : '';
      const apuntarse = pasado ? '' : `
            <div class="taller__signup">
              <button type="button" class="btn btn--primary taller__open">${L3('Apúntame', 'Sign me up', 'Записатися')}</button>
              <form class="taller__apuntarse" data-titulo="${escapeHtml(titulo)}" data-cuando="${escapeHtml(cuando)}" hidden>
                <div class="taller__stepper">
                  <button type="button" class="taller__step" data-dir="-1" aria-label="${L3('Menos personas', 'Fewer people', 'Менше людей')}">−</button>
                  <input type="number" name="personas" min="1" max="20" value="2" inputmode="numeric" aria-label="${L3('Número de personas', 'Number of people', 'Кількість людей')}" required />
                  <button type="button" class="taller__step" data-dir="1" aria-label="${L3('Más personas', 'More people', 'Більше людей')}">+</button>
                </div>
                <button type="submit" class="btn btn--primary taller__cta">${WHATSAPP_ICON_SVG}<span>${L3('Enviar solicitud', 'Send request', 'Надіслати запит')}</span></button>
              </form>
            </div>`;
      const imgTag = imagen
        ? `<img src="${imagen}" alt="${escapeHtml(titulo)}" loading="lazy" onerror="if(!this.dataset.retried){this.dataset.retried='1';this.src=this.src+'?r='+Date.now();}else{this.remove();this.parentElement.classList.remove('has-image');}" />`
        : '';
      return `
        <article class="taller__card${pasado ? ' taller__card--pasado' : ''}">
          <div class="taller__img${imagen ? ' has-image' : ''}" data-placeholder="${escapeHtml(titulo)}">${imgTag}</div>
          <div class="taller__body">
            <h3>${titulo}</h3>
            <p class="taller__sub">${subtitulo || ''}${pasado ? ` · <span class="taller__tag">${L3('Ya realizado', 'Past', 'Минулий')}</span>` : ''}</p>
            <p class="taller__text">${texto || ''}</p>
            ${apuntarse}
          </div>
        </article>`;
    }).join('');
    activar();
  }

  // Botones de cada tarjeta (Apúntame, +/−, enviar por WhatsApp). Sirve tanto
  // para el HTML que genera el bake como para el que pinta paint().
  function activar() {
    grid.querySelectorAll('.taller__stepper').forEach((stepper) => {
      const input = stepper.querySelector('input');
      stepper.querySelectorAll('.taller__step').forEach((btn) => {
        btn.addEventListener('click', () => {
          const min = +input.min || 1;
          const max = +input.max || 99;
          const next = (+input.value || min) + (+btn.dataset.dir);
          input.value = Math.min(max, Math.max(min, next));
        });
      });
    });

    grid.querySelectorAll('.taller__open').forEach((openBtn) => {
      openBtn.addEventListener('click', () => {
        const form = openBtn.nextElementSibling;
        openBtn.hidden = true;
        form.hidden = false;
        form.querySelector('input')?.focus();
      });
    });

    grid.querySelectorAll('.taller__apuntarse').forEach((form) => {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const personas = new FormData(form).get('personas');
        const titulo = form.dataset.titulo;
        const cuando = form.dataset.cuando;
        const lineas = msgEN
          ? ['Hi AURA,', '', `I'd like to join the event *${titulo}*.`, cuando ? `Date: ${cuando}` : null, `People: ${personas}`, '', 'Could you confirm my spot?']
          : ['Hola AURA,', '', `Quiero apuntarme al evento *${titulo}*.`, cuando ? `Fecha: ${cuando}` : null, `Personas: ${personas}`, '', '¿Podéis confirmarme la plaza?'];
        const msg = lineas.filter((l) => l !== null).join('\n');
        window.open(`https://wa.me/${WHATSAPP_NUMBER_TALLERES}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
      });
    });
  }

  function fromSheet() {
    const sep = TALLERES_SHEET_CSV_URL.includes('?') ? '&' : '?';
    return fetch(`${TALLERES_SHEET_CSV_URL}${sep}v=${Date.now()}`)
      .then((r) => { if (!r.ok) throw new Error('sheet no disponible'); return r.text(); })
      .then(csvToObjects);
  }
  function fromLocalJson() {
    return fetch('talleres.json').then((r) => r.json());
  }
  function showEmpty() {
    grid.innerHTML = `<p class="talleres__empty">${L3('Muy pronto, nuevos talleres.', 'Workshops coming soon.', 'Незабаром нові майстер-класи.')}</p>`;
  }

  function fetchImageMap() {
    return fetch('talleres-images.json').then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
  }

  // Sin URL, los talleres son los que ya trae el HTML (generados cada día por el bake).
  if (!TALLERES_SHEET_CSV_URL) { activar(); return; }

  fetchImageMap().then((map) => {
    imageMap = map;
    const load = TALLERES_SHEET_CSV_URL ? fromSheet : fromLocalJson;
    load()
      .then(paint)
      .catch(() => {
        if (TALLERES_SHEET_CSV_URL) fromLocalJson().then(paint).catch(showEmpty);
        else showEmpty();
      });
  });
})();

// ---------- Carta (opcional, data-driven desde Google Sheets) ----------
// Vacía a propósito: la carta ya no se lee en directo del Excel. La genera cada día
// scripts/bake-content.mjs desde data/carta.csv (copia diaria guardada en GitHub),
// así las tres versiones (ES/EN/UK) van siempre sincronizadas. Con una URL de
// exportación CSV aquí, la carta volvería a repintarse en vivo al abrir la página.
const CARTA_SHEET_CSV_URL = '';

(function () {
  if (!CARTA_SHEET_CSV_URL || isUK) return; // la carta en ucraniano se hornea desde scripts/carta-uk.json

  const menuEl = document.querySelector('.menu');
  const tabsWrap = document.querySelector('.menu__tabs');
  if (!menuEl || !tabsWrap) return;

  function slugify(str) {
    return String(str || '')
      .toLowerCase()
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') || 'cat';
  }

  const DIET_COLUMNS = [
    ['veg', 'vegetariano'],
    ['vegan', 'vegano'],
    ['keto', 'keto'],
    ['gf', 'sin gluten'],
    ['lac', 'sin lactosa'],
  ];
  function dietDataAttrs(it) {
    return DIET_COLUMNS.map(([attr, col]) => ` data-${attr}="${it[col] && it[col].trim() === '1' ? '1' : '0'}"`).join('');
  }

  const DIET_LABELS = { veg: ['Vegetariano', 'Vegetarian'], vegan: ['Vegano', 'Vegan'], keto: ['Keto', 'Keto'], gf: ['Sin gluten', 'Gluten-free'], lac: ['Sin lactosa', 'Lactose-free'] };
  function dietIconsHtml(it, isEN) {
    const icons = DIET_COLUMNS.filter(([, col]) => it[col] && it[col].trim() === '1')
      .map(([attr]) => { const l = DIET_LABELS[attr][isEN ? 1 : 0]; return `<span class="diet-ico diet-ico--${attr}" role="img" aria-label="${l}" title="${l}"></span>`; }).join('');
    return icons ? `<span class="menu__diets">${icons}</span>` : '';
  }

  function cartaImgAttr(it) {
    const m = (it.imagen || '').match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?id=)([\w-]+)/);
    return m ? ` data-img="images/carta/${m[1]}.jpg" data-img-remote="https://lh3.googleusercontent.com/d/${m[1]}=w1200"` : '';
  }

  function menuItemId(usedIds, categoriaId, nombreOriginal) {
    const base = `plato-${categoriaId}-${slugify(nombreOriginal)}`;
    let id = base, n = 2;
    while (usedIds.has(id)) { id = `${base}-${n}`; n++; }
    usedIds.add(id);
    return id;
  }

  function renderCarta(rows) {
    const visibles = rows.filter((r) => String(r.publicar || 'si').toLowerCase() !== 'no');
    if (!visibles.length) throw new Error('carta vacía');

    // Agrupar por categoría > subcategoría, preservando orden_categoria / orden.
    const categorias = [];
    const porId = new Map();
    visibles.forEach((r) => {
      const nombreCat = isEN ? (r.categoria_en || r.categoria) : r.categoria;
      const id = slugify(r.categoria || nombreCat);
      if (!porId.has(id)) {
        porId.set(id, {
          id,
          nombre: nombreCat,
          nota: isEN ? (r.categoria_nota_en || r.categoria_nota) : r.categoria_nota,
          orden: +r.orden_categoria || 999,
          subcats: new Map(),
        });
        categorias.push(porId.get(id));
      }
      const cat = porId.get(id);
      const subNombre = isEN ? (r.subcategoria_en || r.subcategoria) : (r.subcategoria || '');
      if (!cat.subcats.has(subNombre)) cat.subcats.set(subNombre, []);
      cat.subcats.get(subNombre).push(r);
    });
    categorias.sort((a, b) => a.orden - b.orden);
    categorias.forEach((cat) => {
      cat.subcats.forEach((items) => items.sort((a, b) => (+a.orden || 0) - (+b.orden || 0)));
    });

    tabsWrap.innerHTML = categorias.map((cat, i) => `
      <button class="menu__tab${i === 0 ? ' is-active' : ''}" data-tab="${cat.id}" role="tab">${escapeHtml(cat.nombre)}</button>`
    ).join('');

    menuEl.querySelectorAll('.menu__panel').forEach((p) => p.remove());
    const legal = menuEl.querySelector('.menu__legal');
    const usedIds = new Set();
    categorias.forEach((cat, i) => {
      const panel = document.createElement('div');
      panel.className = 'menu__panel' + (i === 0 ? ' is-active' : '');
      panel.dataset.panel = cat.id;
      let html = '';
      if (cat.nota) {
        html += `<div class="menu__intro"><strong>${escapeHtml(cat.nombre)}</strong><span>${escapeHtml(cat.nota)}</span></div>`;
      }
      html += '<div class="menu__cols">';
      const renderItem = (it) => {
        const nombre = isEN ? (it.nombre_en || it.nombre) : it.nombre;
        const desc = isEN ? (it.descripcion_en || it.descripcion) : it.descripcion;
        const aler = it.alergenos ? ` (${escapeHtml(it.alergenos)})` : '';
        const descHtml = desc || aler ? `<p>${escapeHtml(desc)}${aler}</p>` : '';
        const dietAttrs = dietDataAttrs(it);
        const id = menuItemId(usedIds, cat.id, it.nombre);
        return `<div class="menu__item" id="${id}" tabindex="0" role="button"${dietAttrs}${cartaImgAttr(it)}><div class="menu__name"><span class="menu__title">${escapeHtml(nombre)}${dietIconsHtml(it, isEN)}</span> <span class="price">${escapeHtml(it.precio || '')}</span></div>${descHtml}</div>`;
      };
      // Si la categoría no tiene subcategorías (una sola columna de origen),
      // se reparte en 2 columnas visuales a mano para no dejar media carta en blanco.
      if (cat.subcats.size === 1) {
        const [[subNombre, items]] = cat.subcats;
        const mitad = Math.ceil(items.length / 2);
        const columnas = items.length > 1 ? [items.slice(0, mitad), items.slice(mitad)] : [items];
        columnas.forEach((colItems, idx) => {
          html += '<div class="menu__col">';
          if (subNombre && idx === 0) html += `<p class="menu__cat">${escapeHtml(subNombre)}</p>`;
          html += colItems.map(renderItem).join('');
          html += '</div>';
        });
      } else {
        cat.subcats.forEach((items, subNombre) => {
          html += '<div class="menu__col">';
          if (subNombre) html += `<p class="menu__cat">${escapeHtml(subNombre)}</p>`;
          html += items.map(renderItem).join('');
          html += '</div>';
        });
      }
      html += '</div>';
      panel.innerHTML = html;
      menuEl.insertBefore(panel, legal || null);
    });

    bindMenuTabs();
    aplicarFiltrosCarta();
    abrirFichaDesdeHash();
  }

  function bindMenuTabs() {
    const tabs = menuEl.querySelectorAll('.menu__tab');
    const panels = menuEl.querySelectorAll('.menu__panel');
    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        tabs.forEach((t) => t.classList.toggle('is-active', t === tab));
        panels.forEach((p) => p.classList.toggle('is-active', p.dataset.panel === tab.dataset.tab));
      });
    });
  }

  const sep = CARTA_SHEET_CSV_URL.includes('?') ? '&' : '?';
  fetch(`${CARTA_SHEET_CSV_URL}${sep}v=${Date.now()}`)
    .then((r) => { if (!r.ok) throw new Error('carta sheet no disponible'); return r.text(); })
    .then(csvToObjects)
    .then(renderCarta)
    .catch(() => { /* si algo falla, se queda la carta estática del HTML tal cual */ });
})();


// ---------- Eventos: pestañas Talleres / Proponer + formulario por WhatsApp ----------
(function () {
  const tabs = document.querySelectorAll('.eventos__tab');
  const panels = document.querySelectorAll('.eventos__panel');
  if (!tabs.length) return;
  function mostrar(nombre) {
    tabs.forEach((t) => t.classList.toggle('is-active', t.dataset.panel === nombre));
    panels.forEach((p) => p.classList.toggle('is-active', p.dataset.panel === nombre));
  }
  tabs.forEach((t) => t.addEventListener('click', () => mostrar(t.dataset.panel)));
  if (location.hash === '#proponer') mostrar('proponer');

  const form = document.getElementById('proponerForm');
  const status = document.getElementById('proponerStatus');
  if (!form) return;

  initDatePicker(document.getElementById('proponerFechaTxt'), document.getElementById('proponerFecha'));
  const propPrefijo = document.getElementById('proponerPrefijo');
  const propTelefono = document.getElementById('proponerTelefono');
  initTelefono(propPrefijo, propTelefono);

  // Horas cada 30 min, de 16:00 a 20:00 (los eventos son a partir de las 16:00).
  const horaSel = document.getElementById('proponerHora');
  for (let h = 16; h <= 20; h += 0.5) {
    const txt = `${String(Math.floor(h)).padStart(2, '0')}:${h % 1 ? '30' : '00'}`;
    horaSel.add(new Option(txt, txt));
  }

  // Personas: de 6 a 50 y "50+" (grupos de menos se reservan como mesa).
  const persSel = document.getElementById('proponerPersonas');
  for (let n = 6; n <= 50; n++) persSel.add(new Option(String(n), String(n)));
  persSel.add(new Option('50+', '50+'));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const d = new FormData(form);
    const v = (k) => (d.get(k) || '').toString().trim();
    if (!v('fecha')) {
      status.className = 'reservas__status reservas__status--error';
      status.textContent = L3('Elige una fecha.', 'Please pick a date.', 'Оберіть дату.');
      status.hidden = false;
      return;
    }
    const privado = v('tipo') === 'privado';
    const L = msgEN
      ? { hi: "Hi AURA! I'd like to get in touch about an event.", t: 'Request', tv: privado ? 'Book the venue privately (from 4pm)' : 'Suggest an activity open to the public', n: 'Name', c: 'Phone', a: 'Activity', f: 'Date and time', p: 'People', d: 'Idea' }
      : { hi: '¡Hola AURA! Me gustaría hablar con vosotros sobre un evento.', t: 'Solicitud', tv: privado ? 'Reservar el espacio en privado (a partir de las 16:00)' : 'Proponer una actividad abierta al público', n: 'Nombre', c: 'Teléfono', a: 'Actividad', f: 'Fecha y hora', p: 'Personas', d: 'Propuesta' };
    const lineas = [L.hi, `${L.t}: ${L.tv}`, `${L.n}: ${v('nombre')}`, `${L.c}: ${propPrefijo.value} ${propTelefono.value}`, `${L.a}: ${v('actividad')}`];
    const [y, m, dd] = v('fecha').split('-');
    lineas.push(`${L.f}: ${dd}/${m}/${y} ${v('hora')}`);
    lineas.push(`${L.p}: ${v('personas')}`);
    lineas.push(`${L.d}: ${v('descripcion')}`);
    const url = `https://wa.me/34612422574?text=${encodeURIComponent(lineas.join('\n'))}`;
    window.open(url, '_blank', 'noopener');
    status.className = 'reservas__status reservas__status--ok';
    status.innerHTML = L3(
      `Abriendo WhatsApp con tu propuesta… si no se abre, <a href="${url}" target="_blank" rel="noopener">pulsa aquí</a>.`,
      `Opening WhatsApp with your proposal… if it doesn't open, <a href="${url}" target="_blank" rel="noopener">tap here</a>.`,
      `Відкриваємо WhatsApp з вашою пропозицією… Якщо не відкрилося, <a href="${url}" target="_blank" rel="noopener">натисніть тут</a>.`);
    status.hidden = false;
  });
})();

// ---------- Vídeo del hero: algunos móviles (modo ahorro de batería, ahorro de datos) ----------
// bloquean el autoplay. Se reintenta al cargar y, si sigue bloqueado, con el primer toque.
(function () {
  const v = document.querySelector('.hero__video');
  if (!v) return;
  v.muted = true;
  v.setAttribute('webkit-playsinline', '');
  const intentar = () => v.play().catch(() => {});
  intentar();
  if (v.paused) {
    ['touchstart', 'click', 'scroll'].forEach((ev) => document.addEventListener(ev, () => { if (v.paused) intentar(); }, { once: true, passive: true }));
  }
})();

// ---- Canal de comunicación de acoso (acoso.html / en-acoso.html) ----
// Endpoint del Apps Script de scripts/apps-script-acoso.gs. Vacío = canal sin activar.
const ACOSO_APPS_SCRIPT_URL = '';
(() => {
  const form = document.getElementById('acosoForm');
  if (!form) return;
  const en = document.documentElement.lang === 'en';
  const tx = en ? {
    empty: 'Tell us what happened so we can send it.', priv: 'Please confirm you have read the data processing information.',
    net: "We couldn't send it. Try again or use another way to get in touch.", off: 'The channel is not active yet. Please use another way to get in touch.',
    sending: 'Sending…', ok: 'Your report has been sent successfully.', ref: 'Keep this reference:',
  } : {
    empty: 'Cuéntanos qué ha ocurrido para poder enviarla.', priv: 'Marca que has leído la información sobre el tratamiento de datos.',
    net: 'No hemos podido enviarla. Inténtalo de nuevo o utiliza otra vía de contacto.', off: 'El canal todavía no está activo. Usa otra vía de contacto.',
    sending: 'Enviando…', ok: 'Tu comunicación se ha enviado correctamente.', ref: 'Conserva esta referencia:',
  };
  const abrir = document.getElementById('acosoAbrir');
  const panel = document.getElementById('acosoPanel');
  const mostrar = () => {
    panel.hidden = false;
    abrir.setAttribute('aria-expanded', 'true');
    panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  abrir.addEventListener('click', mostrar);
  if (location.hash === '#comunicar') panel.hidden = false;
  const status = document.getElementById('acosoStatus');
  const btn = form.querySelector('button[type="submit"]');
  const setStatus = (tipo, texto) => {
    status.className = 'reservas__status reservas__status--' + tipo;
    status.textContent = texto;
    status.hidden = false;
  };
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = new FormData(form);
    if (!String(d.get('que') || '').trim()) return setStatus('error', tx.empty);
    if (!document.getElementById('acosoPriv').checked) return setStatus('error', tx.priv);
    if (d.get('web')) return; // honeypot
    if (!ACOSO_APPS_SCRIPT_URL) return setStatus('error', tx.off);
    btn.disabled = true;
    setStatus('info', tx.sending);
    fetch(ACOSO_APPS_SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        que: d.get('que'), cuando: d.get('cuando'), continua: d.get('continua'),
        personas: d.get('personas'), urgente: d.get('urgente') ? 'sí' : 'no', contacto: d.get('contacto'),
        idioma: en ? 'en' : 'es',
      }),
    })
      .then((r) => r.json())
      .then((res) => {
        if (!res.ok) throw new Error(res.error || 'error');
        setStatus('ok', `${tx.ok} ${tx.ref} ${res.ref}`);
        form.reset();
      })
      .catch(() => setStatus('error', tx.net))
      .finally(() => { btn.disabled = false; });
  });
})();

// ---- Selector de idioma desplegable (cartas ES/EN/UK) ----
(() => {
  const menu = document.getElementById('langMenu');
  if (!menu) return;
  const btn = menu.querySelector('.lang__btn');
  const list = menu.querySelector('.lang__list');
  const set = (abierto) => { list.hidden = !abierto; btn.setAttribute('aria-expanded', String(abierto)); };
  btn.addEventListener('click', (e) => { e.stopPropagation(); set(list.hidden); });
  document.addEventListener('click', (e) => { if (!menu.contains(e.target)) set(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { set(false); btn.focus(); } });
})();
