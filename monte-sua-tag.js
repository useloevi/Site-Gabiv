(function () {
  var SETA_PREV = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>';
  var SETA_NEXT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>';

  var carrosseis = [];
  var visivel = null; // carrossel atualmente na tela

  // Cria o comportamento de carrossel para uma área (.stage)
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
    items.forEach(function (el, i) {
      el.addEventListener("click", function () {
        if (arrastou) return;
        var pos = el.dataset.pos;
        if (pos === "left") anterior();
        else if (pos === "right") proximo();
        else if (pos === "center" && opcoes.aoEscolher) opcoes.aoEscolher(el, i);
      });
    });

    render();
    var api = { stage: stage, proximo: proximo, anterior: anterior };
    carrosseis.push(api);
    return api;
  }

  var voltar = document.getElementById("voltar");
  var principal = document.getElementById("principal");
  var variacoes = {};
  var navegouPelaPagina = false;

  // Carrossel principal: clicar no item central abre as variações dele
  var carrosselPrincipal = criarCarrossel(principal, {
    aoEscolher: function (el) {
      navegouPelaPagina = true;
      location.hash = "item-" + el.dataset.variacao;
    }
  });

  // Carrosséis de variações (cores)
  [1, 2, 3].forEach(function (n) {
    var el = document.getElementById("variacao-" + n);
    if (!el) return;
    variacoes[n] = criarCarrossel(el, {
      aoEscolher: function (item, i) {
        var nome = item.dataset.arte || item.textContent.trim();
        document.dispatchEvent(new CustomEvent("arte:selecionada", {
          detail: { arte: n, variacao: nome }
        }));
        // Se a arte tem PDF base, abre a janela de envio do logotipo
        if (item.dataset.pdf && window.MontarPdf) window.MontarPdf.abrir(item);
      }
    });
  });

  function mostrar(carrossel) {
    var todos = [carrosselPrincipal].concat(Object.keys(variacoes).map(function (k) { return variacoes[k]; }));
    todos.forEach(function (c) { c.stage.hidden = c !== carrossel; });
    voltar.hidden = carrossel === carrosselPrincipal;
    visivel = carrossel;
  }

  // O endereço guarda onde o usuário está: (vazio) = artes, #item-2 = variações do item 2
  function atualizarTela() {
    var m = /^#item-(\d+)$/.exec(location.hash);
    var alvo = m && variacoes[m[1]] ? variacoes[m[1]] : carrosselPrincipal;
    mostrar(alvo);
  }

  window.addEventListener("hashchange", atualizarTela);

  voltar.addEventListener("click", function () {
    if (navegouPelaPagina) history.back();
    else location.hash = "";
  });

  // Teclado: setas navegam, Esc volta
  document.addEventListener("keydown", function (e) {
    var modal = document.getElementById("modal");
    if (!visivel || (modal && !modal.hidden)) return; // com a janela aberta, o carrossel fica parado
    if (e.key === "ArrowRight") visivel.proximo();
    if (e.key === "ArrowLeft") visivel.anterior();
    if (e.key === "Escape" && visivel !== carrosselPrincipal) voltar.click();
  });

  atualizarTela();
})();
