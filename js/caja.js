const API_URL = `${window.location.origin}/api`;

// =====================================================
// Referencias del DOM
// =====================================================
const btnAbrirCaja = document.getElementById("btn-abrir-caja");
const btnCerrarCaja = document.getElementById("btn-cerrar-caja");
const botonNuevaTransaccion = document.getElementById(
  "boton-nueva-transaccion",
);

const estadoBadge = document.getElementById("estado-badge");
const estadoDetalle = document.getElementById("estado-caja-detalle");
const estadoHora = document.getElementById("estado-caja-hora");

const cardFondoInicial = document.getElementById("card-fondo-inicial");
const cardIngresos = document.getElementById("card-ingresos");
const cardEgresos = document.getElementById("card-egresos");
const cardEfectivoEsperado = document.getElementById("card-efectivo-esperado");

const arqueoFondoInicial = document.getElementById("arqueo-fondo-inicial");
const arqueoIngresos = document.getElementById("arqueo-ingresos");
const arqueoEgresos = document.getElementById("arqueo-egresos");
const arqueoEsperado = document.getElementById("arqueo-esperado");

const tablaTransacciones = document.getElementById("tabla-transacciones");
const buscarTransaccionInput = document.getElementById("buscar-transaccion");
const modalComprobante = document.getElementById("modal-comprobante");

// =====================================================
// Estado local
// =====================================================
let turnoActual = null; // objeto turno de turnos_caja, o null si está cerrada
let filtroTipoPago = null; // null = Todas, "Ingresos", "Egresos"
let paginaActualTransacciones = 1;
const LIMITE_TRANSACCIONES = 6;
let debounceBusqueda = null;
let personasCaja = [];
let personaSeleccionada = null;
let debouncePersona = null;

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
  return new Date(fechaIso).toLocaleDateString("es-MX");
}

function horaActual() {
  return new Date().toLocaleTimeString("es-MX", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

// =====================================================
// Cargar el turno actual (abierto o cerrado) al iniciar
// =====================================================
async function cargarTurnoActual() {
  try {
    const respuesta = await fetch(`${API_URL}/caja/turno-actual`);
    if (!respuesta.ok)
      throw new Error("No se pudo consultar el estado de caja.");
    const data = await respuesta.json();

    if (!data.abierto) {
      turnoActual = null;
      mostrarCajaCerrada();
      return;
    }

    turnoActual = data.turno;
    mostrarCajaAbierta(data.turno, data.resumen);
  } catch (error) {
    console.error("❌ Error al cargar el turno de caja:", error);
  }
}

function mostrarCajaCerrada() {
  estadoBadge.textContent = "Caja cerrada";
  estadoBadge.classList.add("cerrado");
  estadoDetalle.textContent =
    "Caja sin abrir · Ingresa el fondo inicial para comenzar";
  estadoHora.textContent = "Aún no se registra apertura hoy";

  cardFondoInicial.textContent = formatoMoneda(0);
  cardIngresos.textContent = formatoMoneda(0);
  cardEgresos.textContent = formatoMoneda(0);
  cardEfectivoEsperado.textContent = formatoMoneda(0);

  btnAbrirCaja.style.display = "inline-flex";
  btnCerrarCaja.style.display = "none";
  botonNuevaTransaccion.disabled = false;

  cargarTransacciones(1);
  reiniciarIngresosPorConcepto();
}

function mostrarCajaAbierta(turno, resumen) {
  estadoBadge.textContent = "Caja abierta";
  estadoBadge.classList.remove("cerrado");
  estadoDetalle.textContent = `Fondo inicial: ${formatoMoneda(turno.fondo_inicial)} · Cajero: ${turno.cajero}`;
  estadoHora.textContent = `Abierta hoy a las ${new Date(turno.fecha_hora_apertura).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" })}`;

  cardFondoInicial.textContent = formatoMoneda(resumen.fondo_inicial);
  cardIngresos.textContent = formatoMoneda(resumen.ingresos);
  cardEgresos.textContent = formatoMoneda(resumen.egresos);
  cardEfectivoEsperado.textContent = formatoMoneda(resumen.efectivo_esperado);

  arqueoFondoInicial.textContent = formatoMoneda(resumen.fondo_inicial);
  arqueoIngresos.textContent = formatoMoneda(resumen.ingresos);
  arqueoEgresos.textContent = formatoMoneda(resumen.egresos);
  arqueoEsperado.textContent = formatoMoneda(resumen.efectivo_esperado);

  btnAbrirCaja.style.display = "none";
  btnCerrarCaja.style.display = "inline-flex";
  botonNuevaTransaccion.disabled = false;

  cargarTransacciones(1);
  cargarIngresosPorConcepto();
}

// =====================================================
// Abrir caja
// =====================================================
document
  .getElementById("modal-abrir-caja")
  .addEventListener("show.bs.modal", () => {
    document.getElementById("input-hora-apertura").value = horaActual();
  });

document
  .getElementById("btn-confirmar-apertura")
  .addEventListener("click", async () => {
    const cajero =
      document.getElementById("input-cajero").value.trim() || "Sin asignar";
    const fondo_inicial =
      parseFloat(document.getElementById("input-fondo-inicial").value) || 0;
    const notas_apertura =
      document.getElementById("input-notas-apertura").value.trim() || null;

    try {
      const respuesta = await fetch(`${API_URL}/caja/abrir`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cajero, fondo_inicial, notas_apertura }),
      });

      const data = await respuesta.json();
      if (!respuesta.ok)
        throw new Error(data.error || "No se pudo abrir la caja.");

      await cargarTurnoActual();
    } catch (error) {
      console.error("❌ Error al abrir caja:", error);
      alert(error.message);
    }
  });

