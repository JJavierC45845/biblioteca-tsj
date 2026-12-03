(function () {
  function asegurarDialogoSistema() {
    let dialogo = document.getElementById("dialogo-sistema");

    if (!dialogo) {
      dialogo = document.createElement("div");
      dialogo.id = "dialogo-sistema";
      dialogo.className = "dialogo-sistema";
      dialogo.innerHTML = `
        <div class="dialogo-sistema-backdrop"></div>
        <div class="dialogo-sistema-card" role="dialog" aria-modal="true" aria-labelledby="dialogo-sistema-titulo">
          <div class="dialogo-sistema-icono">
            <i class="bi bi-info-circle"></i>
          </div>
          <div class="dialogo-sistema-contenido">
            <h5 id="dialogo-sistema-titulo">Biblioteca TSJ</h5>
            <p id="dialogo-sistema-mensaje"></p>
          </div>
          <div class="dialogo-sistema-acciones">
            <button type="button" class="btn-dialogo secundario" data-dialogo-accion="cancelar">
              Cancelar
            </button>
            <button type="button" class="btn-dialogo primario" data-dialogo-accion="aceptar">
              Aceptar
            </button>
          </div>
        </div>
      `;
      document.body.appendChild(dialogo);
    }

    return dialogo;
  }

  function abrirDialogoSistema({
    titulo = "Biblioteca TSJ",
    mensaje,
    tipo = "info",
    confirmar = false,
    textoAceptar = "Aceptar",
    textoCancelar = "Cancelar",
  }) {
    return new Promise((resolve) => {
      const dialogo = asegurarDialogoSistema();
      const icono = dialogo.querySelector(".dialogo-sistema-icono i");
      const tituloEl = dialogo.querySelector("#dialogo-sistema-titulo");
      const mensajeEl = dialogo.querySelector("#dialogo-sistema-mensaje");
      const btnAceptar = dialogo.querySelector('[data-dialogo-accion="aceptar"]');
      const btnCancelar = dialogo.querySelector(
        '[data-dialogo-accion="cancelar"]',
      );

      const iconos = {
        info: "bi-info-circle",
        exito: "bi-check-circle",
        advertencia: "bi-exclamation-triangle",
        error: "bi-x-circle",
      };

      dialogo.className = `dialogo-sistema activo tipo-${tipo}`;
      icono.className = `bi ${iconos[tipo] || iconos.info}`;
      tituloEl.textContent = titulo;
      mensajeEl.textContent = mensaje || "";
      btnAceptar.textContent = textoAceptar;
      btnCancelar.textContent = textoCancelar;
      btnCancelar.hidden = !confirmar;

      const cerrar = (valor) => {
        dialogo.classList.remove("activo");
        btnAceptar.removeEventListener("click", aceptar);
        btnCancelar.removeEventListener("click", cancelar);
        dialogo.removeEventListener("click", cerrarDesdeFondo);
        document.removeEventListener("keydown", cerrarConEscape);
        resolve(valor);
      };

      const aceptar = () => cerrar(true);
      const cancelar = () => cerrar(false);
      const cerrarDesdeFondo = (event) => {
        if (event.target.classList.contains("dialogo-sistema-backdrop")) {
          cerrar(false);
        }
      };
      const cerrarConEscape = (event) => {
        if (event.key === "Escape") cerrar(false);
      };

      btnAceptar.addEventListener("click", aceptar);
      btnCancelar.addEventListener("click", cancelar);
      dialogo.addEventListener("click", cerrarDesdeFondo);
      document.addEventListener("keydown", cerrarConEscape);
      btnAceptar.focus();
    });
  }

  window.BibliotecaUI = {
    alerta(mensaje, opciones = {}) {
      return abrirDialogoSistema({
        mensaje,
        titulo: opciones.titulo || "Biblioteca TSJ",
        tipo: opciones.tipo || "info",
        textoAceptar: opciones.textoAceptar || "Aceptar",
      });
    },
    confirmar(mensaje, opciones = {}) {
      return abrirDialogoSistema({
        mensaje,
        titulo: opciones.titulo || "Confirmar acción",
        tipo: opciones.tipo || "advertencia",
        confirmar: true,
        textoAceptar: opciones.textoAceptar || "Aceptar",
        textoCancelar: opciones.textoCancelar || "Cancelar",
      });
    },
  };

  window.alert = (mensaje) => window.BibliotecaUI.alerta(String(mensaje));

  async function cargarIdentidadInstitucional() {
    const logos = document.querySelectorAll(".sidebar .logo");
    if (!logos.length) return;

    try {
      const respuesta = await fetch("/api/configuracion/publica");
      const cfg = await respuesta.json().catch(() => ({}));
      if (!respuesta.ok) return;

      logos.forEach((logo) => {
        logo.innerHTML = cfg.logo_institucional
          ? `<img src="${cfg.logo_institucional}" alt="Logo institucional" /> <span>${cfg.campus || "Biblioteca"}</span>`
          : `📚 Biblioteca <span>${cfg.campus || "TSJ"}</span>`;
      });
    } catch (error) {
      console.error("❌ Error al cargar identidad institucional:", error);
    }
  }

  document.addEventListener("DOMContentLoaded", cargarIdentidadInstitucional);

  const panelNotificaciones = document.querySelector(
    "#panel-lateral-notificaciones",
  );
  const botonNotificaciones = document.getElementById("boton-notificaciones");

  if (!panelNotificaciones || !botonNotificaciones) return;

  function formatearFecha(fechaIso) {
    if (!fechaIso) return "";
    const fecha = new Date(fechaIso);
    if (Number.isNaN(fecha.getTime())) return "";

    return fecha.toLocaleDateString("es-MX", {
      day: "2-digit",
      month: "short",
    });
  }

  function crearBadge(total) {
    let badge = botonNotificaciones.querySelector(".notificaciones-badge");

    if (!badge) {
      badge = document.createElement("span");
      badge.className = "notificaciones-badge";
      botonNotificaciones.appendChild(badge);
    }

    badge.textContent = total;
    badge.hidden = total <= 0;
    botonNotificaciones.classList.toggle("sin-notificaciones", total <= 0);
  }

  function renderizarCargando() {
    panelNotificaciones.innerHTML = `
      <div class="notificaciones-header">
        <h4 class="mb-0">Notificaciones</h4>
        <span>Max. 6</span>
      </div>
      <p class="notificaciones-estado">Cargando alertas prioritarias...</p>
    `;
  }

  function renderizarVacio() {
    panelNotificaciones.innerHTML = `
      <div class="notificaciones-header">
        <h4 class="mb-0">Notificaciones</h4>
        <span>0 pendientes</span>
      </div>
      <div class="notificaciones-vacio">
        <i class="bi bi-check-circle"></i>
        <strong>Todo en orden</strong>
        <p>No hay alertas prioritarias por atender.</p>
      </div>
    `;
  }

  function renderizarNotificaciones(notificaciones) {
    if (!notificaciones.length) {
      renderizarVacio();
      return;
    }

    const items = notificaciones
      .map((n) => {
        const fecha = formatearFecha(n.fecha);

        return `
          <a class="notification-item prioridad-${n.prioridad}" href="${n.enlace}">
            <span class="notification-icon">
              <i class="bi ${n.icono || "bi-bell"}"></i>
            </span>
            <span class="notification-content">
              <strong>${n.titulo}</strong>
              <p>${n.descripcion}</p>
              ${fecha ? `<small>${fecha}</small>` : ""}
            </span>
          </a>
        `;
      })
      .join("");

    panelNotificaciones.innerHTML = `
      <div class="notificaciones-header">
        <h4 class="mb-0">Notificaciones</h4>
        <span>${notificaciones.length} prioritarias</span>
      </div>
      <div class="notificaciones-lista">${items}</div>
    `;
  }

  async function cargarNotificaciones() {
    renderizarCargando();

    try {
      const respuesta = await fetch("/api/notificaciones?limite=6");
      const data = await respuesta.json().catch(() => ({}));

      if (!respuesta.ok) {
        throw new Error(data.error || "No se pudieron cargar las alertas.");
      }

      const notificaciones = Array.isArray(data.notificaciones)
        ? data.notificaciones
        : [];

      crearBadge(notificaciones.length);
      renderizarNotificaciones(notificaciones);
    } catch (error) {
      crearBadge(0);
      panelNotificaciones.innerHTML = `
        <div class="notificaciones-header">
          <h4 class="mb-0">Notificaciones</h4>
          <span>Error</span>
        </div>
        <p class="notificaciones-estado">${error.message}</p>
      `;
    }
  }

  botonNotificaciones.addEventListener("click", () => {
    panelNotificaciones.classList.toggle("active");
    cargarNotificaciones();
  });

  document.addEventListener("click", (event) => {
    if (
      !panelNotificaciones.contains(event.target) &&
      !botonNotificaciones.contains(event.target)
    ) {
      panelNotificaciones.classList.remove("active");
    }
  });

  document.addEventListener("DOMContentLoaded", cargarNotificaciones);
})();
