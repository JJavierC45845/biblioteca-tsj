const API_URL = `${window.location.origin}/api`;

const LIMITE_CARRERAS = 9;

let carreras = [];
let paginaActual = 1;
let debounceBusqueda = null;

const formCarrera = document.getElementById("form-carrera");
const inputCarrera = document.getElementById("nueva-carrera");
const inputCarreraIdEditar = document.getElementById("carrera-id-editar");
const buscarCarreraInput = document.getElementById("buscar-carrera-input");
const carrerasContainer = document.getElementById("carreras-container");
const totalCarreras = document.getElementById("total-carreras");
const textoBotonCarrera = document.getElementById("texto-boton-carrera");
const cancelarEdicionBtn = document.getElementById("cancelar-edicion-carrera");
const paginaInfo = document.getElementById("pagina-info-carreras");
const botonAnterior = document.querySelector(
  ".panel-botones-paginador .anterior",
);
const botonSiguiente = document.querySelector(
  ".panel-botones-paginador .siguiente",
);

function escaparHtml(texto = "") {
  return String(texto)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function crearTarjetaCarrera(carrera) {
  return `
    <div class="col-md-6 col-xl-4">
      <div class="catalog-card carrera-card">
        <div class="catalog-icon carrera">
          <i class="bi bi-mortarboard"></i>
        </div>
        <div class="catalog-content">
          <h5 title="${escaparHtml(carrera.nombre)}">${escaparHtml(carrera.nombre)}</h5>
          <p>Carrera institucional</p>
          <span class="estado disponible">Activa</span>
        </div>
        <div class="catalog-actions">
          <button class="btn-action edit" data-id="${carrera.id_carrera}" title="Editar carrera">
            <i class="bi bi-pencil"></i>
          </button>
          <button class="btn-action delete" data-id="${carrera.id_carrera}" title="Eliminar carrera">
            <i class="bi bi-trash"></i>
          </button>
        </div>
      </div>
    </div>
  `;
}

function renderizarCarreras(items) {
  carreras = Array.isArray(items) ? items : [];

  if (!carreras.length) {
    carrerasContainer.innerHTML =
      '<p class="text-muted">No hay carreras que mostrar.</p>';
    return;
  }

  carrerasContainer.innerHTML = carreras.map(crearTarjetaCarrera).join("");
}

function actualizarPaginador(pagina, totalPaginas) {
  paginaInfo.textContent = `Página ${pagina} de ${totalPaginas}`;
  botonAnterior.disabled = pagina <= 1;
  botonSiguiente.disabled = pagina >= totalPaginas;
}

function limpiarFormulario() {
  inputCarreraIdEditar.value = "";
  inputCarrera.value = "";
  textoBotonCarrera.textContent = "Agregar";
  cancelarEdicionBtn.classList.add("d-none");
  formCarrera.querySelector("i").className = "bi bi-plus-lg";
}

function activarEdicion(carrera) {
  inputCarreraIdEditar.value = carrera.id_carrera;
  inputCarrera.value = carrera.nombre;
  textoBotonCarrera.textContent = "Guardar";
  cancelarEdicionBtn.classList.remove("d-none");
  formCarrera.querySelector("i").className = "bi bi-check-lg";
  inputCarrera.focus();
}

async function cargarCarreras(pagina = 1) {
  try {
    const params = new URLSearchParams({
      pagina,
      limite: LIMITE_CARRERAS,
    });
    const busqueda = buscarCarreraInput.value.trim();

    if (busqueda) params.set("busqueda", busqueda);

    const respuesta = await fetch(`${API_URL}/carreras?${params.toString()}`);
    if (!respuesta.ok) throw new Error("No se pudieron cargar las carreras.");

    const data = await respuesta.json();
    paginaActual = data.pagina;
    totalCarreras.textContent = data.total;

    renderizarCarreras(data.items);
    actualizarPaginador(data.pagina, data.totalPaginas);
  } catch (error) {
    console.error("❌ Error al cargar carreras:", error);
    carrerasContainer.innerHTML =
      '<p class="text-danger">No se pudieron cargar las carreras.</p>';
  }
}

async function guardarCarrera(nombre) {
  const id = inputCarreraIdEditar.value;
  const url = id ? `${API_URL}/carreras/${id}` : `${API_URL}/carreras`;
  const method = id ? "PATCH" : "POST";

  const respuesta = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ nombre }),
  });
  const data = await respuesta.json().catch(() => ({}));

  if (!respuesta.ok) {
    throw new Error(data.error || "No se pudo guardar la carrera.");
  }

  return data;
}

async function eliminarCarrera(id, nombre) {
  const confirmado = await window.BibliotecaUI.confirmar(
    `¿Eliminar la carrera "${nombre}"?`,
    {
      titulo: "Eliminar carrera",
      textoAceptar: "Eliminar",
    },
  );

  if (!confirmado) return;

  try {
    const respuesta = await fetch(`${API_URL}/carreras/${id}`, {
      method: "DELETE",
    });
    const data = await respuesta.json().catch(() => ({}));

    if (!respuesta.ok) {
      throw new Error(data.error || "No se pudo eliminar la carrera.");
    }

    await cargarCarreras(paginaActual);
  } catch (error) {
    console.error("❌ Error al eliminar carrera:", error);
    alert(error.message);
  }
}

formCarrera.addEventListener("submit", async (event) => {
  event.preventDefault();
  const nombre = inputCarrera.value.trim();

  if (!nombre) {
    alert("Escribe el nombre de la carrera.");
    inputCarrera.focus();
    return;
  }

  try {
    await guardarCarrera(nombre);
    limpiarFormulario();
    await cargarCarreras(paginaActual);
  } catch (error) {
    console.error("❌ Error al guardar carrera:", error);
    alert(error.message);
  }
});

carrerasContainer.addEventListener("click", (event) => {
  const botonEditar = event.target.closest(".btn-action.edit");
  const botonEliminar = event.target.closest(".btn-action.delete");

  if (botonEditar) {
    const carrera = carreras.find(
      (item) => Number(item.id_carrera) === Number(botonEditar.dataset.id),
    );
    if (carrera) activarEdicion(carrera);
  }

  if (botonEliminar) {
    const carrera = carreras.find(
      (item) => Number(item.id_carrera) === Number(botonEliminar.dataset.id),
    );
    eliminarCarrera(botonEliminar.dataset.id, carrera?.nombre || "esta carrera");
  }
});

buscarCarreraInput.addEventListener("input", () => {
  clearTimeout(debounceBusqueda);
  debounceBusqueda = setTimeout(() => cargarCarreras(1), 350);
});

botonAnterior.addEventListener("click", () => {
  if (paginaActual > 1) cargarCarreras(paginaActual - 1);
});

botonSiguiente.addEventListener("click", () => {
  cargarCarreras(paginaActual + 1);
});

cancelarEdicionBtn.addEventListener("click", limpiarFormulario);

document.addEventListener("DOMContentLoaded", () => cargarCarreras(1));
