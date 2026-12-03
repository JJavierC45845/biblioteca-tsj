const estadoMap = {
  pagada: "Pagada",
  pendiente: "Pendiente",
};

let paginaActual = 1;
let filtroEstado = "todos";
let busqueda = "";
let usuariosImpresion = [];
let usuarioSeleccionado = null;
let usuarioBusquedaTimer = null;

function obtenerTarifasImpresion() {
  const store = window.ConfiguracionStore;
  const config = store?.loadConfig ? store.loadConfig() : null;

  return {
    tarifaBn: Number(config?.costos?.hojaBn ?? 0.5),
    tarifaColor: Number(config?.costos?.hojaColor ?? 2),
  };
}

function nombreCompletoUsuario(usuario) {
  return [usuario.nombre, usuario.apellido_paterno, usuario.apellido_materno]
    .filter(Boolean)
    .join(" ")
    .trim();
}

function cerrarResultadosUsuarios() {
  document.getElementById("usuario-resultados")?.classList.remove("activo");
}

function seleccionarUsuario(usuario) {
  usuarioSeleccionado = usuario;
  document.getElementById("usuario").value = usuario.id_usuario;
  document.getElementById("usuario-busqueda").value =
    `${nombreCompletoUsuario(usuario)} · ${usuario.numero_control || "Sin control"}`;
  cerrarResultadosUsuarios();
}

function renderizarUsuarios(usuarios) {
  const resultados = document.getElementById("usuario-resultados");
  if (!resultados) return;

  if (!usuarios.length) {
    resultados.innerHTML =
      '<div class="autocomplete-item sin-resultados">Sin resultados</div>';
    resultados.classList.add("activo");
    return;
  }

  resultados.innerHTML = usuarios
    .map((usuario) => {
      const nombre = nombreCompletoUsuario(usuario);
      return `
        <button type="button" class="autocomplete-item" data-id="${usuario.id_usuario}">
          <i class="bi bi-person icono"></i>
          <span class="texto">
            <span class="principal">${nombre || `Usuario ${usuario.id_usuario}`}</span>
            <span class="secundario">${usuario.numero_control || "Sin número de control"}</span>
          </span>
        </button>`;
    })
    .join("");

  resultados.querySelectorAll(".autocomplete-item[data-id]").forEach((item) => {
    item.addEventListener("click", () => {
      const usuario = usuariosImpresion.find(
        (u) => String(u.id_usuario) === String(item.dataset.id),
      );
      if (usuario) seleccionarUsuario(usuario);
    });
  });

  resultados.classList.add("activo");
}

async function cargarUsuarios(q = "") {
  try {
    const params = new URLSearchParams({ q, limit: 20 });
    const res = await fetch(`/api/impresiones/usuarios?${params.toString()}`);
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      throw new Error(data?.error || "No se pudieron cargar los usuarios");
    }
    usuariosImpresion = Array.isArray(data)
      ? data
      : Array.isArray(data?.items)
        ? data.items
        : [];
    renderizarUsuarios(usuariosImpresion);
  } catch (error) {
    console.error(error);
  }
}

async function cargarResumen() {
  const resumen = document.getElementById("resumen-impresiones");
  if (!resumen) return;
  try {
    const res = await fetch("/api/impresiones/resumen");
    const data = await res.json();
    document.getElementById("impresiones-hoy").textContent = data.total || 0;
    document.getElementById("hojas-impresas").textContent =
      data.hojasTotales || 0;
    document.getElementById("ingresos").textContent =
      `$${Number(data.ingresos || 0).toFixed(2)}`;
    document.getElementById("pendientes").textContent = data.pendientes || 0;
  } catch (error) {
    console.error(error);
  }
}

