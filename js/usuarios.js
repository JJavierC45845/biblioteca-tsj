const API_URL = `${window.location.origin}/api`;

const usuarioSesion = window.BibliotecaAuth?.obtenerUsuario?.() || null;

const LIMITE_USUARIOS = 5;
let paginaActualUsuarios = 1;
let filtroRolActual = "todos";
let debounceBusquedaUsuarios = null;
let carrerasDisponibles = [];

// =====================================================
// Referencias del DOM
// =====================================================
const tablaUsuarios = document.getElementById("tabla-usuarios");
const buscarUsuarioInput = document.getElementById("buscar-usuario-input");
const filtroCarreraSelect = document.getElementById("filtro-carrera");
const totalRegistrosSpan = document.getElementById("total-registros");

const formUsuario = document.getElementById("form-usuario");
const usuarioIdInput = document.getElementById("usuario-id");
const modalUsuarioTitulo = document.getElementById("modal-usuario-titulo");
const btnGuardarUsuario = document.getElementById("btn-guardar-usuario");

const campoCarreraAlumno = document.getElementById("campo-carrera-alumno");
const campoCarreraTexto = document.getElementById("campo-carrera-texto");
const usuarioCarreraSelect = document.getElementById("usuario-carrera-select");
const usuarioCarreraBuscar = document.getElementById("usuario-carrera-buscar");
const usuarioCarreraResultados = document.getElementById(
  "usuario-carrera-resultados",
);
const usuarioCarreraTexto = document.getElementById("usuario-carrera-texto");
const ayudaCarreraTexto = document.getElementById("ayuda-carrera-texto");

const modalUsuarioEl = document.getElementById("modal-usuario");
const modalUsuario = new bootstrap.Modal(modalUsuarioEl);

// =====================================================
// Utilidades
// =====================================================
const iniciales = (nombre, apellido) =>
  `${nombre?.[0] ?? ""}${apellido?.[0] ?? ""}`.toUpperCase();

const claseRol = (rol) =>
  ({
    Administrador: "rol-admin",
    Bibliotecario: "rol-biblio",
    Alumno: "rol-alumno",
    Docente: "rol-docente",
  })[rol] || "rol-alumno";

const claseBadgeRol = (rol) =>
  ({
    Administrador: "admin",
    Bibliotecario: "bibliotecario",
    Alumno: "alumno",
    Docente: "docente",
  })[rol] || "alumno";

function nombreCompleto(u) {
  return [u.nombre, u.apellido_paterno, u.apellido_materno]
    .filter(Boolean)
    .join(" ");
}

