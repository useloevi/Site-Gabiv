(function () {
  var SETA_PREV = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>';
  var SETA_NEXT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>';

  var modal = document.getElementById("modal");

  // Cria o comportamento de carrossel para uma área (.stage): setas, teclado e arrastar
  function criarCarrossel(stage, opcoes) {
    var items = Array.prototype.slice.call(stage.querySelectorAll(".item"));
    var total = items.length;
    var ativo = Math.min(1, total - 1); // começa no item do meio, como no Figma
    var inicioX = null;
    var arrastou = false;

    function render() {
      items.forEach(function (el, i) {
        var off = (i - ativo + total) % total;
        var pos = "hidden";
        if (off === 0) pos = "center";
        else if (off === 1) pos = "right";
        else if (off === total - 1) pos = "left";
        el.dataset.pos = pos;
        el.tabIndex = pos === "hidden" ? -1 : 0;
        el.setAttribute("aria-current", pos === "center" ? "true" : "false");
      });
    }

    function proximo()  { ativo = (ativo + 1) % total; render(); }
    function anterior() { ativo = (ativo - 1 + total) % total; render(); }

    // Setas (desktop). No mobile elas ficam escondidas pelo CSS.
    var prev = document.createElement("button");
    prev.className = "seta seta--prev";
    prev.type = "button";
    prev.setAttribute("aria-label", "Anterior");
    prev.innerHTML = SETA_PREV;
    var next = document.createElement("button");
    next.className = "seta seta--next";
    next.type = "button";
    next.setAttribute("aria-label", "Próximo");
    next.innerHTML = SETA_NEXT;
    stage.appendChild(prev);
    stage.appendChild(next);
    prev.addEventListener("click", anterior);
    next.addEventListener("click", proximo);

    // Arrastar (mobile e mouse): para a esquerda = próximo
    stage.addEventListener("pointerdown", function (e) {
      inicioX = e.clientX;
      arrastou = false;
    });
    window.addEventListener("pointerup", function (e) {
      if (inicioX === null) return;
      var dx = e.clientX - inicioX;
      inicioX = null;
      if (Math.abs(dx) > 40) {
        arrastou = true;
        if (dx < 0) proximo(); else anterior();
        setTimeout(function () { arrastou = false; }, 0);
      }
    });
    window.addEventListener("pointercancel", function () { inicioX = null; });

    // Clique: lateral -> vira o central; central -> escolhe
    items.forEach(function (el) {
      el.addEventListener("click", function () {
        if (arrastou) return;
        var pos = el.dataset.pos;
        if (pos === "left") anterior();
        else if (pos === "right") proximo();
        else if (pos === "center" && opcoes.aoEscolher) opcoes.aoEscolher(el);
      });
    });

    render();
    return { stage: stage, proximo: proximo, anterior: anterior };
  }

  var voltar = document.getElementById("voltar");
  var itens = document.getElementById("itens");
  var tituloItens = document.getElementById("titulo-itens");
  var tituloCores = document.getElementById("titulo-cores");
  var navegouPelaPagina = false;
  var variacoes = {};
  var visivel = null; // carrossel de cores na tela (null = tela dos 2 itens)

  // Escolha de uma cor:
  //  - arte com data-espaco (item 2): pede o logotipo e junta ao PDF base
  //  - arte sem data-espaco (item 1): baixa o PDF direto
  function aoEscolherCor(item) {
    document.dispatchEvent(new CustomEvent("arte:selecionada", { detail: { arte: item.dataset.arte } }));
    if (!window.MontarPdf || !item.dataset.pdf) return;
    if (item.dataset.espaco) window.MontarPdf.abrir(item);
    else window.MontarPdf.baixar(item);
  }

  [1, 2].forEach(function (n) {
    var el = document.getElementById("variacao-" + n);
    if (el) variacoes[n] = criarCarrossel(el, { aoEscolher: aoEscolherCor });
  });

  // Tela 1: clicar em um item abre as cores dele
  Array.prototype.forEach.call(document.querySelectorAll(".card"), function (card) {
    card.addEventListener("click", function () {
      navegouPelaPagina = true;
      location.hash = "item-" + card.dataset.item;
    });
  });

  function mostrar(carrossel) {
    var emCores = !!carrossel;
    itens.hidden = emCores;
    tituloItens.hidden = emCores;
    tituloCores.hidden = !emCores;
    voltar.hidden = !emCores;
    Object.keys(variacoes).forEach(function (k) {
      variacoes[k].stage.hidden = variacoes[k] !== carrossel;
    });
    visivel = carrossel || null;
  }

  // O endereço guarda onde o usuário está: (vazio) = os 2 itens, #item-2 = cores do item 2
  function atualizarTela() {
    var m = /^#item-(\d+)$/.exec(location.hash);
    mostrar(m && variacoes[m[1]] ? variacoes[m[1]] : null);
  }

  window.addEventListener("hashchange", atualizarTela);

  voltar.addEventListener("click", function () {
    if (navegouPelaPagina) history.back();
    else location.hash = "";
  });

  // Teclado: setas navegam entre as cores, Esc volta
  document.addEventListener("keydown", function (e) {
    if (e.defaultPrevented) return;     // a janela já tratou esta tecla (ex.: Esc fechou a janela)
    if (modal && !modal.hidden) return; // com a janela aberta, o carrossel fica parado
    if (!visivel) return;
    if (e.key === "ArrowRight") visivel.proximo();
    if (e.key === "ArrowLeft") visivel.anterior();
    if (e.key === "Escape") voltar.click();
  });

  atualizarTela();
})();