// =====================================================
// Cerrar caja
// =====================================================
document
  .getElementById("btn-confirmar-cierre")
  .addEventListener("click", async () => {
    const efectivo_contado = parseFloat(
      document.getElementById("efectivo-contado").value,
    );
    const notas_cierre =
      document.getElementById("input-notas-cierre").value.trim() || null;

    if (Number.isNaN(efectivo_contado)) {
      alert("Ingresa el efectivo físico contado antes de cerrar la caja.");
      return;
    }

    try {
      const respuesta = await fetch(`${API_URL}/caja/cerrar`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ efectivo_contado, notas_cierre }),
      });

      const data = await respuesta.json();
      if (!respuesta.ok)
        throw new Error(data.error || "No se pudo cerrar la caja.");

      document.getElementById("efectivo-contado").value = "";
      document.getElementById("input-notas-cierre").value = "";
      await cargarTurnoActual();
    } catch (error) {
      console.error("❌ Error al cerrar caja:", error);
      alert(error.message);
    }
  });

// Vista previa de la diferencia mientras el cajero escribe (antes de confirmar)
document.getElementById("efectivo-contado").addEventListener("input", (e) => {
  if (!turnoActual) return;
  const contado = parseFloat(e.target.value) || 0;
  const esperado =
    parseFloat(arqueoEsperado.textContent.replace(/[^0-9.-]/g, "")) || 0;
  const diferencia = contado - esperado;

  const cajaDiferencia = document.querySelector(".arqueo-diferencia");
  cajaDiferencia.querySelector("span:last-child").textContent =
    (diferencia >= 0 ? "+$" : "-$") + Math.abs(diferencia).toFixed(2);
  cajaDiferencia.classList.toggle("ok", Math.abs(diferencia) < 0.01);
  cajaDiferencia.classList.toggle("alerta", Math.abs(diferencia) >= 0.01);
});

