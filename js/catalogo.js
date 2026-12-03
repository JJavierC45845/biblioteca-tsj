// URL base de la API en el mismo servidor donde se sirve el frontend.
const API_URL = `${window.location.origin}/api`;

const catalogoContainer = document.getElementById("catalogo-container");
const puedeAdministrarCatalogo =
  window.BibliotecaAuth?.esAdministrador?.() ?? false;
const buscarCatalogoInput = document.getElementById("buscar-catalogo-input");
const buscarCatalogoHeader = document.getElementById("buscar-catalogo-header");
const filtroTipoCatalogo = document.getElementById("filtro-tipo-catalogo");
const filtroEstadoCatalogo = document.getElementById("filtro-estado-catalogo");
let debounceBusquedaCatalogo = null;

// =====================================================
// Estado de paginación
// =====================================================
const LIMITE_POR_PAGINA = 12;
let paginaActual = 1;

async function cargarCarrerasCatalogo() {
  const selects = [
    document.getElementById("carrera"),
    document.getElementById("carrera-editar"),
  ].filter(Boolean);

  if (!selects.length) return;

  try {
    const respuesta = await fetch(`${API_URL}/carreras`);
    if (!respuesta.ok) throw new Error("No se pudieron cargar las carreras.");
    const carreras = await respuesta.json();
    const opciones = carreras
      .map(
        (carrera) =>
          `<option value="${carrera.nombre}">${carrera.nombre}</option>`,
      )
      .join("");

    selects.forEach((select) => {
      const valorActual = select.value;
      select.innerHTML = `
        <option selected>Seleccionar carrera</option>
        ${opciones}
      `;
      if (valorActual) select.value = valorActual;
    });
  } catch (error) {
    console.error("❌ Error al cargar carreras del catálogo:", error);
  }
}

// =====================================================
// Crear tarjeta HTML de un elemento del catálogo (libro o laptop)
// =====================================================
function crearTarjetaCatalogo(item) {
  const tipoRecurso = item.tipo_recurso ?? item.tipo;
  const esLibro = tipoRecurso === "Libro";
  const tipoDato = esLibro ? "libro" : "laptop";
  const iconoClase = esLibro ? "book" : "laptop";
  const icono = esLibro ? "bi-book" : "bi-laptop";
  const disponible = item.estado_disponibilidad === "Disponible";
  const idItem = item.id_recurso ?? item.id;
  const accionesHTML = puedeAdministrarCatalogo
    ? `
          <div class="catalog-actions">
            <button class="btn-action edit" data-tipo="${tipoDato}" data-id="${idItem}">
              <i class="bi bi-pencil"></i>
            </button>
            <button class="btn-action delete" data-tipo="${tipoDato}" data-id="${idItem}">
              <i class="bi bi-trash"></i>
            </button>
          </div>`
    : "";

  return `
      <div class="col-md-6 col-xl-4">
        <div class="catalog-card">
          <div class="catalog-icon ${iconoClase}">
            <i class="bi ${icono}"></i>
          </div>
          <div class="catalog-content">
            <h5>${item.titulo}</h5>
            <p>${item.subtitulo ?? ""}</p>
            <span class="estado ${disponible ? "disponible" : "prestado"}">
              ${item.estado_disponibilidad}
            </span>
          </div>
          ${accionesHTML}
        </div>
      </div>
    `;
}

function aplicarPermisosCatalogo() {
  if (puedeAdministrarCatalogo) return;

  document.getElementById("abrir-modal-libro")?.classList.add("d-none");
  document.getElementById("abrir-modal-laptop")?.classList.add("d-none");
}

// =====================================================
// Cargar SOLO la página solicitada (12 elementos) desde el backend.
// El backend hace el LIMIT/OFFSET en SQL, nunca trae la tabla completa.
// =====================================================
async function cargarCatalogo(pagina = 1) {
  try {
    const params = new URLSearchParams({
      pagina,
      limite: LIMITE_POR_PAGINA,
    });

    const busqueda = buscarCatalogoInput?.value.trim() || "";
    const tipo = filtroTipoCatalogo?.value || "todos";
    const estado = filtroEstadoCatalogo?.value || "todos";

    if (busqueda) params.set("busqueda", busqueda);
    if (tipo !== "todos") params.set("tipo", tipo);
    if (estado !== "todos") params.set("estado", estado);

    const respuesta = await fetch(`${API_URL}/catalogo?${params.toString()}`);

    if (!respuesta.ok) {
      throw new Error(`Error HTTP: ${respuesta.status}`);
    }

    const data = await respuesta.json();

    paginaActual = data.pagina;
    catalogoContainer.innerHTML = "";

    if (data.items.length === 0) {
      catalogoContainer.innerHTML =
        '<p class="text-muted">No hay elementos que mostrar.</p>';
    } else {
      data.items.forEach((item) => {
        catalogoContainer.insertAdjacentHTML(
          "beforeend",
          crearTarjetaCatalogo(item),
        );
      });
    }

    actualizarPaginador(data.pagina, data.totalPaginas);
  } catch (error) {
    console.error("❌ Error al cargar el catálogo:", error);
  }
}

