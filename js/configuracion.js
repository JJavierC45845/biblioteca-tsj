const API_URL = `${window.location.origin}/api`;
let consumiblesActuales = [];
let logoInstitucionalActual = null;

function inicializarSelectorTema() {
  const selector = document.getElementById("cfg-tema-apariencia");
  if (!selector) return;

  selector.value = window.BibliotecaTema?.obtener?.() || "auto";
  selector.addEventListener("change", () => {
    window.BibliotecaTema?.guardar?.(selector.value);
  });
}

function formatoFecha(fechaIso) {
  return new Date(fechaIso).toLocaleString("es-MX", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function renderizarConsumibles(items) {
  const tabla = document.getElementById("tabla-consumibles");
  if (!tabla) return;

  consumiblesActuales = Array.isArray(items) ? items : [];

  if (!consumiblesActuales.length) {
    tabla.innerHTML = `
      <tr>
        <td colspan="3" class="text-muted">No hay consumibles registrados.</td>
      </tr>
    `;
    return;
  }

  tabla.innerHTML = consumiblesActuales
    .map(
      (item) => `
        <tr data-id="${item.id_consumible}">
          <td>
            <strong>${item.nombre}</strong>
            <span>${item.tipo} · ${item.unidad}</span>
          </td>
          <td>
            <input
              type="number"
              min="0"
              value="${item.stock_actual}"
              data-campo="stock_actual"
            />
          </td>
          <td>
            <input
              type="number"
              min="0"
              value="${item.stock_minimo}"
              data-campo="stock_minimo"
            />
          </td>
        </tr>
      `,
    )
    .join("");
}

function renderizarLogo(logo) {
  const preview = document.getElementById("cfg-logo-preview");
  if (!preview) return;

  if (logo) {
    preview.innerHTML = `<img src="${logo}" alt="Logo institucional" />`;
    return;
  }

  preview.innerHTML = '<i class="bi bi-mortarboard"></i>';
}

async function cargarConsumibles() {
  try {
    const respuesta = await fetch(`${API_URL}/consumibles`);
    if (!respuesta.ok) throw new Error("No se pudieron cargar consumibles.");
    renderizarConsumibles(await respuesta.json());
  } catch (error) {
    console.error("❌ Error al cargar consumibles:", error);
  }
}

function obtenerConsumiblesFormulario() {
  return Array.from(document.querySelectorAll("#tabla-consumibles tr[data-id]"))
    .map((fila) => ({
      id_consumible: Number(fila.dataset.id),
      stock_actual: Number(
        fila.querySelector('[data-campo="stock_actual"]')?.value || 0,
      ),
      stock_minimo: Number(
        fila.querySelector('[data-campo="stock_minimo"]')?.value || 0,
      ),
    }))
    .filter((item) => item.id_consumible);
}

async function guardarConsumibles() {
  const consumibles = obtenerConsumiblesFormulario();
  if (!consumibles.length) return;

  const respuesta = await fetch(`${API_URL}/consumibles`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ consumibles }),
  });
  const data = await respuesta.json().catch(() => ({}));

  if (!respuesta.ok) {
    throw new Error(data.error || "No se pudieron guardar consumibles.");
  }

  renderizarConsumibles(data.consumibles);
}

