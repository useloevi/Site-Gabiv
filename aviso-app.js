/* No navegador embutido do Instagram/Facebook/TikTok o download do PDF é bloqueado.
   Por isso, ao tocar em "Monte sua tag" nesses apps, mostramos um aviso ANTES de abrir a
   página, para a pessoa abrir no navegador do celular sem perder as escolhas. */
(function () {
  var ua = navigator.userAgent || "";
  var emApp = /Instagram|FBAN|FBAV|FB_IAB|FBIOS|TikTok|musical_ly|Bytedance/i.test(ua);
  var android = /Android/i.test(ua);

  var link = document.getElementById("link-tag");
  var aviso = document.getElementById("aviso-app");
  if (!emApp || !link || !aviso) return;

  var chrome = document.getElementById("aviso-chrome");
  var copiar = document.getElementById("aviso-copiar");
  var fechar = document.getElementById("aviso-fechar");
  var fundo = document.getElementById("aviso-fundo");

  // Endereço completo da segunda página
  var destino = new URL(link.getAttribute("href"), location.href);

  if (android) {
    chrome.href = "intent://" + destino.host + destino.pathname + destino.search +
                  "#Intent;scheme=https;package=com.android.chrome;end";
    chrome.hidden = false;
  }

  function abrir() { aviso.hidden = false; }
  function esconder() { aviso.hidden = true; }

  link.addEventListener("click", function (e) {
    e.preventDefault();
    abrir();
  });

  fechar.addEventListener("click", esconder);
  fundo.addEventListener("click", esconder);

  copiar.addEventListener("click", function () {
    var texto = destino.href;
    function ok() {
      copiar.textContent = "Link copiado! Cole no navegador";
      setTimeout(function () { copiar.textContent = "Copiar link"; }, 3500);
    }
    function alternativa() {
      var t = document.createElement("textarea");
      t.value = texto;
      t.style.position = "fixed";
      t.style.opacity = "0";
      document.body.appendChild(t);
      t.select();
      try { document.execCommand("copy"); ok(); } catch (e) {}
      document.body.removeChild(t);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(texto).then(ok, alternativa);
    } else {
      alternativa();
    }
  });
})();
