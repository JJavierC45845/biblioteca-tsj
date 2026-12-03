(function () {
  const TOKEN_KEY = "bibliotecaToken";
  const USER_KEY = "bibliotecaUsuario";
  const DEMO_KEY = "demo-biblioteca-v1";
  const paginaLogin = window.location.pathname.endsWith("/login.html");
  const token = localStorage.getItem(TOKEN_KEY);
  const PAGINA_INICIAL = {
    Administrador: "index.html",
    Bibliotecario: "catalogo.html",
  };
  const PAGINAS_BIBLIOTECARIO = new Set([
    "catalogo.html",
    "realizarprestamo.html",
    "prestamos.html",
    "multas.html",
    "caja.html",
    "impresiones.html",
  ]);

  function cerrarSesion() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    window.location.href = "login.html";
  }

  function reiniciarDemo() {
    localStorage.removeItem(DEMO_KEY);
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    window.location.href = "login.html";
  }

  function obtenerUsuario() {
    try {
      return JSON.parse(localStorage.getItem(USER_KEY) || "null");
    } catch (error) {
      return null;
    }
  }

  function esAdministrador() {
    return obtenerUsuario()?.rol === "Administrador";
  }

  function esBibliotecario() {
    return obtenerUsuario()?.rol === "Bibliotecario";
  }

  function obtenerPaginaActual() {
    const segmentos = window.location.pathname.split("/");
    return segmentos[segmentos.length - 1] || "index.html";
  }

  function obtenerPaginaInicial() {
    const rol = obtenerUsuario()?.rol;
    return PAGINA_INICIAL[rol] || "login.html";
  }

  if (!paginaLogin && !token) {
    window.location.replace("login.html");
    return;
  }

  if (!paginaLogin && esBibliotecario()) {
    const paginaActual = obtenerPaginaActual();

    if (!PAGINAS_BIBLIOTECARIO.has(paginaActual)) {
      window.location.replace(PAGINA_INICIAL.Bibliotecario);
      return;
    }
  }

  const fetchOriginal = window.fetch.bind(window);
  window.fetch = async function (input, init = {}) {
    const url =
      typeof input === "string"
        ? input
        : input instanceof Request
          ? input.url
          : "";
    const esApiLocal =
      url.startsWith("/api") || url.startsWith(window.location.origin + "/api");

    if (!esApiLocal) {
      return fetchOriginal(input, init);
    }

    const headers = new Headers(init.headers || {});
    const tokenActual = localStorage.getItem(TOKEN_KEY);

    if (tokenActual) {
      headers.set("Authorization", `Bearer ${tokenActual}`);
    }

    const respuesta = await fetchOriginal(input, { ...init, headers });

    if (respuesta.status === 401 || respuesta.status === 403) {
      cerrarSesion();
    }

    return respuesta;
  };

  document.addEventListener("DOMContentLoaded", () => {
    const sidebar = document.querySelector(".sidebar .nav");
    if (!sidebar || paginaLogin) return;

    const usuario = obtenerUsuario();

    if (esBibliotecario()) {
      sidebar.querySelectorAll('a[href$=".html"]').forEach((enlace) => {
        const pagina = enlace.getAttribute("href")?.split("/").pop();
        if (!PAGINAS_BIBLIOTECARIO.has(pagina)) {
          enlace.remove();
        }
      });
    }

    const separador = document.createElement("hr");
    separador.className = "my-3";

    const sesion = document.createElement("div");
    sesion.className = "px-2 small text-white fw-bold";
    sesion.innerHTML = `
      <div class="fw-bold text-white">${usuario?.nombre || "Sesión activa"}</div>
      <div class="fw-bold text-white">${usuario?.rol || ""}</div>
    `;

    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = "nav-link btn btn-link text-start px-2 mt-2";
    boton.innerHTML = '<i class="bi bi-box-arrow-right"></i> Cerrar sesión';
    boton.addEventListener("click", cerrarSesion);

    const botonDemo = document.createElement("button");
    botonDemo.type = "button";
    botonDemo.className = "nav-link btn btn-link text-start px-2 demo-reset-sidebar";
    botonDemo.innerHTML = '<i class="bi bi-arrow-counterclockwise"></i> Reiniciar demo';
    botonDemo.addEventListener("click", () => {
      if (
        window.confirm(
          "¿Reiniciar la demo? Se borrarán los datos que hayas creado.",
        )
      ) {
        reiniciarDemo();
      }
    });

    sidebar.appendChild(separador);
    sidebar.appendChild(sesion);
    sidebar.appendChild(boton);
    sidebar.appendChild(botonDemo);
  });

  window.BibliotecaAuth = {
    cerrarSesion,
    reiniciarDemo,
    obtenerUsuario,
    esAdministrador,
    esBibliotecario,
    obtenerPaginaInicial,
    token: () => localStorage.getItem(TOKEN_KEY),
  };
})();