// =====================================================
// Actualizar el texto "Página X de Y" y habilitar/deshabilitar botones
// =====================================================
function actualizarPaginador(pagina, totalPaginas) {
  const infoPagina = document.getElementById("pagina-info");
  const botonAnterior = document.querySelector(
    ".panel-botones-paginador .anterior",
  );
  const botonSiguiente = document.querySelector(
    ".panel-botones-paginador .siguiente",
  );

  if (infoPagina) {
    infoPagina.textContent = `Página ${pagina} de ${totalPaginas}`;
  }

  botonAnterior.disabled = pagina <= 1;
  botonSiguiente.disabled = pagina >= totalPaginas;
}

function sincronizarBuscadorHeader() {
  if (!buscarCatalogoHeader || !buscarCatalogoInput) return;
  buscarCatalogoHeader.value = buscarCatalogoInput.value;
}

function programarBusquedaCatalogo(valor) {
  if (buscarCatalogoInput) buscarCatalogoInput.value = valor;
  sincronizarBuscadorHeader();
  clearTimeout(debounceBusquedaCatalogo);
  debounceBusquedaCatalogo = setTimeout(() => cargarCatalogo(1), 350);
}

// =====================================================
// Botones de paginación (Anterior / Siguiente)
// =====================================================
document
  .querySelector(".panel-botones-paginador .anterior")
  .addEventListener("click", () => {
    if (paginaActual > 1) cargarCatalogo(paginaActual - 1);
  });

document
  .querySelector(".panel-botones-paginador .siguiente")
  .addEventListener("click", () => {
    cargarCatalogo(paginaActual + 1);
  });

buscarCatalogoInput?.addEventListener("input", (event) => {
  programarBusquedaCatalogo(event.target.value);
});

buscarCatalogoHeader?.addEventListener("input", (event) => {
  programarBusquedaCatalogo(event.target.value);
});

filtroTipoCatalogo?.addEventListener("change", () => cargarCatalogo(1));
filtroEstadoCatalogo?.addEventListener("change", () => cargarCatalogo(1));

// =====================================================
// Manejo de modales (abrir / cerrar)
// =====================================================
const modalLibro = document.getElementById("modal-libro");
const modalLaptop = document.getElementById("modal-laptop");
const modalEditarLibro = document.getElementById("modal-editar-libro");
const modalEditarLaptop = document.getElementById("modal-editar-laptop");

document.getElementById("abrir-modal-libro").onclick = () => {
  modalLibro.style.display = "block";
};
document.getElementById("cerrar-modal-libro").onclick = () => {
  modalLibro.style.display = "none";
};

document.getElementById("abrir-modal-laptop").onclick = () => {
  modalLaptop.style.display = "block";
};
document.getElementById("cerrar-modal-laptop").onclick = () => {
  modalLaptop.style.display = "none";
};

document.getElementById("cerrar-modal-editar-libro").onclick = () => {
  modalEditarLibro.style.display = "none";
};
document.getElementById("cerrar-modal-editar-laptop").onclick = () => {
  modalEditarLaptop.style.display = "none";
};

window.onclick = (event) => {
  if (event.target === modalLibro) modalLibro.style.display = "none";
  if (event.target === modalLaptop) modalLaptop.style.display = "none";
  if (event.target === modalEditarLibro)
    modalEditarLibro.style.display = "none";
  if (event.target === modalEditarLaptop)
    modalEditarLaptop.style.display = "none";
};

// =====================================================
// Registrar nuevo LIBRO (POST /api/libros)
// =====================================================
const formLibro = document.getElementById("form-libro");

formLibro.addEventListener("submit", async (event) => {
  event.preventDefault();

  const carreraInput = document.getElementById("carrera").value;

  const datos = {
    titulo: document.getElementById("titulo").value.trim(),
    autor: document.getElementById("autor").value.trim(),
    isbn: document.getElementById("isbn").value.trim() || null,
    editorial: document.getElementById("editorial").value.trim() || null,
    categoria: document.getElementById("categoria").value.trim() || null,
    carrera: carreraInput === "Seleccionar carrera" ? null : carreraInput,
    ejemplares: document.getElementById("ejemplares").value || 1,
    ubicacion: document.getElementById("ubicacion").value.trim() || null,
  };

  const botonGuardar = formLibro.querySelector(".btn-guardar");
  botonGuardar.disabled = true;

  try {
    const respuesta = await fetch(`${API_URL}/libros`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(datos),
    });

    if (!respuesta.ok) {
      const errorData = await respuesta.json();
      throw new Error(errorData.error || "Error al guardar el libro");
    }

    formLibro.reset();
    modalLibro.style.display = "none";
    await cargarCatalogo(paginaActual);
  } catch (error) {
    console.error("❌ Error al registrar libro:", error);
    alert(error.message || "No se pudo guardar el libro. Intenta de nuevo.");
  } finally {
    botonGuardar.disabled = false;
  }
});

