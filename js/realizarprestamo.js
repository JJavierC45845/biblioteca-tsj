// Días máximos de préstamo por rol y tipo de recurso
const diasPrestamoPorRol = {
  Alumno: { Libro: 7, Laptop: 2 },
  Docente: { Libro: 15, Laptop: 5 },
  Bibliotecario: { Libro: 30, Laptop: 10 },
  Administrador: { Libro: 30, Laptop: 10 },
};

// =====================================================
// ESTADO DEL WIZARD
// =====================================================
let pasoActual = 1;
let usuarioSeleccionado = null;
let recursosSeleccionados = [];
let usuarios = [];
let recursos = [];

const iniciales = (nombre) =>
  nombre
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

const claseRol = (rol) =>
  ({
    Administrador: "rol-admin",
    Bibliotecario: "rol-bibliotecario",
    Alumno: "rol-alumno",
    Docente: "rol-docente",
  })[rol] || "rol-alumno";

// =====================================================
// PASO 1: BUSCAR Y SELECCIONAR USUARIO
// =====================================================
const listaUsuarios = document.getElementById("lista-usuarios");
const buscarUsuarioInput = document.getElementById("buscar-usuario");
const tarjetaUsuarioSel = document.getElementById(
  "tarjeta-usuario-seleccionado",
);
const bannerBloqueo = document.getElementById("banner-bloqueo-usuario");
const buscadorUsuarioWrap = document.getElementById("buscador-usuario-wrap");

async function cargarUsuarios() {
  try {
    listaUsuarios.innerHTML =
      '<p class="text-muted p-3 mb-0">Cargando usuarios...</p>';
    const response = await fetch("/api/prestamos/usuarios");
    if (!response.ok) {
      throw new Error("No fue posible cargar los usuarios.");
    }
    usuarios = await response.json();
    renderizarUsuarios();
  } catch (error) {
    listaUsuarios.innerHTML = `<p class="text-muted p-3 mb-0">${error.message}</p>`;
  }
}

function renderizarUsuarios(filtro = "") {
  const texto = filtro.trim().toLowerCase();
  const filtrados = usuarios.filter(
    (u) =>
      u.nombre.toLowerCase().includes(texto) ||
      u.matricula.toLowerCase().includes(texto),
  );

  if (filtrados.length === 0) {
    listaUsuarios.innerHTML =
      '<p class="text-muted p-3 mb-0">No se encontraron usuarios.</p>';
    return;
  }

  listaUsuarios.innerHTML = filtrados
    .map(
      (u) => `
      <div class="resultado-usuario" data-id="${u.id}">
        <div class="resultado-avatar ${claseRol(u.rol)}">${iniciales(u.nombre)}</div>
        <div class="resultado-info">
          <div class="nombre">${u.nombre}</div>
          <div class="detalle">${u.matricula} · ${u.carrera}</div>
        </div>
        <span class="badge-estado ${u.bloqueado ? "bloqueado" : "activo"}">
          ${u.bloqueado ? "Bloqueado" : "Activo"}
        </span>
      </div>
    `,
    )
    .join("");

  listaUsuarios.querySelectorAll(".resultado-usuario").forEach((el) => {
    el.addEventListener("click", () => {
      const usuario = usuarios.find((u) => u.id == el.dataset.id);
      seleccionarUsuario(usuario);
    });
  });
}

function seleccionarUsuario(usuario) {
  if (!usuario) return;

  usuarioSeleccionado = usuario;

  document.getElementById("usuario-sel-nombre").textContent = usuario.nombre;
  document.getElementById("usuario-sel-detalle").textContent =
    `${usuario.matricula} · ${usuario.rol} · ${usuario.carrera}`;

  tarjetaUsuarioSel.style.display = "flex";
  buscadorUsuarioWrap.style.display = "none";

  if (usuario.bloqueado) {
    bannerBloqueo.style.display = "flex";
    document.getElementById("motivo-bloqueo-usuario").textContent =
      usuario.motivoBloqueo || "El usuario tiene adeudos vigentes.";
  } else {
    bannerBloqueo.style.display = "none";
  }

  actualizarBotonSiguiente();
}

