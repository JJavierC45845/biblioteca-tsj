const API_URL = `${window.location.origin}/api`;

const RESPONSABLE_ACTUAL = { id_usuario: null, nombre: "Admin. Sistema" };

const ETIQUETAS_PERIODO = {
  dia: "hoy",
  semana: "esta semana",
  mes: "este mes",
  semestre: "este semestre",
  anio: "este año",
};

let chartTendencia = null;
let debounceBajaRecurso = null;

// =====================================================
// Utilidades
// =====================================================
function formatoMoneda(valor) {
  const numero = parseFloat(valor) || 0;
  return "$" + numero.toLocaleString("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function periodoSeleccionado() {
  return document.getElementById("filtro-periodo").value;
}

// =====================================================
// RESUMEN (3 tarjetas)
// =====================================================
async function cargarResumen() {
  try {
    const respuesta = await fetch(`${API_URL}/reportes/resumen`);
    if (!respuesta.ok) throw new Error("No se pudo cargar el resumen.");
    const data = await respuesta.json();

    document.getElementById("resumen-libros-pct").textContent = `${data.porcentajeLibrosPrestados}%`;
    document.getElementById("resumen-laptops-disp").textContent = `${data.laptopsDisponibles} / ${data.laptopsTotal}`;
    document.getElementById("resumen-bajas").textContent = data.materialesBaja;
  } catch (error) {
    console.error("❌ Error al cargar el resumen:", error);
  }
}

// =====================================================
// MATERIALES MÁS SOLICITADOS
// =====================================================
async function cargarMateriales() {
  const contenedor = document.getElementById("lista-materiales");

  try {
    const respuesta = await fetch(`${API_URL}/reportes/materiales-mas-solicitados?periodo=${periodoSeleccionado()}&limite=5`);
    if (!respuesta.ok) throw new Error("No se pudo cargar materiales más solicitados.");
    const items = await respuesta.json();

    if (items.length === 0) {
      contenedor.innerHTML = '<p class="text-muted mb-0">Sin préstamos en este periodo.</p>';
      return;
    }

    contenedor.innerHTML = items
      .map(
        (m, i) => `
        <div class="top-list-item">
          <span class="top-rank">${i + 1}</span>
          <div class="top-list-info">
            <div class="name">${m.titulo}</div>
            <div class="sub">${m.subtitulo ?? m.tipo_recurso}</div>
          </div>
          <span class="top-list-count">${m.total}</span>
        </div>
      `,
      )
      .join("");
  } catch (error) {
    console.error("❌ Error al cargar materiales más solicitados:", error);
  }
}

// =====================================================
// ALUMNOS CON MÁS PRÉSTAMOS
// =====================================================
async function cargarAlumnos() {
  const contenedor = document.getElementById("lista-alumnos");

  try {
    const respuesta = await fetch(`${API_URL}/reportes/alumnos-mas-prestamos?periodo=${periodoSeleccionado()}&limite=5`);
    if (!respuesta.ok) throw new Error("No se pudo cargar alumnos con más préstamos.");
    const items = await respuesta.json();

    if (items.length === 0) {
      contenedor.innerHTML = '<p class="text-muted mb-0">Sin préstamos de alumnos en este periodo.</p>';
      return;
    }

    contenedor.innerHTML = items
      .map(
        (a, i) => `
        <div class="top-list-item">
          <span class="top-rank">${i + 1}</span>
          <div class="top-list-info">
            <div class="name">${a.nombre}</div>
            <div class="sub">${a.numero_control} · ${a.carrera_o_departamento ?? "—"}</div>
          </div>
          <span class="top-list-count">${a.total}</span>
        </div>
      `,
      )
      .join("");
  } catch (error) {
    console.error("❌ Error al cargar alumnos con más préstamos:", error);
  }
}

// =====================================================
// INVENTARIO DE BAJAS
// =====================================================
async function cargarBajas() {
  const tbody = document.getElementById("tabla-bajas");

  try {
    const respuesta = await fetch(`${API_URL}/reportes/bajas`);
    if (!respuesta.ok) throw new Error("No se pudo cargar el inventario de bajas.");
    const items = await respuesta.json();

    document.getElementById("total-bajas").textContent = items.length;

    if (items.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted py-4">Sin materiales dados de baja.</td></tr>';
      return;
    }

    const claseMotivo = { Dañado: "danado", Perdido: "perdido", Obsoleto: "obsoleto" };

    tbody.innerHTML = items
      .map(
        (b) => `
        <tr>
          <td>${b.titulo}</td>
          <td>${b.tipo_recurso}</td>
          <td><span class="badge-motivo ${claseMotivo[b.motivo] ?? ""}">${b.motivo}</span></td>
          <td>${new Date(b.fecha_hora_baja).toLocaleDateString("es-MX")}</td>
          <td>${formatoMoneda(b.valor_reposicion)}</td>
        </tr>
      `,
      )
      .join("");
  } catch (error) {
    console.error("❌ Error al cargar inventario de bajas:", error);
  }
}

// =====================================================
// MODAL: Dar de baja (buscador inteligente de recurso)
// =====================================================
const modalBajaEl = document.getElementById("modal-baja");
const modalBaja = new bootstrap.Modal(modalBajaEl);
const formBaja = document.getElementById("form-baja");
const idRecursoBajaInput = document.getElementById("baja-id-recurso");
const buscarRecursoBajaInput = document.getElementById("baja-buscar-recurso");
const recursoBajaResultados = document.getElementById("baja-recurso-resultados");
const recursoBajaChip = document.getElementById("baja-recurso-chip");

buscarRecursoBajaInput.addEventListener("input", () => {
  clearTimeout(debounceBajaRecurso);
  const texto = buscarRecursoBajaInput.value.trim();

  if (texto.length < 2) {
    recursoBajaResultados.classList.remove("activo");
    return;
  }

  debounceBajaRecurso = setTimeout(async () => {
    try {
      const respuesta = await fetch(`${API_URL}/catalogo?busqueda=${encodeURIComponent(texto)}&limite=6&pagina=1`);
      const data = await respuesta.json();
      renderizarResultadosRecursoBaja(data.items || []);
    } catch (error) {
      console.error("❌ Error al buscar recursos:", error);
    }
  }, 300);
});

function renderizarResultadosRecursoBaja(items) {
  if (items.length === 0) {
    recursoBajaResultados.innerHTML = '<div class="autocomplete-item sin-resultados">Sin resultados</div>';
    recursoBajaResultados.classList.add("activo");
    return;
  }

  recursoBajaResultados.innerHTML = items
    .map((item) => {
      const esLibro = item.tipo_recurso === "Libro";
      const icono = esLibro ? "bi-book" : "bi-laptop";
      const claseIcono = esLibro ? "libro" : "laptop";
      const disponible = item.estado_disponibilidad === "Disponible";

      return `
        <div class="autocomplete-item" data-id="${item.id_recurso}" data-tipo="${item.tipo_recurso}" data-nombre="${item.titulo}" data-detalle="${item.subtitulo ?? ""}">
          <span class="icono ${claseIcono}"><i class="bi ${icono}"></i></span>
          <div class="texto">
            <div class="principal">${item.titulo}</div>
            <div class="secundario">${item.subtitulo ?? ""}</div>
          </div>
          <span class="disponibilidad ${disponible ? "si" : "no"}">${item.estado_disponibilidad}</span>
        </div>
      `;
    })
    .join("");

  recursoBajaResultados.classList.add("activo");

  recursoBajaResultados.querySelectorAll(".autocomplete-item[data-id]").forEach((item) => {
    item.addEventListener("click", () => {
      idRecursoBajaInput.value = item.dataset.id;

      const esLibro = item.dataset.tipo === "Libro";
      document.getElementById("baja-recurso-chip-icono").innerHTML = `<i class="bi ${esLibro ? "bi-book" : "bi-laptop"}"></i>`;
      document.getElementById("baja-recurso-chip-nombre").textContent = item.dataset.nombre;
      document.getElementById("baja-recurso-chip-detalle").textContent = item.dataset.detalle;

      recursoBajaChip.classList.add("activo");
      buscarRecursoBajaInput.value = "";
      buscarRecursoBajaInput.style.display = "none";
      recursoBajaResultados.classList.remove("activo");
    });
  });
}

document.getElementById("baja-recurso-quitar").addEventListener("click", () => {
  idRecursoBajaInput.value = "";
  recursoBajaChip.classList.remove("activo");
  buscarRecursoBajaInput.style.display = "block";
  buscarRecursoBajaInput.value = "";
  buscarRecursoBajaInput.focus();
});

document.addEventListener("click", (event) => {
  if (!event.target.closest("#baja-buscar-recurso") && !event.target.closest("#baja-recurso-resultados")) {
    recursoBajaResultados.classList.remove("activo");
  }
});

modalBajaEl.addEventListener("show.bs.modal", () => {
  formBaja.reset();
  idRecursoBajaInput.value = "";
  recursoBajaChip.classList.remove("activo");
  buscarRecursoBajaInput.style.display = "block";
  recursoBajaResultados.classList.remove("activo");
});

document.getElementById("btn-guardar-baja").addEventListener("click", async () => {
  const id_recurso = idRecursoBajaInput.value;
  const motivo = document.getElementById("baja-motivo").value;
  const valor_reposicion = parseFloat(document.getElementById("baja-valor").value) || 0;
  const notas = document.getElementById("baja-notas").value.trim() || null;

  if (!id_recurso) {
    alert("Selecciona un recurso de los resultados de búsqueda.");
    return;
  }

  const btnGuardar = document.getElementById("btn-guardar-baja");
  btnGuardar.disabled = true;

  try {
    const respuesta = await fetch(`${API_URL}/reportes/bajas`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id_recurso, motivo, valor_reposicion, notas, responsable: RESPONSABLE_ACTUAL }),
    });

    const data = await respuesta.json();
    if (!respuesta.ok) throw new Error(data.error || "No se pudo dar de baja el recurso.");

    modalBaja.hide();
    await Promise.all([cargarBajas(), cargarResumen()]);
  } catch (error) {
    console.error("❌ Error al dar de baja:", error);
    alert(error.message);
  } finally {
    btnGuardar.disabled = false;
  }
});