// =====================================================
// Transacciones: cargar tabla paginada con búsqueda/filtro
// =====================================================
async function cargarTransacciones(pagina = 1) {
  const params = new URLSearchParams({
    pagina,
    limite: LIMITE_TRANSACCIONES,
  });

  if (buscarTransaccionInput.value.trim()) {
    params.set("busqueda", buscarTransaccionInput.value.trim());
  }
  if (filtroTipoPago) {
    params.set("tipo_pago", filtroTipoPago);
  }

  try {
    const respuesta = await fetch(
      `${API_URL}/caja/transacciones?${params.toString()}`,
    );
    if (!respuesta.ok)
      throw new Error("No se pudieron cargar las transacciones.");
    const data = await respuesta.json();

    paginaActualTransacciones = data.pagina;
    renderizarTransacciones(data.items);
    actualizarPaginadorTransacciones(data.pagina, data.totalPaginas);
  } catch (error) {
    console.error("❌ Error al cargar transacciones:", error);
  }
}

function renderizarTransacciones(items) {
  if (items.length === 0) {
    tablaTransacciones.innerHTML =
      '<tr><td colspan="7" class="text-center text-muted py-4">No hay transacciones que coincidan con la búsqueda.</td></tr>';
    return;
  }

  tablaTransacciones.innerHTML = items
    .map((t) => {
      const conceptoLabel = t.concepto_detalle
        ? `${etiquetaConcepto(t.concepto)} · ${t.concepto_detalle}`
        : etiquetaConcepto(t.concepto);
      const esIngreso = t.tipo_pago === "Ingreso";
      const signo = esIngreso ? "+" : "-";
      const montoFmt = formatoMoneda(t.monto);

      return `
        <tr>
          <td class="folio-cell">${t.folio ?? "—"}</td>
          <td>${t.persona}</td>
          <td><span class="concepto-tag">${conceptoLabel}</span></td>
          <td><span class="${esIngreso ? "badge-ingreso" : "badge-egreso"}">${t.tipo_pago}</span></td>
          <td class="${esIngreso ? "monto-ingreso" : "monto-egreso"}">${signo}${montoFmt}</td>
          <td>${formatoFecha(t.fecha_hora)}</td>
          <td class="text-center">
            <button
              class="btn-accion"
              data-bs-toggle="modal"
              data-bs-target="#modal-comprobante"
              data-folio="${t.folio ?? ""}"
              data-persona="${t.persona}"
              data-concepto="${conceptoLabel}"
              data-tipo="${t.tipo_pago}"
              data-monto="${montoFmt}"
              data-metodo="${t.metodo_pago}"
            >
              <i class="bi bi-receipt"></i>
            </button>
          </td>
        </tr>
      `;
    })
    .join("");
}

function etiquetaConcepto(concepto) {
  return (
    {
      Multa: "Multa",
      Impresion: "Impresión",
      Gasto: "Gasto operativo",
      Otro: "Otro",
    }[concepto] || concepto
  );
}

function actualizarPaginadorTransacciones(pagina, totalPaginas) {
  document.getElementById("pagina-info-caja").textContent =
    `Página ${pagina} de ${totalPaginas}`;

  const botonAnterior = document.querySelector(
    ".panel-botones-paginador .anterior",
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
    if (paginaActualTransacciones > 1)
      cargarTransacciones(paginaActualTransacciones - 1);
  });

document
  .querySelector(".panel-botones-paginador .siguiente")
  .addEventListener("click", () => {
    cargarTransacciones(paginaActualTransacciones + 1);
  });

// Buscador (con pequeño debounce)
buscarTransaccionInput.addEventListener("input", () => {
  clearTimeout(debounceBusqueda);
  debounceBusqueda = setTimeout(() => cargarTransacciones(1), 350);
});

// Filtros: Todas / Ingresos / Egresos
document.querySelectorAll(".btn-filtro").forEach((btn) => {
  btn.addEventListener("click", () => {
    document
      .querySelectorAll(".btn-filtro")
      .forEach((b) => b.classList.remove("activo"));
    btn.classList.add("activo");

    const texto = btn.textContent.trim();
    filtroTipoPago = texto === "Todas" ? null : texto;
    cargarTransacciones(1);
  });
});