document.getElementById("btn-cambiar-usuario").addEventListener("click", () => {
  usuarioSeleccionado = null;
  tarjetaUsuarioSel.style.display = "none";
  bannerBloqueo.style.display = "none";
  buscadorUsuarioWrap.style.display = "block";
  actualizarBotonSiguiente();
});

buscarUsuarioInput.addEventListener("input", (e) =>
  renderizarUsuarios(e.target.value),
);

// =====================================================
// PASO 2: BUSCAR Y SELECCIONAR RECURSOS
// =====================================================
const gridRecursos = document.getElementById("grid-recursos");
const buscarRecursoInput = document.getElementById("buscar-recurso");
const filtroTipoRecurso = document.getElementById("filtro-tipo-recurso");
const tarjetaRecursoSel = document.getElementById(
  "tarjeta-recurso-seleccionado",
);
const buscadorRecursoWrap = document.getElementById("buscador-recurso-wrap");

async function cargarRecursos() {
  try {
    gridRecursos.innerHTML =
      '<p class="text-muted p-3 mb-0">Cargando recursos...</p>';
    const response = await fetch("/api/prestamos/recursos");
    if (!response.ok) {
      throw new Error("No fue posible cargar los recursos disponibles.");
    }
    recursos = await response.json();
    renderizarRecursos();
  } catch (error) {
    gridRecursos.innerHTML = `<p class="text-muted p-3 mb-0">${error.message}</p>`;
  }
}

function renderizarRecursos() {
  const texto = buscarRecursoInput.value.trim().toLowerCase();
  const tipo = filtroTipoRecurso.value;

  const filtrados = recursos.filter((r) => {
    const coincideTexto =
      r.titulo.toLowerCase().includes(texto) ||
      r.detalle.toLowerCase().includes(texto);
    const coincideTipo = tipo === "todos" || r.tipo === tipo;
    return coincideTexto && coincideTipo;
  });

  if (filtrados.length === 0) {
    gridRecursos.innerHTML =
      '<p class="text-muted p-3 mb-0">No se encontraron recursos disponibles.</p>';
    return;
  }

  gridRecursos.innerHTML = filtrados
    .map((r) => {
      const esLibro = r.tipo === "Libro";
      const icono = esLibro ? "bi-book" : "bi-laptop";
      const claseIcono = esLibro ? "book" : "laptop";
      const noDisponibleClase = r.disponible ? "" : "no-disponible";
      const seleccionada = recursosSeleccionados.some(
        (item) => item.id === r.id && item.tipo === r.tipo,
      );
      const claseSeleccionada = seleccionada ? "seleccionado" : "";

      return `
        <div class="recurso-card ${noDisponibleClase} ${claseSeleccionada}" data-id="${r.id}" data-tipo="${r.tipo}">
          <div class="recurso-card-icon ${claseIcono}"><i class="bi ${icono}"></i></div>
          <h6>${r.titulo}</h6>
          <p>${r.detalle}</p>
          <span class="badge-disp ${r.disponible ? "si" : "no"}">
            ${r.disponible ? "Disponible" : "Prestado"}
          </span>
        </div>
      `;
    })
    .join("");

  gridRecursos
    .querySelectorAll(".recurso-card:not(.no-disponible)")
    .forEach((el) => {
      el.addEventListener("click", () => {
        const recurso = recursos.find(
          (r) => r.id == el.dataset.id && r.tipo === el.dataset.tipo,
        );
        alternarSeleccionRecurso(recurso);
      });
    });
}

function alternarSeleccionRecurso(recurso) {
  if (!recurso || !recurso.disponible) return;

  const yaSeleccionado = recursosSeleccionados.some(
    (item) => item.id === recurso.id && item.tipo === recurso.tipo,
  );

  if (yaSeleccionado) {
    recursosSeleccionados = recursosSeleccionados.filter(
      (item) => !(item.id === recurso.id && item.tipo === recurso.tipo),
    );
  } else {
    recursosSeleccionados = [...recursosSeleccionados, recurso];
  }

  actualizarVistaRecursosSeleccionados();
  renderizarRecursos();
  actualizarBotonSiguiente();
}