// =====================================================
// EXPORTAR PDF / EXCEL
// =====================================================
function nombreArchivoDesdeRespuesta(respuesta, respaldo) {
  const disposition = respuesta.headers.get("Content-Disposition") || "";
  const coincidencia = disposition.match(/filename="?([^"]+)"?/i);
  return coincidencia?.[1] || respaldo;
}

async function descargarReporte(formato) {
  const boton =
    formato === "pdf"
      ? document.getElementById("btn-exportar-pdf")
      : document.getElementById("btn-exportar-excel");
  const textoOriginal = boton.innerHTML;

  boton.disabled = true;
  boton.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Generando...';

  try {
    const respuesta = await fetch(
      `${API_URL}/reportes/exportar/${formato}?periodo=${periodoSeleccionado()}`,
    );

    if (!respuesta.ok) {
      const data = await respuesta.json().catch(() => ({}));
      throw new Error(data.error || "No se pudo generar el reporte.");
    }

    const blob = await respuesta.blob();
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement("a");
    enlace.href = url;
    enlace.download = nombreArchivoDesdeRespuesta(
      respuesta,
      `reporte-biblioteca-${periodoSeleccionado()}.${formato === "pdf" ? "pdf" : "xlsx"}`,
    );
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
    URL.revokeObjectURL(url);
  } catch (error) {
    console.error(`❌ Error al exportar ${formato}:`, error);
    alert(error.message);
  } finally {
    boton.disabled = false;
    boton.innerHTML = textoOriginal;
  }
}

document.getElementById("btn-exportar-pdf").addEventListener("click", () => {
  descargarReporte("pdf");
});

document.getElementById("btn-exportar-excel").addEventListener("click", () => {
  descargarReporte("excel");
});

// =====================================================
// Cambio de periodo: recarga todo lo que depende de él
// =====================================================
function cargarTodoElPeriodo() {
  cargarMateriales();
  cargarAlumnos();
}

document.getElementById("filtro-periodo").addEventListener("change", cargarTodoElPeriodo);

// =====================================================
// Inicio
// =====================================================
document.addEventListener("DOMContentLoaded", () => {
  cargarResumen();
  cargarBajas();
  cargarTodoElPeriodo();
});
