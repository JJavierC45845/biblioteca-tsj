const API_URL = `${window.location.origin}/api`;

function formatoMoneda(valor) {
  const numero = parseFloat(valor) || 0;
  return (
    "$" +
    numero.toLocaleString("es-MX", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    })
  );
}

function formatoFecha(fechaIso) {
  return new Date(fechaIso).toLocaleDateString("es-MX");
}

function formatoFechaRelativa(fechaIso) {
  const fecha = new Date(fechaIso);
  const hoy = new Date();
  const hora = fecha.toLocaleTimeString("es-MX", {
    hour: "2-digit",
    minute: "2-digit",
  });

  if (fecha.toDateString() === hoy.toDateString()) return `Hoy, ${hora}`;

  const ayer = new Date(hoy);
  ayer.setDate(hoy.getDate() - 1);
  if (fecha.toDateString() === ayer.toDateString()) return `Ayer, ${hora}`;

  return fecha.toLocaleDateString("es-MX");
}

// =====================================================
// TARJETAS PRINCIPALES
// =====================================================
async function cargarTarjetas() {
  try {
    const respuesta = await fetch(`${API_URL}/dashboard/tarjetas`);
    if (!respuesta.ok) throw new Error("No se pudieron cargar las tarjetas.");
    const data = await respuesta.json();

    document.getElementById("card-total-libros").textContent =
      data.totalLibros.toLocaleString("es-MX");
    document.getElementById("card-usuarios-activos").textContent =
      data.usuariosActivos.toLocaleString("es-MX");
    document.getElementById("card-prestamos-activos").textContent =
      data.prestamosActivos.toLocaleString("es-MX");
    document.getElementById("card-reservas-activas").textContent =
      data.reservasActivas.toLocaleString("es-MX");
  } catch (error) {
    console.error("❌ Error al cargar tarjetas principales:", error);
  }
}

// =====================================================
// KPIs DE RIESGO
// =====================================================
async function cargarKpisRiesgo() {
  try {
    const respuesta = await fetch(`${API_URL}/dashboard/riesgo`);
    if (!respuesta.ok)
      throw new Error("No se pudieron cargar los KPIs de riesgo.");
    const data = await respuesta.json();

    document.getElementById("kpi-multas-pendientes").textContent =
      formatoMoneda(data.multasPendientes);
    document.getElementById("kpi-usuarios-bloqueados").textContent =
      data.usuariosBloqueados;
    document.getElementById("kpi-stock-critico").textContent =
      data.alertasStockCritico;
    document.getElementById("stock-critico-umbral").textContent =
      data.umbralStock;
  } catch (error) {
    console.error("❌ Error al cargar KPIs de riesgo:", error);
  }
}

// =====================================================
// DETALLE DE STOCK CRÍTICO (modal)
// =====================================================
async function cargarDetalleStockCritico() {
  const contenedor = document.getElementById("stock-critico-lista");
  contenedor.innerHTML = '<p class="text-muted mb-0">Cargando...</p>';

  try {
    const respuesta = await fetch(`${API_URL}/dashboard/stock-critico`);
    if (!respuesta.ok)
      throw new Error("No se pudo cargar el detalle de stock crítico.");
    const items = await respuesta.json();

    if (items.length === 0) {
      contenedor.innerHTML =
        '<p class="text-muted mb-0">No hay títulos ni modelos en stock crítico ahora mismo. 🎉</p>';
      return;
    }

    contenedor.innerHTML = items
      .map(
        (item) => `
        <div class="semaforo-item">
          <span class="semaforo-label">
            <span class="semaforo-dot ${item.color}"></span>
            ${item.nombre}
            <span class="text-muted" style="font-size: 0.76rem;">(${item.tipo})</span>
          </span>
          <span class="semaforo-value">${item.disponibles} / ${item.total} disponibles (${item.porcentaje}%)</span>
        </div>
      `,
      )
      .join("");
  } catch (error) {
    console.error("❌ Error al cargar detalle de stock crítico:", error);
    contenedor.innerHTML =
      '<p class="text-danger mb-0">No se pudo cargar el detalle.</p>';
  }
}

document
  .getElementById("card-stock-critico")
  .addEventListener("click", cargarDetalleStockCritico);