// =====================================================
// CARGAR CONFIGURACIÓN
// =====================================================
async function cargarConfiguracion() {
  try {
    const respuesta = await fetch(`${API_URL}/configuracion`);
    if (!respuesta.ok) throw new Error("No se pudo cargar la configuración.");
    const cfg = await respuesta.json();

    // Institución
    document.getElementById("cfg-nombre-institucion").value =
      cfg.nombre_institucion;
    document.getElementById("cfg-campus").value = cfg.campus;
    document.getElementById("resumen-institucion").textContent =
      cfg.nombre_institucion;
    logoInstitucionalActual = cfg.logo_institucional || null;
    renderizarLogo(logoInstitucionalActual);

    // Respaldo
    document.getElementById("cfg-frecuencia-respaldo").value =
      cfg.frecuencia_respaldo;
    document.getElementById("cfg-hora-respaldo").value =
      cfg.hora_respaldo?.slice(0, 5) ?? "03:00";
    document.getElementById("resumen-frecuencia-respaldo").textContent =
      cfg.frecuencia_respaldo;

    // Días de préstamo
    const dias = cfg.diasPrestamo || {};
    document.getElementById("dias-alumno-libro").value =
      dias.Alumno?.Libro ?? 7;
    document.getElementById("dias-alumno-laptop").value =
      dias.Alumno?.Laptop ?? 2;
    document.getElementById("dias-docente-libro").value =
      dias.Docente?.Libro ?? 15;
    document.getElementById("dias-docente-laptop").value =
      dias.Docente?.Laptop ?? 5;
    document.getElementById("dias-bibliotecario-libro").value =
      dias.Bibliotecario?.Libro ?? 30;
    document.getElementById("dias-bibliotecario-laptop").value =
      dias.Bibliotecario?.Laptop ?? 10;

    // Costos y multas
    document.getElementById("cfg-costo-bn").value = cfg.costo_hoja_bn;
    document.getElementById("cfg-costo-color").value = cfg.costo_hoja_color;
    document.getElementById("cfg-multa-diaria").value = cfg.multa_diaria;
    document.getElementById("cfg-fondo-inicial").value = cfg.fondo_inicial_caja;
    document.getElementById("cfg-umbral-stock").value =
      cfg.umbral_stock_critico;
  } catch (error) {
    console.error("❌ Error al cargar configuración:", error);
  }
}

// =====================================================
// GUARDAR CAMBIOS
// =====================================================
document
  .getElementById("btn-guardar-config")
  .addEventListener("click", async () => {
    const datos = {
      nombre_institucion: document
        .getElementById("cfg-nombre-institucion")
        .value.trim(),
      campus: document.getElementById("cfg-campus").value.trim(),
      costo_hoja_bn:
        parseFloat(document.getElementById("cfg-costo-bn").value) || 0,
      costo_hoja_color:
        parseFloat(document.getElementById("cfg-costo-color").value) || 0,
      multa_diaria:
        parseFloat(document.getElementById("cfg-multa-diaria").value) || 0,
      fondo_inicial_caja:
        parseFloat(document.getElementById("cfg-fondo-inicial").value) || 0,
      umbral_stock_critico:
        parseInt(document.getElementById("cfg-umbral-stock").value, 10) || 0,
      frecuencia_respaldo: document.getElementById("cfg-frecuencia-respaldo")
        .value,
      hora_respaldo:
        document.getElementById("cfg-hora-respaldo").value || "03:00",
      logo_institucional: logoInstitucionalActual,
      diasPrestamo: {
        Alumno: {
          Libro: parseInt(
            document.getElementById("dias-alumno-libro").value,
            10,
          ),
          Laptop: parseInt(
            document.getElementById("dias-alumno-laptop").value,
            10,
          ),
        },
        Docente: {
          Libro: parseInt(
            document.getElementById("dias-docente-libro").value,
            10,
          ),
          Laptop: parseInt(
            document.getElementById("dias-docente-laptop").value,
            10,
          ),
        },
        Bibliotecario: {
          Libro: parseInt(
            document.getElementById("dias-bibliotecario-libro").value,
            10,
          ),
          Laptop: parseInt(
            document.getElementById("dias-bibliotecario-laptop").value,
            10,
          ),
        },
      },
    };

    const boton = document.getElementById("btn-guardar-config");
    boton.disabled = true;

    try {
      const respuesta = await fetch(`${API_URL}/configuracion`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(datos),
      });

      const data = await respuesta.json();
      if (!respuesta.ok)
        throw new Error(data.error || "No se pudo guardar la configuración.");

      await guardarConsumibles();
      alert("Configuración guardada con éxito.");
      window.location.reload();
    } catch (error) {
      console.error("❌ Error al guardar configuración:", error);
      alert(error.message);
    } finally {
      boton.disabled = false;
    }
  });