// =====================================================
// Registrar nueva LAPTOP (POST /api/laptops)
// =====================================================
const formLaptop = document.getElementById("form-laptop");

formLaptop.addEventListener("submit", async (event) => {
  event.preventDefault();

  const datos = {
    marca: document.getElementById("marca").value.trim(),
    modelo: document.getElementById("modelo").value.trim(),
    numero_serie: document.getElementById("numero-serie").value.trim(),
    procesador: document.getElementById("procesador").value.trim() || null,
    almacenamiento:
      document.getElementById("almacenamiento").value.trim() || null,
    estado_bateria:
      document.getElementById("estado-bateria").value.trim() || null,
    observaciones:
      document.getElementById("observaciones").value.trim() || null,
  };

  const botonGuardar = formLaptop.querySelector(".btn-guardar");
  botonGuardar.disabled = true;

  try {
    const respuesta = await fetch(`${API_URL}/laptops`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(datos),
    });

    if (!respuesta.ok) {
      const errorData = await respuesta.json();
      throw new Error(errorData.error || "Error al guardar la laptop");
    }

    formLaptop.reset();
    modalLaptop.style.display = "none";
    await cargarCatalogo(paginaActual);
  } catch (error) {
    console.error("❌ Error al registrar laptop:", error);
    alert(error.message || "No se pudo guardar la laptop. Intenta de nuevo.");
  } finally {
    botonGuardar.disabled = false;
  }
});

// =====================================================
// EDITAR Y ELIMINAR (delegación de eventos, las tarjetas se
// crean dinámicamente así que los listeners van en el contenedor)
// =====================================================

const formEditarLibro = document.getElementById("form-editar-libro");
const formEditarLaptop = document.getElementById("form-editar-laptop");

// -----------------------------------------------------
// Abrir modal de editar y precargar los datos actuales
// -----------------------------------------------------
async function abrirEdicionLibro(id) {
  try {
    const respuesta = await fetch(`${API_URL}/libros/${id}`);
    if (!respuesta.ok) throw new Error("No se pudo cargar el libro.");
    const libro = await respuesta.json();

    document.getElementById("titulo-editar").value = libro.titulo ?? "";
    document.getElementById("autor-editar").value = libro.autor ?? "";
    document.getElementById("isbn-editar").value = libro.isbn ?? "";
    document.getElementById("editorial-editar").value = libro.editorial ?? "";
    document.getElementById("categoria-editar").value =
      libro.categoria_o_tema ?? "";
    document.getElementById("carrera-editar").value =
      libro.carrera_relacionada ?? "Seleccionar carrera";
    document.getElementById("ubicacion-editar").value = libro.ubicacion ?? "";

    formEditarLibro.dataset.idLibro = libro.id_libro;
    modalEditarLibro.style.display = "block";
  } catch (error) {
    console.error("❌ Error al cargar libro para editar:", error);
    alert("No se pudo cargar la información del libro.");
  }
}

async function abrirEdicionLaptop(id) {
  try {
    const respuesta = await fetch(`${API_URL}/laptops/${id}`);
    if (!respuesta.ok) throw new Error("No se pudo cargar la laptop.");
    const laptop = await respuesta.json();

    document.getElementById("marca-editar").value = laptop.marca ?? "";
    document.getElementById("modelo-editar").value = laptop.modelo ?? "";
    document.getElementById("numero-serie-editar").value =
      laptop.numero_serie ?? "";
    document.getElementById("procesador-editar").value =
      laptop.procesador ?? "";
    document.getElementById("almacenamiento-editar").value =
      laptop.almacenamiento ?? "";
    document.getElementById("estado-bateria-editar").value =
      laptop.estado_bateria ?? "";
    document.getElementById("observaciones-editar").value =
      laptop.observaciones ?? "";

    formEditarLaptop.dataset.idLaptop = laptop.id_laptop;
    modalEditarLaptop.style.display = "block";
  } catch (error) {
    console.error("❌ Error al cargar laptop para editar:", error);
    alert("No se pudo cargar la información de la laptop.");
  }
}