// =====================================================
// LIBROS / LAPTOPS PRESTADOS RECIENTEMENTE
// =====================================================
function filaPrestamoReciente(item) {
  const devuelto = Boolean(item.fecha_hora_entrega_real);
  return `
    <tr>
      <td>${item.titulo}</td>
      <td>${formatoFecha(item.fecha_hora_inicio)}</td>
      <td><span class="badge-custom">${devuelto ? "Devuelto" : "Prestado"}</span></td>
    </tr>
  `;
}

async function cargarLibrosRecientes() {
  const tbody = document.getElementById("tabla-libros-recientes");
  try {
    const respuesta = await fetch(
      `${API_URL}/dashboard/libros-recientes?limite=4`,
    );
    if (!respuesta.ok)
      throw new Error("No se pudieron cargar los libros recientes.");
    const items = await respuesta.json();

    tbody.innerHTML = items.length
      ? items.map(filaPrestamoReciente).join("")
      : '<tr><td colspan="3" class="text-center text-muted py-3">Sin préstamos de libros aún.</td></tr>';
  } catch (error) {
    console.error("❌ Error al cargar libros recientes:", error);
  }
}

async function cargarLaptopsRecientes() {
  const tbody = document.getElementById("tabla-laptops-recientes");
  try {
    const respuesta = await fetch(
      `${API_URL}/dashboard/laptops-recientes?limite=4`,
    );
    if (!respuesta.ok)
      throw new Error("No se pudieron cargar las laptops recientes.");
    const items = await respuesta.json();

    tbody.innerHTML = items.length
      ? items.map(filaPrestamoReciente).join("")
      : '<tr><td colspan="3" class="text-center text-muted py-3">Sin préstamos de laptops aún.</td></tr>';
  } catch (error) {
    console.error("❌ Error al cargar laptops recientes:", error);
  }
}

// =====================================================
// SEMÁFORO DE INVENTARIO
// =====================================================
async function cargarSemaforo() {
  const contenedor = document.getElementById("semaforo-contenedor");
  try {
    const respuesta = await fetch(`${API_URL}/dashboard/semaforo?limite=5`);
    if (!respuesta.ok)
      throw new Error("No se pudo cargar el semáforo de inventario.");
    const items = await respuesta.json();

    if (items.length === 0) {
      contenedor.innerHTML =
        '<p class="text-muted mb-0">Sin datos de inventario.</p>';
      return;
    }

    contenedor.innerHTML = items
      .map(
        (item) => `
        <div class="semaforo-item">
          <span class="semaforo-label"><span class="semaforo-dot ${item.color}"></span> ${item.nombre}</span>
          <span class="semaforo-value">${item.etiqueta}</span>
        </div>
      `,
      )
      .join("");
  } catch (error) {
    console.error("❌ Error al cargar el semáforo de inventario:", error);
  }
}

// =====================================================
// BITÁCORA DE ACTIVIDAD RECIENTE
// =====================================================
async function cargarBitacora() {
  const contenedor = document.getElementById("bitacora-contenedor");
  try {
    const respuesta = await fetch(`${API_URL}/dashboard/bitacora?limite=4`);
    if (!respuesta.ok) throw new Error("No se pudo cargar la bitácora.");
    const items = await respuesta.json();

    if (items.length === 0) {
      contenedor.innerHTML =
        '<p class="text-muted mb-0">Sin actividad reciente.</p>';
      return;
    }

    const icono = {
      purple: "bi-person-plus",
      blue: "bi-shield-check",
      green: "bi-pencil",
      coral: "bi-trash",
    };

    contenedor.innerHTML = items
      .map(
        (item) => `
        <div class="bitacora-item">
          <span class="bitacora-icon ${item.icono}"><i class="bi ${icono[item.icono] || "bi-info-circle"}"></i></span>
          <div class="bitacora-text">
            <p><strong>${item.responsable_nombre}</strong> ${item.detalle}</p>
            <time>${formatoFechaRelativa(item.fecha_hora)}</time>
          </div>
        </div>
      `,
      )
      .join("");
  } catch (error) {
    console.error("❌ Error al cargar la bitácora:", error);
  }
}

// =====================================================
// Inicio
// =====================================================
document.addEventListener("DOMContentLoaded", () => {
  cargarTarjetas();
  cargarKpisRiesgo();
  cargarLibrosRecientes();
  cargarLaptopsRecientes();
  cargarSemaforo();
  cargarBitacora();
});