function escaparHtml(texto = "") {
  return String(texto)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function esUsuarioActual(idUsuario) {
  return Number(idUsuario) === Number(usuarioSesion?.id_usuario);
}

function esAdministradorProtegido(usuario) {
  return usuario?.rol === "Administrador";
}

function actualizarBloqueoSelectorRol(bloquearAdmin) {
  formUsuario.querySelectorAll('input[name="rol"]').forEach((radio) => {
    radio.disabled = bloquearAdmin && radio.value !== "Administrador";
  });
}

function normalizarTexto(texto = "") {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function obtenerCarreraExacta(texto) {
  const valorNormalizado = normalizarTexto(texto.trim());
  return carrerasDisponibles.find(
    (carrera) => normalizarTexto(carrera.nombre) === valorNormalizado,
  );
}

function obtenerCarrerasSugeridas(busqueda) {
  const texto = normalizarTexto(busqueda.trim());

  if (!texto) {
    return carrerasDisponibles.slice(0, 8);
  }

  const palabras = texto.split(/\s+/).filter(Boolean);

  return carrerasDisponibles
    .map((carrera) => {
      const nombre = normalizarTexto(carrera.nombre);
      const empiezaIgual = nombre.startsWith(texto);
      const incluyeTexto = nombre.includes(texto);
      const coincidencias = palabras.filter((palabra) =>
        nombre.includes(palabra),
      ).length;

      return {
        carrera,
        peso: (empiezaIgual ? 3 : 0) + (incluyeTexto ? 2 : 0) + coincidencias,
      };
    })
    .filter((item) => item.peso > 0)
    .sort((a, b) => b.peso - a.peso || a.carrera.nombre.localeCompare(b.carrera.nombre))
    .slice(0, 8)
    .map((item) => item.carrera);
}

function ocultarResultadosCarrera() {
  usuarioCarreraResultados.classList.remove("activo");
  usuarioCarreraResultados.innerHTML = "";
}

function seleccionarCarrera(carrera) {
  usuarioCarreraBuscar.value = carrera?.nombre || "";
  usuarioCarreraSelect.value = carrera?.nombre || "";
  ocultarResultadosCarrera();
}

function mostrarResultadosCarrera() {
  const sugerencias = obtenerCarrerasSugeridas(usuarioCarreraBuscar.value);

  if (!sugerencias.length) {
    usuarioCarreraResultados.innerHTML =
      '<div class="autocomplete-item sin-resultados">Sin coincidencias</div>';
    usuarioCarreraResultados.classList.add("activo");
    return;
  }

  usuarioCarreraResultados.innerHTML = sugerencias
    .map(
      (carrera) => `
        <button
          type="button"
          class="autocomplete-item"
          data-id="${carrera.id_carrera}"
        >
          <strong>${escaparHtml(carrera.nombre)}</strong>
        </button>
      `,
    )
    .join("");
  usuarioCarreraResultados.classList.add("activo");
}

function resolverCarreraSeleccionada() {
  const exacta = obtenerCarreraExacta(usuarioCarreraBuscar.value);

  if (exacta) {
    seleccionarCarrera(exacta);
    return exacta.nombre;
  }

  return usuarioCarreraSelect.value;
}

async function cargarCarreras() {
  try {
    const respuesta = await fetch(`${API_URL}/carreras`);
    if (!respuesta.ok) throw new Error("No se pudieron cargar las carreras.");
    carrerasDisponibles = await respuesta.json();

    const opcionesFiltro = carrerasDisponibles
      .map(
        (carrera) =>
          `<option value="${carrera.nombre}">${carrera.nombre}</option>`,
      )
      .join("");

    filtroCarreraSelect.innerHTML = `
      <option value="todas">Todas las carreras</option>
      ${opcionesFiltro}
    `;
  } catch (error) {
    console.error("❌ Error al cargar carreras:", error);
  }
}

// =====================================================
// RESUMEN (tarjetas superiores)
// =====================================================
async function cargarResumen() {
  try {
    const respuesta = await fetch(`${API_URL}/usuarios/resumen`);
    if (!respuesta.ok) throw new Error("No se pudo cargar el resumen.");
    const data = await respuesta.json();

    document.getElementById("resumen-total").textContent = data.total;
    document.getElementById("resumen-staff").textContent = data.staff;
    document.getElementById("resumen-alumnos-docentes").textContent =
      data.alumnosDocentes;
    document.getElementById("resumen-bloqueados").textContent = data.bloqueados;
  } catch (error) {
    console.error("❌ Error al cargar el resumen de usuarios:", error);
  }
}

// =====================================================
// TABLA PAGINADA (5 por página)
// =====================================================
async function cargarUsuarios(pagina = 1) {
  const params = new URLSearchParams({
    pagina,
    limite: LIMITE_USUARIOS,
    filtro: filtroRolActual,
  });

  if (buscarUsuarioInput.value.trim()) {
    params.set("busqueda", buscarUsuarioInput.value.trim());
  }
  if (filtroCarreraSelect.value && filtroCarreraSelect.value !== "todas") {
    params.set("carrera", filtroCarreraSelect.value);
  }

  try {
    const respuesta = await fetch(`${API_URL}/usuarios?${params.toString()}`);
    if (!respuesta.ok) throw new Error("No se pudieron cargar los usuarios.");
    const data = await respuesta.json();

    paginaActualUsuarios = data.pagina;
    totalRegistrosSpan.textContent = data.total;

    renderizarUsuarios(data.items);
    actualizarPaginadorUsuarios(data.pagina, data.totalPaginas);
  } catch (error) {
    console.error("❌ Error al cargar usuarios:", error);
  }
}

function renderizarUsuarios(items) {
  if (items.length === 0) {
    tablaUsuarios.innerHTML =
      '<tr><td colspan="6" class="text-center text-muted py-4">No se encontraron usuarios.</td></tr>';
    return;
  }

  tablaUsuarios.innerHTML = items
    .map((u) => {
      const bloqueado = u.tiene_multas_vigentes;
      const nombre = nombreCompleto(u);
      const esCuentaActual = esUsuarioActual(u.id_usuario);
      const esAdmin = esAdministradorProtegido(u);
      const bloquearAccionesAcceso = esCuentaActual || esAdmin;
      const tituloAcceso = esCuentaActual
        ? "No puedes modificar tu propio acceso aquí"
        : "Las cuentas Administrador activas están protegidas";

      return `
        <tr>
          <td>
            <div class="usuario-cell">
              <span class="usuario-avatar ${claseRol(u.rol)}">${iniciales(u.nombre, u.apellido_paterno)}</span>
              <div>
                <div class="usuario-nombre">${nombre}</div>
                <div class="usuario-correo">${u.correo_institucional}</div>
              </div>
            </div>
          </td>
          <td class="matricula-cell">${u.numero_control}</td>
          <td>${u.carrera_o_departamento ?? "—"}</td>
          <td><span class="badge-rol ${claseBadgeRol(u.rol)}">${u.rol}</span></td>
          <td><span class="badge-estado ${bloqueado ? "bloqueado" : "activo"}">${bloqueado ? "Bloqueado" : "Activo"}</span></td>
          <td class="text-center">
            <button
              class="btn-accion btn-permisos"
              title="Ver permisos"
              data-bs-toggle="modal"
              data-bs-target="#modal-permisos"
              data-rol="${u.rol}"
              data-nombre="${nombre}"
            >
              <i class="bi bi-shield-check"></i>
            </button>
            <button
              class="btn-accion btn-restablecer-contrasena"
              title="${bloquearAccionesAcceso ? tituloAcceso : "Restablecer contraseña"}"
              data-id="${u.id_usuario}"
              data-nombre="${nombre}"
              ${bloquearAccionesAcceso ? "disabled" : ""}
            >
              <i class="bi bi-key"></i>
            </button>
            <button class="btn-accion btn-editar" title="Editar" data-id="${u.id_usuario}">
              <i class="bi bi-pencil"></i>
            </button>
            <button
              class="btn-accion btn-eliminar"
              title="${bloquearAccionesAcceso ? tituloAcceso : "Eliminar"}"
              data-id="${u.id_usuario}"
              data-nombre="${nombre}"
              ${bloquearAccionesAcceso ? "disabled" : ""}
            >
              <i class="bi bi-trash"></i>
            </button>
          </td>
        </tr>
      `;
    })
    .join("");
}

function actualizarPaginadorUsuarios(pagina, totalPaginas) {
  document.getElementById("pagina-info-usuarios").textContent =
    `Página ${pagina} de ${totalPaginas}`;

  const botonAnterior = document.querySelector(
    "#panel-tabla-usuarios .panel-botones-paginador .anterior, .panel-botones-paginador .anterior",
  );
  const botonSiguiente = document.querySelector(
    ".panel-botones-paginador .siguiente",
  );

  botonAnterior.disabled = pagina <= 1;
  botonSiguiente.disabled = pagina >= totalPaginas;
}

document
  .querySelector(".panel-botones-paginador .anterior")
  .addEventListener("click", () => {
    if (paginaActualUsuarios > 1) cargarUsuarios(paginaActualUsuarios - 1);
  });

document
  .querySelector(".panel-botones-paginador .siguiente")
  .addEventListener("click", () => {
    cargarUsuarios(paginaActualUsuarios + 1);
  });

// Buscador (con debounce)
buscarUsuarioInput.addEventListener("input", () => {
  clearTimeout(debounceBusquedaUsuarios);
  debounceBusquedaUsuarios = setTimeout(() => cargarUsuarios(1), 350);
});

// Filtro de carrera
filtroCarreraSelect.addEventListener("change", () => cargarUsuarios(1));

usuarioCarreraBuscar.addEventListener("input", () => {
  const exacta = obtenerCarreraExacta(usuarioCarreraBuscar.value);
  usuarioCarreraSelect.value = exacta ? exacta.nombre : "";
  mostrarResultadosCarrera();
});

usuarioCarreraBuscar.addEventListener("focus", mostrarResultadosCarrera);

usuarioCarreraBuscar.addEventListener("blur", () => {
  setTimeout(() => {
    resolverCarreraSeleccionada();
    ocultarResultadosCarrera();
  }, 160);
});

usuarioCarreraResultados.addEventListener("click", (event) => {
  const item = event.target.closest(".autocomplete-item[data-id]");
  if (!item) return;

  const carrera = carrerasDisponibles.find(
    (opcion) => Number(opcion.id_carrera) === Number(item.dataset.id),
  );

  if (carrera) {
    seleccionarCarrera(carrera);
  }
});

// Filtros de rol / bloqueados
document.querySelectorAll(".btn-filtro").forEach((btn) => {
  btn.addEventListener("click", () => {
    document
      .querySelectorAll(".btn-filtro")
      .forEach((b) => b.classList.remove("activo"));
    btn.classList.add("activo");
    filtroRolActual = btn.dataset.filtro;
    cargarUsuarios(1);
  });
});

// =====================================================
// MODAL: mostrar/ocultar carrera según el rol seleccionado
// =====================================================
function actualizarCampoCarreraSegunRol() {
  const rolSeleccionado = formUsuario.querySelector(
    'input[name="rol"]:checked',
  )?.value;

  if (rolSeleccionado === "Alumno") {
    campoCarreraAlumno.style.display = "block";
    campoCarreraTexto.style.display = "none";
    usuarioCarreraBuscar.required = true;
    usuarioCarreraTexto.required = false;
  } else {
    campoCarreraAlumno.style.display = "none";
    campoCarreraTexto.style.display = "block";
    usuarioCarreraBuscar.required = false;
    usuarioCarreraTexto.required = false;
    seleccionarCarrera(null);

    if (rolSeleccionado === "Docente") {
      usuarioCarreraTexto.placeholder =
        "Docente (por defecto si se deja vacío)";
      ayudaCarreraTexto.textContent =
        'Opcional. Si se deja vacío, se guardará como "Docente".';
    } else {
      usuarioCarreraTexto.placeholder = "Ej. Biblioteca, Dirección...";
      ayudaCarreraTexto.textContent = "Opcional.";
    }
  }
}

formUsuario.querySelectorAll('input[name="rol"]').forEach((radio) => {
  radio.addEventListener("change", actualizarCampoCarreraSegunRol);
});

// =====================================================
// Abrir modal para NUEVO usuario
// =====================================================
document.getElementById("abrir-modal-usuario").addEventListener("click", () => {
  formUsuario.reset();
  actualizarBloqueoSelectorRol(false);
  usuarioIdInput.value = "";
  seleccionarCarrera(null);
  modalUsuarioTitulo.innerHTML =
    '<i class="bi bi-person-plus"></i> Nuevo Usuario';
  btnGuardarUsuario.textContent = "Guardar usuario";
  formUsuario.querySelector(
    'input[name="rol"][value="Bibliotecario"]',
  ).checked = true;
  actualizarCampoCarreraSegunRol();
});

// =====================================================
// Abrir modal para EDITAR usuario (delegación de eventos)
// =====================================================
tablaUsuarios.addEventListener("click", async (event) => {
  const botonEditar = event.target.closest(".btn-editar");
  const botonEliminar = event.target.closest(".btn-eliminar");
  const botonRestablecer = event.target.closest(".btn-restablecer-contrasena");

  if (botonRestablecer) {
    restablecerContrasena(
      botonRestablecer.dataset.id,
      botonRestablecer.dataset.nombre,
    );
  }

  if (botonEditar) {
    await abrirEdicionUsuario(botonEditar.dataset.id);
  }

  if (botonEliminar) {
    eliminarUsuario(botonEliminar.dataset.id, botonEliminar.dataset.nombre);
  }
});

async function restablecerContrasena(id, nombre) {
  const confirmado = await window.BibliotecaUI.confirmar(
    `¿Restablecer la contraseña de ${nombre}? La contraseña temporal será su número de control.`,
    {
      titulo: "Restablecer contraseña",
      textoAceptar: "Restablecer",
    },
  );

  if (!confirmado) {
    return;
  }

  try {
    const respuesta = await fetch(
      `${API_URL}/usuarios/${id}/restablecer-contrasena`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
      },
    );

    const data = await respuesta.json();
    if (!respuesta.ok)
      throw new Error(data.error || "No se pudo restablecer la contraseña.");

    alert(
      `Contraseña restablecida.\nContraseña temporal: ${data.usuario.contrasena_temporal}`,
    );

    await cargarLogActividad();
  } catch (error) {
    console.error("❌ Error al restablecer contraseña:", error);
    alert(error.message);
  }
}

async function abrirEdicionUsuario(id) {
  try {
    const respuesta = await fetch(`${API_URL}/usuarios/${id}`);
    if (!respuesta.ok) throw new Error("No se pudo cargar el usuario.");
    const u = await respuesta.json();

    usuarioIdInput.value = u.id_usuario;
    document.getElementById("usuario-nombre").value = u.nombre;
    document.getElementById("usuario-apellido-paterno").value =
      u.apellido_paterno;
    document.getElementById("usuario-apellido-materno").value =
      u.apellido_materno ?? "";
    document.getElementById("usuario-numero-control").value = u.numero_control;
    document.getElementById("usuario-correo").value = u.correo_institucional;

    formUsuario.querySelector(`input[name="rol"][value="${u.rol}"]`).checked =
      true;
    actualizarBloqueoSelectorRol(esAdministradorProtegido(u));
    actualizarCampoCarreraSegunRol();

    if (u.rol === "Alumno") {
      seleccionarCarrera({ nombre: u.carrera_o_departamento ?? "" });
    } else {
      seleccionarCarrera(null);
      usuarioCarreraTexto.value = u.carrera_o_departamento ?? "";
    }

    modalUsuarioTitulo.innerHTML =
      '<i class="bi bi-pencil"></i> Editar Usuario';
    btnGuardarUsuario.textContent = "Guardar cambios";
    modalUsuario.show();
  } catch (error) {
    console.error("❌ Error al cargar usuario para editar:", error);
    alert("No se pudo cargar la información del usuario.");
  }
}

// =====================================================
// Guardar (crear o editar)
// =====================================================
btnGuardarUsuario.addEventListener("click", async () => {
  const rolSeleccionado = formUsuario.querySelector(
    'input[name="rol"]:checked',
  )?.value;
  const id = usuarioIdInput.value;

  const datos = {
    nombre: document.getElementById("usuario-nombre").value.trim(),
    apellido_paterno: document
      .getElementById("usuario-apellido-paterno")
      .value.trim(),
    apellido_materno: document
      .getElementById("usuario-apellido-materno")
      .value.trim(),
    numero_control: document
      .getElementById("usuario-numero-control")
      .value.trim(),
    correo_institucional: document
      .getElementById("usuario-correo")
      .value.trim(),
    rol: rolSeleccionado,
    carrera_o_departamento:
      rolSeleccionado === "Alumno"
        ? resolverCarreraSeleccionada()
        : usuarioCarreraTexto.value.trim(),
    responsable: usuarioSesion,
  };

  if (
    !datos.nombre ||
    !datos.apellido_paterno ||
    !datos.apellido_materno ||
    !datos.numero_control ||
    !datos.correo_institucional
  ) {
    alert("Completa nombre, apellidos, matrícula y correo.");
    return;
  }

  if (rolSeleccionado === "Alumno" && !datos.carrera_o_departamento) {
    alert("Selecciona una carrera para el alumno.");
    return;
  }

  btnGuardarUsuario.disabled = true;

  try {
    const esEdicion = Boolean(id);
    const respuesta = await fetch(
      esEdicion ? `${API_URL}/usuarios/${id}` : `${API_URL}/usuarios`,
      {
        method: esEdicion ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(datos),
      },
    );

    const data = await respuesta.json();
    if (!respuesta.ok)
      throw new Error(data.error || "No se pudo guardar el usuario.");

    if (!esEdicion && data.usuario?.contrasena_temporal) {
      alert(
        `Usuario creado. Contraseña temporal: ${data.usuario.contrasena_temporal}\n(el usuario debería cambiarla en su primer inicio de sesión)`,
      );
    }

    modalUsuario.hide();
    await Promise.all([
      cargarUsuarios(paginaActualUsuarios),
      cargarResumen(),
      cargarLogActividad(),
    ]);
  } catch (error) {
    console.error("❌ Error al guardar usuario:", error);
    alert(error.message);
  } finally {
    btnGuardarUsuario.disabled = false;
  }
});

// =====================================================
// Eliminar usuario
// =====================================================
async function eliminarUsuario(id, nombre) {
  const confirmado = await window.BibliotecaUI.confirmar(
    `¿Seguro que quieres eliminar a ${nombre}? Esta acción no se puede deshacer.`,
    {
      titulo: "Eliminar usuario",
      textoAceptar: "Eliminar",
    },
  );

  if (!confirmado) {
    return;
  }

  try {
    const respuesta = await fetch(`${API_URL}/usuarios/${id}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ responsable: usuarioSesion }),
    });

    const data = await respuesta.json();
    if (!respuesta.ok)
      throw new Error(data.error || "No se pudo eliminar el usuario.");

    await Promise.all([
      cargarUsuarios(paginaActualUsuarios),
      cargarResumen(),
      cargarLogActividad(),
    ]);
  } catch (error) {
    console.error("❌ Error al eliminar usuario:", error);
    alert(error.message);
  }
}

// =====================================================
// Modal de permisos: mostrar el bloque correcto según el rol
// =====================================================
const modalPermisosEl = document.getElementById("modal-permisos");

modalPermisosEl.addEventListener("show.bs.modal", (event) => {
  const btn = event.relatedTarget;
  const rol = btn.dataset.rol;
  const nombre = btn.dataset.nombre;

  document.getElementById("modal-permisos-titulo").innerHTML =
    `<i class="bi bi-shield-check"></i> Permisos de ${nombre}`;

  const bloqueAdmin = document.getElementById("permisos-admin-block");
  const bloqueBiblio = document.getElementById("permisos-bibliotecario-block");
  const bloqueGenerico = document.getElementById(
    "permisos-alumno-docente-block",
  );

  bloqueAdmin.style.display = rol === "Administrador" ? "block" : "none";
  bloqueBiblio.style.display = rol === "Bibliotecario" ? "block" : "none";
  bloqueGenerico.style.display =
    rol === "Alumno" || rol === "Docente" ? "block" : "none";
});

// =====================================================
// Log de actividad
// =====================================================
async function cargarLogActividad() {
  const contenedor = document.getElementById("log-actividad-lista");

  try {
    const respuesta = await fetch(`${API_URL}/usuarios/log-actividad?limite=8`);
    if (!respuesta.ok)
      throw new Error("No se pudo cargar el log de actividad.");
    const log = await respuesta.json();

    if (log.length === 0) {
      contenedor.innerHTML =
        '<p class="text-muted mb-0">Sin actividad reciente.</p>';
      return;
    }

    contenedor.innerHTML = log
      .map((item) => {
        const icono =
          {
            purple: "bi-person-plus",
            blue: "bi-shield-check",
            green: "bi-pencil",
            coral: "bi-trash",
          }[item.icono] || "bi-info-circle";

        return `
          <div class="log-item">
            <span class="log-icon ${item.icono}"><i class="bi ${icono}"></i></span>
            <div class="log-text">
              <p><strong>${item.responsable_nombre}</strong> ${item.detalle}</p>
              <time>${formatoFechaRelativa(item.fecha_hora)}</time>
            </div>
          </div>
        `;
      })
      .join("");
  } catch (error) {
    console.error("❌ Error al cargar el log de actividad:", error);
  }
}

function formatoFechaRelativa(fechaIso) {
  const fecha = new Date(fechaIso);
  const hoy = new Date();
  const esHoy = fecha.toDateString() === hoy.toDateString();

  const hora = fecha.toLocaleTimeString("es-MX", {
    hour: "2-digit",
    minute: "2-digit",
  });

  if (esHoy) return `Hoy, ${hora}`;

  const ayer = new Date(hoy);
  ayer.setDate(hoy.getDate() - 1);
  if (fecha.toDateString() === ayer.toDateString()) return `Ayer, ${hora}`;

  return fecha.toLocaleDateString("es-MX");
}

// =====================================================
// Inicio
// =====================================================
document.addEventListener("DOMContentLoaded", async () => {
  await cargarCarreras();
  cargarResumen();
  cargarUsuarios(1);
  cargarLogActividad();
  actualizarCampoCarreraSegunRol();
});