// =====================================================
// Nueva transacción
// =====================================================
function cerrarResultadosPersonas() {
  document.getElementById("nt-persona-resultados")?.classList.remove("activo");
}

function seleccionarPersona(persona) {
  personaSeleccionada = persona;
  document.getElementById("nt-persona").value = persona.nombre;
  document.getElementById("nt-id-usuario").value = persona.id_usuario || "";
  cerrarResultadosPersonas();
}

function renderizarPersonas(personas) {
  const contenedor = document.getElementById("nt-persona-resultados");
  if (!contenedor) return;

  if (!personas.length) {
    contenedor.innerHTML =
      '<div class="autocomplete-item sin-resultados">Sin resultados</div>';
    contenedor.classList.add("activo");
    return;
  }

  contenedor.innerHTML = personas
    .map((persona) => {
      const detalle =
        persona.tipo === "Usuario"
          ? persona.numero_control || "Sin número de control"
          : "Proveedor frecuente";
      const icono = persona.tipo === "Usuario" ? "bi-person" : "bi-building";

      return `
        <button type="button" class="autocomplete-item" data-id="${persona.id_usuario || ""}" data-nombre="${persona.nombre}">
          <i class="bi ${icono} icono"></i>
          <span class="texto">
            <span class="principal">${persona.nombre}</span>
            <span class="secundario">${detalle}</span>
          </span>
        </button>`;
    })
    .join("");

  contenedor.querySelectorAll(".autocomplete-item[data-nombre]").forEach((item) => {
    item.addEventListener("click", () => {
      const persona = personasCaja.find(
        (p) =>
          String(p.id_usuario || "") === String(item.dataset.id || "") &&
          p.nombre === item.dataset.nombre,
      );
      if (persona) seleccionarPersona(persona);
    });
  });

  contenedor.classList.add("activo");
}

async function buscarPersonasCaja(texto) {
  if (texto.length < 2) {
    cerrarResultadosPersonas();
    return;
  }

  try {
    const params = new URLSearchParams({ q: texto, limite: 8 });
    const respuesta = await fetch(`${API_URL}/caja/personas?${params}`);
    const data = await respuesta.json().catch(() => []);
    if (!respuesta.ok) {
      throw new Error(data.error || "No se pudieron buscar personas.");
    }
    personasCaja = Array.isArray(data) ? data : [];
    renderizarPersonas(personasCaja);
  } catch (error) {
    console.error("❌ Error al buscar persona/proveedor:", error);
  }
}

function inicializarAutocompletePersonas() {
  const input = document.getElementById("nt-persona");
  const contenedor = document.getElementById("nt-persona-resultados");
  if (!input || !contenedor) return;

  input.addEventListener("input", () => {
    personaSeleccionada = null;
    document.getElementById("nt-id-usuario").value = "";
    clearTimeout(debouncePersona);
    debouncePersona = setTimeout(
      () => buscarPersonasCaja(input.value.trim()),
      250,
    );
  });

  input.addEventListener("focus", () => {
    if (personasCaja.length) renderizarPersonas(personasCaja);
  });

  document.addEventListener("click", (event) => {
    if (!input.contains(event.target) && !contenedor.contains(event.target)) {
      cerrarResultadosPersonas();
    }
  });
}

