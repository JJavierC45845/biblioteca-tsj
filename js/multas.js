const API_URL = `${window.location.origin}/api`;

const usuarioSesion = window.BibliotecaAuth?.obtenerUsuario?.() || null;

const LIMITE_MULTAS = 6;
let paginaActualMultas = 1;
let filtroActual = "todas";
let debounceUsuario = null;
let debounceRecurso = null;

// =====================================================
// Referencias del DOM
// =====================================================
const tablaMultas = document.getElementById("tabla-multas");
const buscarUsuarioInput = document.getElementById("buscar-usuario-multa");
const buscarRecursoInput = document.getElementById("buscar-recurso-multa");

const modalPagar = document.getElementById("modal-pagar");
const modalComprobante = document.getElementById("modal-comprobante");

// =====================================================
// Utilidades
// =====================================================
function formatoMoneda(valor) {
  const numero = parseFloat(valor) || 0;
  return (
    "$" +
    numero.toLocaleString("es-MX", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );
}

function formatoFecha(fechaIso) {
  if (!fechaIso) return "—";
  return new Date(fechaIso).toLocaleDateString("es-MX");
}

// =====================================================
// RESUMEN (tarjetas superiores)
// =====================================================
async function cargarResumen() {
  try {
    const respuesta = await fetch(`${API_URL}/multas/resumen`);
    if (!respuesta.ok) throw new Error("No se pudo cargar el resumen.");
    const data = await respuesta.json();

    document.getElementById("resumen-pendientes").textContent = formatoMoneda(
      data.pendientes,
    );
    document.getElementById("resumen-pagadas-mes").textContent = formatoMoneda(
      data.pagadasMes,
    );
    document.getElementById("resumen-bloqueados").textContent = data.bloqueados;
    document.getElementById("resumen-generadas-hoy").textContent =
      data.generadasHoy;
  } catch (error) {
    console.error("❌ Error al cargar el resumen de multas:", error);
  }
}

// =====================================================
// TABLA PAGINADA
// =====================================================
async function cargarMultas(pagina = 1) {
  const params = new URLSearchParams({
    pagina,
    limite: LIMITE_MULTAS,
    filtro: filtroActual,
  });

  if (buscarUsuarioInput.value.trim())
    params.set("usuario", buscarUsuarioInput.value.trim());
  if (buscarRecursoInput.value.trim())
    params.set("recurso", buscarRecursoInput.value.trim());

  try {
    const respuesta = await fetch(`${API_URL}/multas?${params.toString()}`);
    if (!respuesta.ok) throw new Error("No se pudieron cargar las multas.");
    const data = await respuesta.json();

    paginaActualMultas = data.pagina;
    document.getElementById("total-registros").textContent = data.total;

    renderizarMultas(data.items);
    actualizarPaginador(data.pagina, data.totalPaginas);
  } catch (error) {
    console.error("❌ Error al cargar multas:", error);
  }
}

function iniciales(nombre) {
  return nombre
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function claseBadgeEstado(estadoVisual) {
  return (
    { Pendiente: "pendiente", Pagada: "pagada", Vencida: "vencida" }[
      estadoVisual
    ] || "pendiente"
  );
}

function renderizarMultas(items) {
  if (items.length === 0) {
    tablaMultas.innerHTML =
      '<tr><td colspan="7" class="text-center text-muted py-4">No se encontraron multas.</td></tr>';
    return;
  }

  tablaMultas.innerHTML = items
    .map((m) => {
      const bloqueado = m.tiene_multas_vigentes;
      const esMultaPropia =
        Number(m.id_usuario) === Number(usuarioSesion?.id_usuario);
      const acciones =
        m.estado === "Pendiente"
          ? `
            <button class="btn-accion btn-pagar" title="${esMultaPropia ? "No puedes pagar tu propia multa" : "Marcar como pagada"}" data-id="${m.id_multa}" data-usuario="${m.usuario_nombre}" data-concepto="Retraso: ${m.recurso_titulo}" data-monto="${m.monto}" ${esMultaPropia ? "disabled" : ""}>
              <i class="bi bi-check-lg"></i>
            </button>
          `
          : `
            <button class="btn-accion btn-recibo" title="Ver comprobante" data-usuario="${m.usuario_nombre}" data-concepto="Retraso: ${m.recurso_titulo}" data-monto="${m.monto}" data-fecha="${m.fecha_hora_pagada ?? ""}" data-folio="${m.folio ?? ""}" data-metodo="${m.metodo_pago ?? "Efectivo"}">
              <i class="bi bi-receipt"></i>
            </button>
          `;

      return `
        <tr>
          <td>
            <div class="usuario-cell ${bloqueado ? "bloqueado" : ""}">
              <span class="usuario-avatar">${iniciales(m.usuario_nombre)}</span>
              <div>
                ${m.usuario_nombre}
                ${bloqueado ? '<div class="tag-bloqueado">Bloqueado</div>' : ""}
              </div>
            </div>
          </td>
          <td>${m.recurso_titulo}</td>
          <td>${formatoFecha(m.fecha_hora_vencimiento)}</td>
          <td class="text-center">${m.dias_retraso}</td>
          <td class="text-center fw-bold">${formatoMoneda(m.monto)}</td>
          <td><span class="badge-${claseBadgeEstado(m.estado_visual)}">${m.estado_visual}</span></td>
          <td class="text-center">${acciones}</td>
        </tr>
      `;
    })
    .join("");
}

function actualizarPaginador(pagina, totalPaginas) {
  document.getElementById("pagina-info-multas").textContent =
    `Página ${pagina} de ${totalPaginas}`;
  document.querySelector(".panel-botones-paginador .anterior").disabled =
    pagina <= 1;
  document.querySelector(".panel-botones-paginador .siguiente").disabled =
    pagina >= totalPaginas;
}

document
  .querySelector(".panel-botones-paginador .anterior")
  .addEventListener("click", () => {
    if (paginaActualMultas > 1) cargarMultas(paginaActualMultas - 1);
  });
document
  .querySelector(".panel-botones-paginador .siguiente")
  .addEventListener("click", () => {
    cargarMultas(paginaActualMultas + 1);
  });

// Buscadores (con debounce)
buscarUsuarioInput.addEventListener("input", () => {
  clearTimeout(debounceUsuario);
  debounceUsuario = setTimeout(() => cargarMultas(1), 350);
});
buscarRecursoInput.addEventListener("input", () => {
  clearTimeout(debounceRecurso);
  debounceRecurso = setTimeout(() => cargarMultas(1), 350);
});

// Filtros
document.querySelectorAll(".btn-filtro").forEach((btn) => {
  btn.addEventListener("click", () => {
    document
      .querySelectorAll(".btn-filtro")
      .forEach((b) => b.classList.remove("activo"));
    btn.classList.add("activo");
    filtroActual = btn.dataset.filtro;
    cargarMultas(1);
  });
});

// =====================================================
// USUARIOS BLOQUEADOS (panel lateral)
// =====================================================
async function cargarBloqueados() {
  const contenedor = document.getElementById("bloqueados-contenedor");
  try {
    const respuesta = await fetch(`${API_URL}/multas/bloqueados?limite=6`);
    if (!respuesta.ok)
      throw new Error("No se pudo cargar la lista de bloqueados.");
    const items = await respuesta.json();

    if (items.length === 0) {
      contenedor.innerHTML =
        '<p class="text-muted mb-0">No hay usuarios bloqueados.</p>';
      return;
    }

    contenedor.innerHTML = items
      .map(
        (u) => `
        <div class="bloqueado-item">
          <span class="bloqueado-avatar">${iniciales(u.nombre)}</span>
          <div class="bloqueado-info">
            <div class="nombre">${u.nombre}</div>
            <div class="motivo">${u.multas_pendientes} multa(s) pendiente(s), ${u.peor_retraso} días de retraso</div>
          </div>
          <span class="bloqueado-monto">${formatoMoneda(u.monto_total)}</span>
        </div>
      `,
      )
      .join("");
  } catch (error) {
    console.error("❌ Error al cargar usuarios bloqueados:", error);
  }
}

// =====================================================
// PAGAR: abrir modal de confirmación (delegación de eventos en la tabla)
// =====================================================
tablaMultas.addEventListener("click", (event) => {
  const botonPagar = event.target.closest(".btn-pagar");
  const botonRecibo = event.target.closest(".btn-recibo");

  if (botonPagar) {
    document.getElementById("pagar-id-multa").value = botonPagar.dataset.id;
    document.getElementById("pagar-usuario").textContent =
      botonPagar.dataset.usuario;
    document.getElementById("pagar-concepto").textContent =
      botonPagar.dataset.concepto;
    document.getElementById("pagar-monto").textContent = formatoMoneda(
      botonPagar.dataset.monto,
    );
    document.getElementById("pagar-metodo").value = "Efectivo";
    modalPagar.style.display = "block";
  }

  if (botonRecibo) {
    document.getElementById("comp-usuario").textContent =
      botonRecibo.dataset.usuario;
    document.getElementById("comp-concepto").textContent =
      botonRecibo.dataset.concepto;
    document.getElementById("comp-monto").textContent = formatoMoneda(
      botonRecibo.dataset.monto,
    );
    document.getElementById("comp-fecha").textContent = formatoFecha(
      botonRecibo.dataset.fecha,
    );
    document.getElementById("comp-metodo").textContent =
      botonRecibo.dataset.metodo;
    document.getElementById("comp-folio").textContent =
      botonRecibo.dataset.folio || "—";
    modalComprobante.style.display = "block";
  }
});

document
  .getElementById("cerrar-modal-pagar")
  .addEventListener("click", () => (modalPagar.style.display = "none"));
document
  .getElementById("cancelar-modal-pagar")
  .addEventListener("click", () => (modalPagar.style.display = "none"));
document
  .getElementById("cerrar-modal-comprobante")
  .addEventListener("click", () => (modalComprobante.style.display = "none"));
document
  .getElementById("cerrar-comprobante-btn")
  .addEventListener("click", () => (modalComprobante.style.display = "none"));

window.addEventListener("click", (event) => {
  if (event.target === modalPagar) modalPagar.style.display = "none";
  if (event.target === modalComprobante)
    modalComprobante.style.display = "none";
});

// =====================================================
// CONFIRMAR PAGO
// =====================================================
document
  .getElementById("btn-confirmar-pago")
  .addEventListener("click", async () => {
    const idMulta = document.getElementById("pagar-id-multa").value;
    const metodo_pago = document.getElementById("pagar-metodo").value;

    const boton = document.getElementById("btn-confirmar-pago");
    boton.disabled = true;

    try {
      const respuesta = await fetch(`${API_URL}/multas/${idMulta}/pagar`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ metodo_pago }),
      });

      const data = await respuesta.json();
      if (!respuesta.ok)
        throw new Error(data.error || "No se pudo registrar el pago.");

      modalPagar.style.display = "none";

      // Mostrar comprobante real con el folio que regresó Caja
      const c = data.comprobante;
      document.getElementById("comp-usuario").textContent = c.usuario;
      document.getElementById("comp-concepto").textContent = c.concepto;
      document.getElementById("comp-monto").textContent = formatoMoneda(
        c.monto,
      );
      document.getElementById("comp-fecha").textContent = formatoFecha(c.fecha);
      document.getElementById("comp-metodo").textContent = c.metodo_pago;
      document.getElementById("comp-folio").textContent = c.folio;
      modalComprobante.style.display = "block";

      await Promise.all([
        cargarMultas(paginaActualMultas),
        cargarResumen(),
        cargarBloqueados(),
      ]);
    } catch (error) {
      console.error("❌ Error al pagar multa:", error);
      alert(error.message);
    } finally {
      boton.disabled = false;
    }
  });

// =====================================================
// Inicio
// =====================================================
document.addEventListener("DOMContentLoaded", () => {
  cargarResumen();
  cargarMultas(1);
  cargarBloqueados();
});
