const TOKEN_KEY = "bibliotecaToken";
const USER_KEY = "bibliotecaUsuario";

const formLogin = document.getElementById("form-login");
const alertaLogin = document.getElementById("login-alerta");
const btnLogin = document.getElementById("btn-login");
const PAGINA_INICIAL = {
  Administrador: "index.html",
  Bibliotecario: "catalogo.html",
};

function obtenerUsuarioGuardado() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY) || "null");
  } catch (error) {
    return null;
  }
}

function obtenerPaginaInicial(usuario) {
  return PAGINA_INICIAL[usuario?.rol] || "index.html";
}

function mostrarError(mensaje) {
  if (!alertaLogin) return;
  alertaLogin.textContent = mensaje;
  alertaLogin.classList.remove("d-none");
}

function limpiarError() {
  alertaLogin?.classList.add("d-none");
}

async function cargarIdentidadInstitucional() {
  try {
    const respuesta = await fetch("/api/configuracion/publica");
    const cfg = await respuesta.json().catch(() => ({}));
    if (!respuesta.ok) return;

    const nombre = document.getElementById("login-nombre-institucion");
    const campus = document.getElementById("login-campus");
    const logo = document.getElementById("login-logo-institucional");

    if (nombre && cfg.nombre_institucion) {
      nombre.textContent = cfg.nombre_institucion;
    }

    if (campus && cfg.campus) {
      campus.textContent = cfg.campus;
    }

    if (logo && cfg.logo_institucional) {
      logo.innerHTML = `<img src="${cfg.logo_institucional}" alt="Logo institucional" />`;
    }
  } catch (error) {
    console.error("❌ Error al cargar identidad institucional:", error);
  }
}

document.addEventListener("DOMContentLoaded", cargarIdentidadInstitucional);

if (localStorage.getItem(TOKEN_KEY)) {
  window.location.replace(obtenerPaginaInicial(obtenerUsuarioGuardado()));
}

formLogin?.addEventListener("submit", async (event) => {
  event.preventDefault();
  limpiarError();

  const correo = document.getElementById("correo")?.value.trim();
  const contrasena = document.getElementById("contrasena")?.value || "";

  if (!correo || !contrasena) {
    mostrarError("Ingresa correo y contraseña.");
    return;
  }

  btnLogin.disabled = true;
  btnLogin.innerHTML =
    '<span class="spinner-border spinner-border-sm me-2"></span>Ingresando...';

  try {
    const respuesta = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ correo, contrasena }),
    });
    const data = await respuesta.json().catch(() => ({}));

    if (!respuesta.ok) {
      throw new Error(data.error || "No fue posible iniciar sesión.");
    }

    localStorage.setItem(TOKEN_KEY, data.token);
    localStorage.setItem(USER_KEY, JSON.stringify(data.usuario));
    window.location.href = obtenerPaginaInicial(data.usuario);
  } catch (error) {
    mostrarError(error.message);
  } finally {
    btnLogin.disabled = false;
    btnLogin.textContent = "Ingresar";
  }
});
