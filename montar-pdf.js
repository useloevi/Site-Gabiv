/* Janela de envio do logotipo + montagem do PDF final.
   Tudo roda no navegador do cliente: o PDF dele não é enviado para nenhum servidor. */
(function () {
  var PDF_LIB_URL = "vendor/pdf-lib.min.js";

  // Como o logo entra no espaço_logo:
  //   "inteiro"   -> o logo inteiro fica dentro do espaço (nada é cortado)
  //   "preencher" -> o logo ocupa todo o espaço e o que passar é cortado no formato do espaço
  var AJUSTE = "inteiro";

  var LIMITE_MB = 30;

  var modal = document.getElementById("modal");
  var caixa = modal.querySelector(".modal__caixa");
  var drop = document.getElementById("modal-drop");
  var input = document.getElementById("modal-arquivo");
  var estado = document.getElementById("modal-estado");
  var linkBaixar = document.getElementById("modal-baixar");
  var btnFechar = document.getElementById("modal-fechar");
  var aviso = document.getElementById("modal-aviso");
  var btnCompartilhar = document.getElementById("modal-compartilhar");
  var linkAbrir = document.getElementById("modal-abrir");
  var linkChrome = document.getElementById("modal-chrome");
  var titulo = document.getElementById("modal-titulo");

  // Navegador embutido do Instagram / Facebook (costuma bloquear downloads)
  var ua = navigator.userAgent || "";
  var emApp = /Instagram|FBAN|FBAV|FB_IAB|FBIOS/i.test(ua);
  var android = /Android/i.test(ua);
  var toque = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
  var arquivoPronto = null; // File do PDF gerado, para o botão de compartilhar

  var arteAtual = null;     // botão da arte escolhida (tem data-pdf e data-espaco)
  var urlAtual = null;      // endereço temporário do PDF gerado
  var focoAnterior = null;
  var ocupado = false;
  var promessaLib = null;

  function carregarPdfLib() {
    if (window.PDFLib) return Promise.resolve();
    if (!promessaLib) {
      promessaLib = new Promise(function (ok, erro) {
        var s = document.createElement("script");
        s.src = PDF_LIB_URL;
        s.onload = ok;
        s.onerror = function () { promessaLib = null; erro(new Error("Não foi possível carregar o gerador de PDF.")); };
        document.head.appendChild(s);
      });
    }
    return promessaLib;
  }

  function mensagem(texto, tipo) {
    estado.textContent = texto || "";
    estado.dataset.tipo = tipo || "";
  }

  function limparUrl() {
    if (urlAtual) { URL.revokeObjectURL(urlAtual); urlAtual = null; }
    linkBaixar.hidden = true;
    linkBaixar.removeAttribute("href");
    linkAbrir.hidden = true;
    linkAbrir.removeAttribute("href");
    btnCompartilhar.hidden = true;
    linkChrome.hidden = true;
    arquivoPronto = null;
  }

  function abrir(botaoArte) {
    modal.dataset.modo = "logo";
    titulo.textContent = "Envie o seu logotipo";
    arteAtual = botaoArte;
    focoAnterior = document.activeElement;
    limparUrl();
    mensagem("");
    aviso.hidden = !emApp;
    input.value = "";
    ocupado = false;
    drop.classList.remove("drop--ocupado", "drop--arrastando");
    modal.hidden = false;
    document.documentElement.classList.add("modal-aberto");
    carregarPdfLib().catch(function () {}); // já deixa o gerador pronto
    input.focus();
  }

  // Item 1: baixa o PDF pronto, sem logotipo
  function baixar(botaoArte) {
    arteAtual = botaoArte;
    focoAnterior = document.activeElement;
    limparUrl();
    var caminho = botaoArte.dataset.pdf;
    var nome = caminho.split("/").pop();

    modal.dataset.modo = "direto";
    titulo.textContent = "Seu PDF está pronto";
    aviso.hidden = !emApp;
    mensagem("O download do seu PDF começou. Se não começar sozinho, toque em “Baixar o PDF”.", "ok");
    ocupado = false;

    linkBaixar.href = caminho;
    linkBaixar.download = nome;
    linkBaixar.hidden = false;
    if (emApp) {
      linkAbrir.href = caminho;
      linkAbrir.hidden = false;
      if (android) {
        linkChrome.href = "intent://" + location.host + location.pathname + location.search +
                          "#Intent;scheme=https;package=com.android.chrome;end";
        linkChrome.hidden = false;
      }
    }

    modal.hidden = false;
    document.documentElement.classList.add("modal-aberto");
    btnFechar.focus();
    try { linkBaixar.click(); } catch (e) {} // dentro do toque do usuário: o celular costuma permitir
  }

  function fechar() {
    if (modal.hidden) return;
    modal.hidden = true;
    document.documentElement.classList.remove("modal-aberto");
    limparUrl();
    if (focoAnterior && focoAnterior.focus) focoAnterior.focus();
  }

  // Opções extras para celular e para o navegador do Instagram
  function mostrarOpcoesExtras(blob, nome) {
    arquivoPronto = null;
    try { arquivoPronto = new File([blob], nome, { type: "application/pdf" }); } catch (e) {}

    var podeCompartilhar = !!(arquivoPronto && navigator.canShare && navigator.share &&
                              navigator.canShare({ files: [arquivoPronto] }));
    if (podeCompartilhar && (emApp || toque)) btnCompartilhar.hidden = false;

    if (emApp) {
      linkAbrir.href = urlAtual;
      linkAbrir.hidden = false;
      if (android) {
        linkChrome.href = "intent://" + location.host + location.pathname + location.search +
                          "#Intent;scheme=https;package=com.android.chrome;end";
        linkChrome.hidden = false;
      }
    }
  }

  btnCompartilhar.addEventListener("click", function () {
    if (!arquivoPronto) return;
    navigator.share({ files: [arquivoPronto], title: "Minha etiqueta Gabiv" }).catch(function () {});
  });

  // ---------- leitura do arquivo ----------
  function ehPdf(buf) {
    var cab = new Uint8Array(buf.slice(0, 1024));
    var txt = "";
    for (var i = 0; i < cab.length; i++) txt += String.fromCharCode(cab[i]);
    return txt.indexOf("%PDF-") !== -1;
  }

  function receber(arquivo) {
    if (ocupado || !arquivo) return;
    var nomeOk = /\.pdf$/i.test(arquivo.name) || arquivo.type === "application/pdf";
    if (!nomeOk) { mensagem("Envie o logotipo em PDF.", "erro"); return; }
    if (arquivo.size > LIMITE_MB * 1024 * 1024) {
      mensagem("O arquivo é grande demais (máximo de " + LIMITE_MB + " MB).", "erro");
      return;
    }

    ocupado = true;
    drop.classList.add("drop--ocupado");
    limparUrl();
    mensagem("Gerando o seu PDF…", "info");

    arquivo.arrayBuffer()
      .then(function (buf) {
        if (!ehPdf(buf)) throw new Error("Esse arquivo não parece ser um PDF válido.");
        return carregarPdfLib().then(function () { return montar(buf); });
      })
      .then(function (bytes) {
        var blob = new Blob([bytes], { type: "application/pdf" });
        urlAtual = URL.createObjectURL(blob);
        var nome = "gabiv_" + (arteAtual.dataset.arte || "arte") + "_com_logo.pdf";
        linkBaixar.href = urlAtual;
        linkBaixar.download = nome;
        linkBaixar.hidden = false;
        mostrarOpcoesExtras(blob, nome);
        mensagem("Pronto! Seu PDF foi gerado. Se o download não começar sozinho, toque em “Baixar o PDF”.", "ok");
        // Download automático. Alguns navegadores de celular só permitem baixar com um toque
        // do usuário; por isso o botão “Baixar o PDF” fica sempre visível como garantia.
        try { linkBaixar.click(); } catch (e) {}
      })
      .catch(function (e) {
        mensagem(e && e.message ? e.message : "Não foi possível gerar o PDF. Tente outro arquivo.", "erro");
      })
      .then(function () {
        ocupado = false;
        drop.classList.remove("drop--ocupado");
        input.value = "";
      });
  }

  // ---------- montagem do PDF ----------
  function lerEspaco(botao) {
    var v = (botao.dataset.espaco || "").split(",").map(parseFloat);
    if (v.length !== 4 || v.some(isNaN)) throw new Error("Medidas do espaço do logo não configuradas.");
    return { x: v[0], y: v[1], w: v[2], h: v[3] }; // frações da peça, a partir do canto superior esquerdo
  }

  function montar(logoBuf) {
    var L = window.PDFLib;
    var esp = lerEspaco(arteAtual);

    return fetch(arteAtual.dataset.pdf, { cache: "no-cache" })
      .then(function (r) {
        if (!r.ok) throw new Error("Não foi possível carregar o PDF base desta arte.");
        return r.arrayBuffer();
      })
      .then(function (baseBuf) {
        return L.PDFDocument.load(baseBuf).then(function (base) {
          return L.PDFDocument.load(logoBuf).catch(function () {
            throw new Error("Não consegui abrir esse PDF. Ele pode estar protegido por senha ou danificado.");
          }).then(function (logoDoc) {
            if (logoDoc.getPageCount() < 1) throw new Error("O PDF enviado não tem páginas.");
            return base.embedPdf(logoDoc, [0]).then(function (lista) {
              var logo = lista[0];
              var pagina = base.getPage(0);
              var tam = pagina.getSize();
              var W = tam.width, H = tam.height;

              // Espaço do logo (elipse) em pontos; o PDF conta o Y a partir de baixo
              var rx = (esp.w * W) / 2;
              var ry = (esp.h * H) / 2;
              var cx = (esp.x + esp.w / 2) * W;
              var cy = H - (esp.y + esp.h / 2) * H;

              var lw = logo.width, lh = logo.height;
              var escala;
              if (AJUSTE === "preencher") {
                escala = Math.max((2 * rx) / lw, (2 * ry) / lh);
              } else {
                // maior tamanho em que os 4 cantos do logo ainda ficam dentro da elipse
                escala = 1 / Math.sqrt(Math.pow(lw / (2 * rx), 2) + Math.pow(lh / (2 * ry), 2));
              }
              var w = lw * escala, h = lh * escala;

              if (AJUSTE === "preencher") {
                var k = 0.5522847498;
                pagina.pushOperators(
                  L.pushGraphicsState(),
                  L.moveTo(cx + rx, cy),
                  L.appendBezierCurve(cx + rx, cy + k * ry, cx + k * rx, cy + ry, cx, cy + ry),
                  L.appendBezierCurve(cx - k * rx, cy + ry, cx - rx, cy + k * ry, cx - rx, cy),
                  L.appendBezierCurve(cx - rx, cy - k * ry, cx - k * rx, cy - ry, cx, cy - ry),
                  L.appendBezierCurve(cx + k * rx, cy - ry, cx + rx, cy - k * ry, cx + rx, cy),
                  L.closePath(),
                  L.clip(),
                  L.endPath()
                );
              }

              pagina.drawPage(logo, { x: cx - w / 2, y: cy - h / 2, width: w, height: h });

              if (AJUSTE === "preencher") pagina.pushOperators(L.popGraphicsState());

              return base.save();
            });
          });
        });
      });
  }

  // ---------- eventos da janela ----------
  input.addEventListener("change", function () { receber(input.files && input.files[0]); });

  ["dragenter", "dragover"].forEach(function (nome) {
    drop.addEventListener(nome, function (e) {
      e.preventDefault();
      if (!ocupado) drop.classList.add("drop--arrastando");
    });
  });
  ["dragleave", "drop"].forEach(function (nome) {
    drop.addEventListener(nome, function (e) {
      e.preventDefault();
      drop.classList.remove("drop--arrastando");
    });
  });
  drop.addEventListener("drop", function (e) {
    var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    receber(f);
  });

  // Soltar um arquivo fora da área não deve abrir o PDF no navegador
  ["dragover", "drop"].forEach(function (nome) {
    window.addEventListener(nome, function (e) { if (!modal.hidden) e.preventDefault(); });
  });

  btnFechar.addEventListener("click", fechar);
  modal.querySelector("[data-fechar]").addEventListener("click", fechar);

  document.addEventListener("keydown", function (e) {
    if (modal.hidden) return;
    if (e.key === "Escape") { e.preventDefault(); fechar(); }
    if (e.key === "Tab") { // mantém o foco dentro da janela
      var foco = caixa.querySelectorAll("button, a[href], input");
      var lista = Array.prototype.filter.call(foco, function (el) { return !el.hidden && el.offsetParent !== null || el === input; });
      if (!lista.length) return;
      var primeiro = lista[0], ultimo = lista[lista.length - 1];
      if (e.shiftKey && document.activeElement === primeiro) { e.preventDefault(); ultimo.focus(); }
      else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primeiro.focus(); }
    }
  });

  window.MontarPdf = { abrir: abrir, baixar: baixar, fechar: fechar };
})();