function actualizarVistaRecursosSeleccionados() {
  if (recursosSeleccionados.length > 0) {
    tarjetaRecursoSel.style.display = "flex";
    document.getElementById("icono-recurso-sel").innerHTML =
      '<i class="bi bi-stack"></i>';
    document.getElementById("recurso-sel-nombre").textContent =
      `${recursosSeleccionados.length} recurso(s) seleccionado(s)`;
    document.getElementById("recurso-sel-detalle").textContent =
      recursosSeleccionados.map((r) => r.titulo).join(", ");
  } else {
    tarjetaRecursoSel.style.display = "none";
  }
}

document.getElementById("btn-cambiar-recurso").addEventListener("click", () => {
  recursosSeleccionados = [];
  actualizarVistaRecursosSeleccionados();
  renderizarRecursos();
  actualizarBotonSiguiente();
});

buscarRecursoInput.addEventListener("input", renderizarRecursos);
filtroTipoRecurso.addEventListener("change", renderizarRecursos);

// =====================================================
// PASO 3: RESUMEN Y CONFIRMACIÓN
// =====================================================
function construirResumen() {
  document.getElementById("resumen-usuario-nombre").textContent =
    usuarioSeleccionado?.nombre || "—";
  document.getElementById("resumen-usuario-detalle").textContent =
    usuarioSeleccionado
      ? `${usuarioSeleccionado.matricula} · ${usuarioSeleccionado.rol}`
      : "—";

  document.getElementById("resumen-recurso-nombre").textContent =
    recursosSeleccionados.length > 0
      ? `${recursosSeleccionados.length} recurso(s)`
      : "—";
  document.getElementById("resumen-recurso-detalle").textContent =
    recursosSeleccionados.length > 0
      ? recursosSeleccionados.map((recurso) => recurso.titulo).join(", ")
      : "—";

  document.getElementById("resumen-recursos-total").textContent =
    recursosSeleccionados.length > 0
      ? `${recursosSeleccionados.length} recurso(s) seleccionado(s)`
      : "—";
  document.getElementById("resumen-recursos-detalle").innerHTML =
    recursosSeleccionados.length > 0
      ? recursosSeleccionados
          .map((recurso) => {
            const dias =
              diasPrestamoPorRol[usuarioSeleccionado?.rol]?.[recurso.tipo] ?? 7;
            return `${recurso.titulo} · ${recurso.tipo} · ${dias} día(s)`;
          })
          .join("<br>")
      : "—";

  const hoy = new Date();
  const formato = (fecha) =>
    fecha.toLocaleDateString("es-MX", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });

  document.getElementById("resumen-fecha-inicio").textContent = formato(hoy);
  document.getElementById("resumen-dias").textContent =
    recursosSeleccionados.length > 0
      ? recursosSeleccionados
          .map((recurso) => {
            const dias =
              diasPrestamoPorRol[usuarioSeleccionado?.rol]?.[recurso.tipo] ?? 7;
            return `${recurso.titulo}: ${dias} día(s)`;
          })
          .join(" · ")
      : "—";
  document.getElementById("resumen-fecha-vencimiento").textContent =
    recursosSeleccionados.length > 0 ? "Se calcula por recurso" : "—";
}

// =====================================================
// NAVEGACIÓN ENTRE PASOS
// =====================================================
const btnAtras = document.getElementById("btn-atras");
const btnSiguiente = document.getElementById("btn-siguiente");
const stepperPasos = document.querySelectorAll(".stepper-paso");