async function cargarHistorial() {
  const tbody = document.getElementById("tabla-impresiones");
  const total = document.getElementById("total-registros");
  if (!tbody) return;
  tbody.innerHTML =
    '<tr><td colspan="10" class="text-center text-muted">Cargando...</td></tr>';
  try {
    const params = new URLSearchParams({
      page: paginaActual,
      limit: 3,
      search: busqueda,
      estado: filtroEstado,
    });
    const res = await fetch(`/api/impresiones?${params.toString()}`);
    const data = await res.json().catch(() => ({}));
    const items = Array.isArray(data.items) ? data.items : [];
    if (total) total.textContent = data.total || 0;
    tbody.innerHTML = "";
    if (!items.length) {
      tbody.innerHTML =
        '<tr><td colspan="10" class="text-center text-muted">No hay impresiones registradas.</td></tr>';
      return;
    }

    items.forEach((item) => {
      const acciones =
        item.estado === "Pagada"
          ? `<button class="btn btn-sm btn-outline-secondary me-1" disabled title="Ya pagada"><i class="bi bi-receipt"></i></button>`
          : `<button class="btn btn-sm btn-outline-success me-1" data-action="pagar" data-id="${item.id}" title="Cobrar impresión"><i class="bi bi-check2"></i></button>`;
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${item.usuario || "Sin usuario"}</td>
        <td>${item.documento || "Sin documento"}</td>
        <td><span class="badge ${item.tipo === "Color" ? "badge-color" : "badge-bn"}">${item.tipo || "Blanco y negro"}</span></td>
        <td class="text-center">${item.hojas || 0}</td>
        <td class="text-center">${item.total.toFixed(2)}</td>
        <td><span class="badge ${item.estado === "Pagada" ? "badge-pagada" : "badge-pendiente"}">${item.estado || "Pendiente"}</span></td>
        <td>${item.fecha || "-"}</td>
        <td class="text-center">
          ${acciones}
          <button class="btn btn-sm btn-outline-danger" data-action="eliminar" data-id="${item.id}" title="Eliminar"><i class="bi bi-trash"></i></button>
        </td>`;
      tbody.appendChild(tr);
    });

    actualizarPaginador(data.totalPaginas || 1, data.pagina || 1);
  } catch (error) {
    console.error(error);
    tbody.innerHTML =
      '<tr><td colspan="10" class="text-center text-danger">No se pudo cargar el historial.</td></tr>';
  }
}

function actualizarPaginador(totalPaginas, pagina) {
  const anterior = document.querySelector(".anterior");
  const siguiente = document.querySelector(".siguiente");
  if (anterior) anterior.disabled = pagina <= 1;
  if (siguiente) siguiente.disabled = pagina >= totalPaginas;
}

async function registrarImpresion() {
  const form = document.getElementById("form-impresiones");
  if (!form) return;
  const btn = document.getElementById("btn-registrar");
  if (btn) btn.disabled = true;
  try {
    const payload = {
      idUsuario: document.getElementById("usuario").value,
      documento: document.getElementById("documento").value,
      tipo: document.getElementById("tipo").value,
      hojas: document.getElementById("hojas").value,
      copias: document.getElementById("copias").value,
      costoTotal: Number(document.getElementById("total").value || 0),
    };

    if (!payload.idUsuario || !usuarioSeleccionado) {
      throw new Error("Selecciona un usuario de la lista.");
    }

    const res = await fetch("/api/impresiones", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "No se pudo registrar");
    form.reset();
    document.getElementById("usuario").value = "";
    usuarioSeleccionado = null;
    document.getElementById("total").value = "";
    await cargarResumen();
    await cargarHistorial();
    alert("Impresión registrada correctamente.");
  } catch (error) {
    alert(error.message);
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function calcularPrecio() {
  const tipo = document.getElementById("tipo")?.value || "BN";
  const hojas = document.getElementById("hojas")?.value || 1;
  const copias = document.getElementById("copias")?.value || 1;
  const total = document.getElementById("total");
  if (!total) return;
  try {
    const tarifas = obtenerTarifasImpresion();
    const res = await fetch("/api/impresiones/calcular", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tipo,
        hojas,
        copias,
        tarifaBn: tarifas.tarifaBn,
        tarifaColor: tarifas.tarifaColor,
      }),
    });
    const data = await res.json().catch(() => ({}));
    total.value = Number(data.precio || 0).toFixed(2);
  } catch (error) {
    console.error(error);
  }
}

async function manejarAccion(event) {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const id = button.getAttribute("data-id");
  const action = button.getAttribute("data-action");
  if (action === "pagar") {
    try {
      const res = await fetch(`/api/impresiones/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ estado: "Pagada", metodo_pago: "Efectivo" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "No se pudo cobrar la impresión.");
      }
      await cargarResumen();
      await cargarHistorial();
      alert(`Impresión cobrada correctamente. Folio: ${data.folio || "Caja"}`);
    } catch (error) {
      alert(error.message);
    }
  }
  if (action === "eliminar") {
    const confirmado = await window.BibliotecaUI.confirmar(
      "¿Deseas eliminar esta impresión?",
      {
        titulo: "Eliminar impresión",
        textoAceptar: "Eliminar",
      },
    );
    if (!confirmado) return;
    await fetch(`/api/impresiones/${id}`, { method: "DELETE" });
    await cargarResumen();
    await cargarHistorial();
  }
}

function inicializarEventos() {
  const usuarioBusqueda = document.getElementById("usuario-busqueda");
  const usuarioResultados = document.getElementById("usuario-resultados");

  usuarioBusqueda?.addEventListener("input", (event) => {
    usuarioSeleccionado = null;
    document.getElementById("usuario").value = "";
    const texto = event.target.value.trim();
    clearTimeout(usuarioBusquedaTimer);

    if (texto.length < 2) {
      cerrarResultadosUsuarios();
      return;
    }

    usuarioBusquedaTimer = setTimeout(() => cargarUsuarios(texto), 250);
  });

  usuarioBusqueda?.addEventListener("focus", () => {
    if (usuariosImpresion.length) renderizarUsuarios(usuariosImpresion);
  });

  document.addEventListener("click", (event) => {
    if (
      usuarioBusqueda &&
      usuarioResultados &&
      !usuarioBusqueda.contains(event.target) &&
      !usuarioResultados.contains(event.target)
    ) {
      cerrarResultadosUsuarios();
    }
  });

  document.getElementById("tipo")?.addEventListener("change", calcularPrecio);
  document.getElementById("hojas")?.addEventListener("input", calcularPrecio);
  document.getElementById("copias")?.addEventListener("input", calcularPrecio);
  document
    .getElementById("btn-registrar")
    ?.addEventListener("click", registrarImpresion);
  document
    .getElementById("tabla-impresiones")
    ?.addEventListener("click", manejarAccion);
  document.querySelector(".anterior")?.addEventListener("click", () => {
    if (paginaActual > 1) {
      paginaActual -= 1;
      cargarHistorial();
    }
  });
  document.querySelector(".siguiente")?.addEventListener("click", () => {
    paginaActual += 1;
    cargarHistorial();
  });
  document.querySelector(".search-box")?.addEventListener("input", (event) => {
    busqueda = event.target.value;
    paginaActual = 1;
    cargarHistorial();
  });
  document
    .getElementById("filtro-estado")
    ?.addEventListener("change", (event) => {
      filtroEstado = event.target.value;
      paginaActual = 1;
      cargarHistorial();
    });
}

document.addEventListener("DOMContentLoaded", async () => {
  await cargarResumen();
  await cargarHistorial();
  inicializarEventos();
  calcularPrecio();
});
