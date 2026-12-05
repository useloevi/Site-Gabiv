(function () {
  var stage = document.getElementById("carrossel");
  var items = Array.prototype.slice.call(stage.querySelectorAll(".item"));
  var total = items.length;
  var ativo = Math.min(1, total - 1); // começa no ITEM 2, como no Figma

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

  // Setas (desktop)
  stage.querySelector(".seta--next").addEventListener("click", proximo);
  stage.querySelector(".seta--prev").addEventListener("click", anterior);

  // Teclado
  document.addEventListener("keydown", function (e) {
    if (e.key === "ArrowRight") proximo();
    if (e.key === "ArrowLeft") anterior();
  });

  // Arrastar (mobile e mouse). Arrastar para a esquerda = próximo.
  var inicioX = null;
  var arrastou = false;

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

  // Clique nos itens: lateral -> vira o central; central -> escolhe a arte
  items.forEach(function (el, i) {
    el.addEventListener("click", function () {
      if (arrastou) return;
      var pos = el.dataset.pos;
      if (pos === "left") anterior();
      else if (pos === "right") proximo();
      else if (pos === "center") {
        // PRÓXIMA ETAPA: abrir o pedido de upload do logo para esta arte.
        document.dispatchEvent(new CustomEvent("arte:selecionada", { detail: { indice: i } }));
      }
    });
  });

  render();
})();