function mostrarPaso(numero) {
  document
    .querySelectorAll(".paso-contenido")
    .forEach((s) => s.classList.remove("activo"));

  if (numero === "exito") {
    document.getElementById("paso-exito").classList.add("activo");
    document.getElementById("nav-pasos").style.display = "none";
    document.getElementById("stepper").style.display = "none";
    return;
  }

  document.getElementById(`paso-${numero}`).classList.add("activo");
  pasoActual = numero;

  stepperPasos.forEach((el) => {
    const n = parseInt(el.dataset.paso, 10);
    el.classList.remove("activo", "completado");
    if (n < numero) el.classList.add("completado");
    if (n === numero) el.classList.add("activo");
  });

  btnAtras.style.visibility = numero === 1 ? "hidden" : "visible";

  if (numero === 3) {
    construirResumen();
    btnSiguiente.innerHTML =
      '<i class="bi bi-check-lg"></i> Confirmar y Registrar Préstamo';
  } else {
    btnSiguiente.innerHTML = 'Continuar <i class="bi bi-arrow-right"></i>';
  }

  actualizarBotonSiguiente();
}

function actualizarBotonSiguiente() {
  if (pasoActual === 1) {
    btnSiguiente.disabled =
      !usuarioSeleccionado || usuarioSeleccionado.bloqueado;
  } else if (pasoActual === 2) {
    btnSiguiente.disabled = recursosSeleccionados.length === 0;
  } else {
    btnSiguiente.disabled = false;
  }
}

btnAtras.addEventListener("click", () => {
  if (pasoActual > 1) mostrarPaso(pasoActual - 1);
});

btnSiguiente.addEventListener("click", () => {
  if (pasoActual < 3) {
    mostrarPaso(pasoActual + 1);
  } else {
    registrarPrestamo();
  }
});

// =====================================================
// REGISTRAR PRÉSTAMO
// =====================================================
async function registrarPrestamo() {
  if (!usuarioSeleccionado || recursosSeleccionados.length === 0) {
    window.alert("Selecciona un usuario y al menos un recurso para continuar.");
    return;
  }

  btnSiguiente.disabled = true;
  btnSiguiente.innerHTML =
    '<span class="spinner-border spinner-border-sm me-2"></span> Registrando...';

  try {
    const response = await fetch("/api/prestamos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id_usuario: usuarioSeleccionado.id,
        recursos: recursosSeleccionados.map((recurso) => recurso.id),
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "No se pudo registrar el préstamo.");
    }

    document.getElementById("exito-folio").textContent =
      data.prestamos?.length > 1
        ? `#${data.prestamos.map((p) => p.id_prestamo).join(", #")}`
        : `#${data.prestamos?.[0]?.id_prestamo || "000000"}`;
    document.getElementById("exito-detalle-texto").textContent =
      `Se registraron ${data.prestamos?.length || 0} préstamo(s) para ${usuarioSeleccionado.nombre}.`;

    await cargarRecursos();
    await cargarUsuarios();
    mostrarPaso("exito");
  } catch (error) {
    window.alert(error.message);
    btnSiguiente.disabled = false;
    btnSiguiente.innerHTML =
      '<i class="bi bi-check-lg"></i> Confirmar y Registrar Préstamo';
  }
}

document.getElementById("btn-ver-prestamos").addEventListener("click", () => {
  window.location.href = "prestamos.html";
});

document
  .getElementById("btn-nuevo-prestamo")
  .addEventListener("click", async () => {
    usuarioSeleccionado = null;
    recursosSeleccionados = [];

    tarjetaUsuarioSel.style.display = "none";
    bannerBloqueo.style.display = "none";
    buscadorUsuarioWrap.style.display = "block";
    buscarUsuarioInput.value = "";
    await cargarUsuarios();

    tarjetaRecursoSel.style.display = "none";
    buscadorRecursoWrap.style.display = "block";
    buscarRecursoInput.value = "";
    filtroTipoRecurso.value = "todos";
    await cargarRecursos();

    document.getElementById("nav-pasos").style.display = "flex";
    document.getElementById("stepper").style.display = "flex";
    mostrarPaso(1);
  });

// Estado inicial
cargarUsuarios();
cargarRecursos();
actualizarBotonSiguiente();