// -----------------------------------------------------
// Eliminar (con confirmación)
// -----------------------------------------------------
async function eliminarItem(tipo, id) {
  const endpoint = tipo === "libro" ? "libros" : "laptops";
  const etiqueta = tipo === "libro" ? "este libro" : "esta laptop";

  const confirmado = await window.BibliotecaUI.confirmar(
    `¿Seguro que quieres eliminar ${etiqueta}? Esta acción no se puede deshacer.`,
    {
      titulo: "Eliminar recurso",
      textoAceptar: "Eliminar",
    },
  );

  if (!confirmado) {
    return;
  }

  try {
    const respuesta = await fetch(`${API_URL}/${endpoint}/${id}`, {
      method: "DELETE",
    });

    const data = await respuesta.json();

    if (!respuesta.ok) {
      throw new Error(data.error || "No se pudo eliminar.");
    }

    await cargarCatalogo(paginaActual);
  } catch (error) {
    console.error("❌ Error al eliminar:", error);
    alert(error.message);
  }
}

// -----------------------------------------------------
// Delegación de clics dentro del contenedor del catálogo
// -----------------------------------------------------
catalogoContainer.addEventListener("click", (event) => {
  if (!puedeAdministrarCatalogo) return;

  const botonEditar = event.target.closest(".btn-action.edit");
  const botonEliminar = event.target.closest(".btn-action.delete");

  if (botonEditar) {
    const { tipo, id } = botonEditar.dataset;
    if (tipo === "libro") abrirEdicionLibro(id);
    if (tipo === "laptop") abrirEdicionLaptop(id);
  }

  if (botonEliminar) {
    const { tipo, id } = botonEliminar.dataset;
    eliminarItem(tipo, id);
  }
});

// -----------------------------------------------------
// Enviar cambios: editar LIBRO (PUT /api/libros/:id)
// -----------------------------------------------------
formEditarLibro.addEventListener("submit", async (event) => {
  event.preventDefault();

  const id = formEditarLibro.dataset.idLibro;
  const carreraInput = document.getElementById("carrera-editar").value;

  const datos = {
    titulo: document.getElementById("titulo-editar").value.trim(),
    autor: document.getElementById("autor-editar").value.trim(),
    isbn: document.getElementById("isbn-editar").value.trim() || null,
    editorial: document.getElementById("editorial-editar").value.trim() || null,
    categoria: document.getElementById("categoria-editar").value.trim() || null,
    carrera: carreraInput === "Seleccionar carrera" ? null : carreraInput,
    ubicacion: document.getElementById("ubicacion-editar").value.trim() || null,
  };

  const botonGuardar = formEditarLibro.querySelector(".btn-guardar");
  botonGuardar.disabled = true;

  try {
    const respuesta = await fetch(`${API_URL}/libros/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(datos),
    });

    const data = await respuesta.json();
    if (!respuesta.ok)
      throw new Error(data.error || "Error al actualizar el libro");

    modalEditarLibro.style.display = "none";
    await cargarCatalogo(paginaActual);
  } catch (error) {
    console.error("❌ Error al actualizar libro:", error);
    alert(error.message);
  } finally {
    botonGuardar.disabled = false;
  }
});

// -----------------------------------------------------
// Enviar cambios: editar LAPTOP (PUT /api/laptops/:id)
// -----------------------------------------------------
formEditarLaptop.addEventListener("submit", async (event) => {
  event.preventDefault();

  const id = formEditarLaptop.dataset.idLaptop;

  const datos = {
    marca: document.getElementById("marca-editar").value.trim(),
    modelo: document.getElementById("modelo-editar").value.trim(),
    numero_serie: document.getElementById("numero-serie-editar").value.trim(),
    procesador:
      document.getElementById("procesador-editar").value.trim() || null,
    almacenamiento:
      document.getElementById("almacenamiento-editar").value.trim() || null,
    estado_bateria:
      document.getElementById("estado-bateria-editar").value.trim() || null,
    observaciones:
      document.getElementById("observaciones-editar").value.trim() || null,
  };

  const botonGuardar = formEditarLaptop.querySelector(".btn-guardar");
  botonGuardar.disabled = true;

  try {
    const respuesta = await fetch(`${API_URL}/laptops/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(datos),
    });

    const data = await respuesta.json();
    if (!respuesta.ok)
      throw new Error(data.error || "Error al actualizar la laptop");

    modalEditarLaptop.style.display = "none";
    await cargarCatalogo(paginaActual);
  } catch (error) {
    console.error("❌ Error al actualizar laptop:", error);
    alert(error.message);
  } finally {
    botonGuardar.disabled = false;
  }
});

// =====================================================
// Cargar todo el catálogo al iniciar la página
// =====================================================
document.addEventListener("DOMContentLoaded", () => {
  aplicarPermisosCatalogo();
  cargarCarrerasCatalogo();
  cargarCatalogo();
});