// =====================================================
// RESPALDOS
// =====================================================
async function cargarHistorialRespaldos() {
  const contenedor = document.getElementById("historial-respaldos-lista");

  try {
    const respuesta = await fetch(
      `${API_URL}/configuracion/respaldos?limite=5`,
    );
    if (!respuesta.ok)
      throw new Error("No se pudo cargar el historial de respaldos.");
    const items = await respuesta.json();

    if (items.length === 0) {
      contenedor.innerHTML =
        '<p class="text-muted mb-0" style="font-size: 0.85rem;">Aún no se ha generado ningún respaldo.</p>';
      document.getElementById("resumen-ultimo-respaldo").textContent =
        "Sin respaldos aún";
      document.getElementById("respaldo-estado-titulo").textContent =
        "Sin respaldos registrados";
      document.getElementById("respaldo-estado-detalle").textContent =
        "Genera el primero con el botón de abajo";
      return;
    }

    contenedor.innerHTML = items
      .map(
        (r) => `
        <div class="historial-item">
          <span class="fecha">
            <i class="bi ${r.estado === "Exitoso" ? "bi-check-circle-fill text-success" : "bi-x-circle-fill text-danger"}"></i>
            ${formatoFecha(r.fecha_hora)}
            <small>${r.tipo || "Manual"} · ${r.destino || "Local"}</small>
          </span>
          <span class="peso">${parseFloat(r.peso_mb || 0).toFixed(2)} MB</span>
        </div>
      `,
      )
      .join("");

    const ultimo = items[0];
    document.getElementById("resumen-ultimo-respaldo").textContent =
      formatoFecha(ultimo.fecha_hora);
    document.getElementById("respaldo-estado-titulo").textContent =
      ultimo.estado === "Exitoso"
        ? "Último respaldo exitoso"
        : "Último respaldo fallido";
    document.getElementById("respaldo-estado-detalle").textContent =
      `${formatoFecha(ultimo.fecha_hora)} · ${parseFloat(ultimo.peso_mb || 0).toFixed(2)} MB · ${ultimo.nombre_archivo || "sin archivo"}`;
  } catch (error) {
    console.error("❌ Error al cargar respaldos:", error);
  }
}

document
  .getElementById("btn-generar-respaldo")
  .addEventListener("click", async () => {
    const boton = document.getElementById("btn-generar-respaldo");
    boton.disabled = true;

    try {
      const respuesta = await fetch(`${API_URL}/configuracion/respaldos`, {
        method: "POST",
      });
      const data = await respuesta.json();
      if (!respuesta.ok)
        throw new Error(data.error || "No se pudo generar el respaldo.");

      await cargarHistorialRespaldos();
    } catch (error) {
      console.error("❌ Error al generar respaldo:", error);
      alert(error.message);
    } finally {
      boton.disabled = false;
    }
  });

document
  .getElementById("cfg-logo-institucional")
  .addEventListener("change", (event) => {
    const archivo = event.target.files?.[0];
    if (!archivo) return;

    if (!archivo.type.startsWith("image/")) {
      alert("Selecciona un archivo de imagen válido.");
      event.target.value = "";
      return;
    }

    if (archivo.size > 1.5 * 1024 * 1024) {
      alert("El logo debe pesar menos de 1.5 MB.");
      event.target.value = "";
      return;
    }

    const lector = new FileReader();
    lector.onload = () => {
      logoInstitucionalActual = lector.result;
      renderizarLogo(logoInstitucionalActual);
    };
    lector.readAsDataURL(archivo);
  });

// =====================================================
// Inicio
// =====================================================
document.addEventListener("DOMContentLoaded", () => {
  inicializarSelectorTema();
  cargarConfiguracion();
  cargarConsumibles();
  cargarHistorialRespaldos();
});