document
  .getElementById("btn-guardar-transaccion")
  .addEventListener("click", async () => {
    const datos = {
      id_usuario: document.getElementById("nt-id-usuario").value || null,
      tipo_pago: document.getElementById("nt-tipo-pago").value,
      concepto: document.getElementById("nt-concepto").value,
      persona: document.getElementById("nt-persona").value.trim(),
      concepto_detalle:
        document.getElementById("nt-detalle").value.trim() || null,
      monto: parseFloat(document.getElementById("nt-monto").value),
      metodo_pago: document.getElementById("nt-metodo").value,
      notas: document.getElementById("nt-notas").value.trim() || null,
    };

    if (!datos.persona || Number.isNaN(datos.monto) || datos.monto <= 0) {
      alert("Completa persona/proveedor y un monto válido.");
      return;
    }

    const btnGuardar = document.getElementById("btn-guardar-transaccion");
    btnGuardar.disabled = true;

    try {
      const respuesta = await fetch(`${API_URL}/caja/transacciones`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(datos),
      });

      const data = await respuesta.json();
      if (!respuesta.ok)
        throw new Error(data.error || "No se pudo registrar la transacción.");

      document.getElementById("form-nueva-transaccion").reset();
      document.getElementById("nt-id-usuario").value = "";
      personaSeleccionada = null;

      const modal = bootstrap.Modal.getInstance(
        document.getElementById("modal-nueva-transaccion"),
      );
      modal.hide();

      await cargarTurnoActual();
    } catch (error) {
      console.error("❌ Error al registrar transacción:", error);
      alert(error.message);
    } finally {
      btnGuardar.disabled = false;
    }
  });

// =====================================================
// Ingresos por concepto
// =====================================================
async function cargarIngresosPorConcepto() {
  if (!turnoActual) return;

  try {
    const respuesta = await fetch(
      `${API_URL}/caja/ingresos-por-concepto?id_turno=${turnoActual.id_turno}`,
    );
    if (!respuesta.ok)
      throw new Error("No se pudo cargar el desglose de ingresos.");
    const data = await respuesta.json();

    const total = data.total || 0;
    const porcentaje = (valor) => (total > 0 ? (valor / total) * 100 : 0);

    document.getElementById("ic-multas-monto").textContent = formatoMoneda(
      data.multas,
    );
    document.getElementById("ic-multas-bar").style.width =
      `${porcentaje(data.multas)}%`;

    document.getElementById("ic-impresiones-monto").textContent = formatoMoneda(
      data.impresiones,
    );
    document.getElementById("ic-impresiones-bar").style.width =
      `${porcentaje(data.impresiones)}%`;

    document.getElementById("ic-otros-monto").textContent = formatoMoneda(
      data.otros,
    );
    document.getElementById("ic-otros-bar").style.width =
      `${porcentaje(data.otros)}%`;

    document.getElementById("ic-total-monto").textContent =
      formatoMoneda(total);
  } catch (error) {
    console.error("❌ Error al cargar ingresos por concepto:", error);
  }
}

function reiniciarIngresosPorConcepto() {
  [
    "ic-multas-monto",
    "ic-impresiones-monto",
    "ic-otros-monto",
    "ic-total-monto",
  ].forEach(
    (id) => (document.getElementById(id).textContent = formatoMoneda(0)),
  );
  ["ic-multas-bar", "ic-impresiones-bar", "ic-otros-bar"].forEach(
    (id) => (document.getElementById(id).style.width = "0%"),
  );
}

// =====================================================
// Comprobante: se rellena con los data-* del botón que lo abrió
// =====================================================
modalComprobante.addEventListener("show.bs.modal", (event) => {
  const btn = event.relatedTarget;
  document.getElementById("comp-folio").textContent = btn.dataset.folio || "—";
  document.getElementById("comp-persona").textContent = btn.dataset.persona;
  document.getElementById("comp-concepto").textContent = btn.dataset.concepto;
  document.getElementById("comp-tipo").textContent = btn.dataset.tipo;
  document.getElementById("comp-metodo").textContent = btn.dataset.metodo;
  document.getElementById("comp-monto").textContent = btn.dataset.monto;
});

// =====================================================
// Inicio
// =====================================================
document.addEventListener("DOMContentLoaded", () => {
  inicializarAutocompletePersonas();
  cargarTurnoActual();
});
