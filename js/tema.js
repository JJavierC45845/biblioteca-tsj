(function () {
  const STORAGE_KEY = "bibliotecaTema";
  const VALORES = new Set(["auto", "claro", "oscuro"]);

  function obtenerPreferencia() {
    const guardada = localStorage.getItem(STORAGE_KEY) || "auto";
    return VALORES.has(guardada) ? guardada : "auto";
  }

  function aplicarTema(preferencia = obtenerPreferencia()) {
    if (preferencia === "auto") {
      document.documentElement.removeAttribute("data-theme");
    } else {
      document.documentElement.setAttribute("data-theme", preferencia);
    }

    document.documentElement.dataset.themePreference = preferencia;
  }

  function guardarTema(preferencia) {
    const tema = VALORES.has(preferencia) ? preferencia : "auto";
    localStorage.setItem(STORAGE_KEY, tema);
    aplicarTema(tema);
    window.dispatchEvent(new CustomEvent("biblioteca:tema", { detail: tema }));
  }

  aplicarTema();

  window.BibliotecaTema = {
    obtener: obtenerPreferencia,
    guardar: guardarTema,
    aplicar: aplicarTema,
  };
})();
