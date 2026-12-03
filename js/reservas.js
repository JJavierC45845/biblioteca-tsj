const API_URL = `${window.location.origin}/api`;

const LIMITE_RESERVAS = 5;
let paginaActualReservas = 1;
let filtroActual = "todas";
let debounceBusquedaReservas = null;
let debounceUsuario = null;
let debounceRecurso = null;

// =====================================================
// Referencias del DOM
// =====================================================
const tablaReservas = document.getElementById("tabla-reservas");
const buscarReservaInput = document.getElementById("buscar-reserva-input");

const modalReservaEl = document.getElementById("modal-reserva");
const modalReserva = new bootstrap.Modal(modalReservaEl);
const formReserva = document.getElementById("form-reserva");
const btnGuardarReserva = document.getElementById("btn-guardar-reserva");

// =====================================================
// Utilidades
// =====================================================
function formatoFecha(fechaIso) {
  if (!fechaIso) return "—";
  return new Date(fechaIso).toLocaleDateString("es-MX");
}

function claseBadgeEstado(estadoVisual) {
  return (
    {
      "En espera": "espera",
      "Pendiente de recoger": "lista",
      Completada: "recogida",
      Cancelada: "cancelada",
      Vencida: "vencida",
    }[estadoVisual] || "espera"
  );
}

function etiquetaEstado(estadoVisual) {
  return (
    {
      "En espera": "En espera",
      "Pendiente de recoger": "Lista para recoger",
      Completada: "Recogida",
      Cancelada: "Cancelada",
      Vencida: "Vencida sin recoger",
    }[estadoVisual] || estadoVisual
  );
}

// =====================================================
// RESUMEN (tarjetas clicables)
// =====================================================
async function cargarResumen() {
  try {
    const respuesta = await fetch(`${API_URL}/reservas/resumen`);
    if (!respuesta.ok) throw new Error("No se pudo cargar el resumen.");
    const data = await respuesta.json();

    document.getElementById("resumen-activas").textContent = data.activas;
    document.getElementById("resumen-listas").textContent = data.listas;
    document.getElementById("resumen-espera").textContent = data.enEspera;
    document.getElementById("resumen-vencidas").textContent = data.vencidas;
  } catch (error) {
    console.error("❌ Error al cargar el resumen de reservas:", error);
  }
}

// Las tarjetas también funcionan como atajos de filtro
document.querySelectorAll(".resumen-card.clicable").forEach((card) => {
  card.addEventListener("click", () => {
    const filtroCard = card.dataset.filtro;
    // "activas" no tiene botón equivalente en la toolbar, así que se
    // marca visualmente la tarjeta en vez de un botón de filtro.
    document
      .querySelectorAll(".resumen-card")
      .forEach((c) => c.classList.remove("seleccionada"));
    card.classList.add("seleccionada");

    document
      .querySelectorAll(".btn-filtro")
      .forEach((b) => b.classList.remove("activo"));
    const botonEquivalente = document.querySelector(
      `.btn-filtro[data-filtro="${filtroCard}"]`,
    );
    if (botonEquivalente) botonEquivalente.classList.add("activo");

    filtroActual = filtroCard;
    cargarReservas(1);
  });
});

// =====================================================
// TABLA PAGINADA (5 por página)
// =====================================================
async function cargarReservas(pagina = 1) {
  const params = new URLSearchParams({
    pagina,
    limite: LIMITE_RESERVAS,
    filtro: filtroActual,
  });

  if (buscarReservaInput.value.trim()) {
    params.set("busqueda", buscarReservaInput.value.trim());
  }

  try {
    const respuesta = await fetch(`${API_URL}/reservas?${params.toString()}`);
    if (!respuesta.ok) throw new Error("No se pudieron cargar las reservas.");
    const data = await respuesta.json();

    paginaActualReservas = data.pagina;
    document.getElementById("total-registros").textContent = data.total;

    renderizarReservas(data.items);
    actualizarPaginadorReservas(data.pagina, data.totalPaginas);
  } catch (error) {
    console.error("❌ Error al cargar reservas:", error);
  }
}

function renderizarReservas(items) {
  if (items.length === 0) {
    tablaReservas.innerHTML =
      '<tr><td colspan="6" class="text-center text-muted py-4">No se encontraron reservas.</td></tr>';
    return;
  }

  tablaReservas.innerHTML = items
    .map((r) => {
      const esLibro = r.tipo_recurso === "Libro";
      const icono = esLibro ? "bi-book" : "bi-laptop";
      const claseIcono = esLibro ? "libro" : "laptop";
      const estadoVisual = r.estado_visual;

      let acciones =
        '<span class="text-muted" style="font-size: 0.8rem;">Sin acciones</span>';
      if (estadoVisual === "Pendiente de recoger") {
        acciones = `
          <button class="btn-accion btn-recoger" title="Confirmar recogida" aria-label="Confirmar recogida" data-id="${r.id_reserva}">
            <i class="bi bi-check2-circle"></i>
          </button>
          <button class="btn-accion btn-notificar" title="Notificar de nuevo" data-id="${r.id_reserva}">
            <i class="bi bi-bell"></i>
          </button>
          <button class="btn-accion btn-cancelar" title="Cancelar reserva" data-id="${r.id_reserva}">
            <i class="bi bi-x-lg"></i>
          </button>
        `;
      } else if (estadoVisual === "En espera") {
        acciones = `
          <button class="btn-accion btn-cancelar" title="Cancelar reserva" data-id="${r.id_reserva}">
            <i class="bi bi-x-lg"></i>
          </button>
        `;
      }

      return `
        <tr>
          <td>
            <div class="usuario-cell">
              <span class="usuario-avatar">${(r.usuario_nombre || "").slice(0, 2).toUpperCase()}</span>
              ${r.usuario_nombre}
            </div>
          </td>
          <td>
            <div class="recurso-cell">
              <span class="recurso-icon ${claseIcono}"><i class="bi ${icono}"></i></span>
              ${r.recurso_titulo}
            </div>
          </td>
          <td>${formatoFecha(r.fecha_hora_solicitud)}</td>
          <td>${estadoVisual === "En espera" ? "—" : formatoFecha(r.fecha_hora_expiracion_reserva)}</td>
          <td><span class="badge-estado ${claseBadgeEstado(estadoVisual)}">${etiquetaEstado(estadoVisual)}</span></td>
          <td class="text-center">${acciones}</td>
        </tr>
      `;
    })
    .join("");
}

function actualizarPaginadorReservas(pagina, totalPaginas) {
  document.getElementById("pagina-info-reservas").textContent =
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
    if (paginaActualReservas > 1) cargarReservas(paginaActualReservas - 1);
  });

document
  .querySelector(".panel-botones-paginador .siguiente")
  .addEventListener("click", () => {
    cargarReservas(paginaActualReservas + 1);
  });

// Buscador (con debounce)
buscarReservaInput.addEventListener("input", () => {
  clearTimeout(debounceBusquedaReservas);
  debounceBusquedaReservas = setTimeout(() => cargarReservas(1), 350);
});

// Filtros de estado
document.querySelectorAll(".btn-filtro").forEach((btn) => {
  btn.addEventListener("click", () => {
    document
      .querySelectorAll(".btn-filtro")
      .forEach((b) => b.classList.remove("activo"));
    btn.classList.add("activo");
    document
      .querySelectorAll(".resumen-card")
      .forEach((c) => c.classList.remove("seleccionada"));

    filtroActual = btn.dataset.filtro;
    cargarReservas(1);
  });
});

// =====================================================
// Acciones de la tabla: cancelar / notificar (delegación de eventos)
// =====================================================
tablaReservas.addEventListener("click", async (event) => {
  const botonRecoger = event.target.closest(".btn-recoger");
  if (botonRecoger && !botonRecoger.disabled) await recogerReserva(botonRecoger);
  const botonCancelar = event.target.closest(".btn-cancelar");
  const botonNotificar = event.target.closest(".btn-notificar");

  if (botonCancelar) await cancelarReserva(botonCancelar.dataset.id);
  if (botonNotificar) await notificarReserva(botonNotificar.dataset.id);
});

async function recogerReserva(boton) {
  boton.disabled = true;
  try {
    const confirmado = await window.BibliotecaUI.confirmar(
      "¿Confirmas que el usuario recibió el recurso? Se registrará el préstamo a su nombre y comenzará su plazo de devolución.",
      { titulo: "Confirmar recogida", textoAceptar: "Confirmar recogida" },
    );
    if (!confirmado) return;
    const respuesta = await fetch(`${API_URL}/reservas/${boton.dataset.id}/recoger`, { method: "PATCH" });
    const data = await respuesta.json();
    if (!respuesta.ok) throw new Error(data.error || "No se pudo confirmar la recogida.");
    await Promise.all([
      cargarReservas(paginaActualReservas), cargarResumen(), cargarListaEspera(),
    ]);
    alert("Recogida confirmada. El préstamo ya aparece en el apartado de Préstamos.");
  } catch (error) {
    alert(error.message);
  } finally {
    boton.disabled = false;
  }
}

async function cancelarReserva(id) {
  const confirmado = await window.BibliotecaUI.confirmar(
    "¿Seguro que quieres cancelar esta reserva?",
    {
      titulo: "Cancelar reserva",
      textoAceptar: "Cancelar reserva",
    },
  );
  if (!confirmado) return;

  try {
    const respuesta = await fetch(`${API_URL}/reservas/${id}/cancelar`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
    });

    const data = await respuesta.json();
    if (!respuesta.ok)
      throw new Error(data.error || "No se pudo cancelar la reserva.");

    if (data.promovido) {
      alert(
        `Reserva cancelada. Se notificó automáticamente a ${data.promovido.usuario_nombre} sobre "${data.promovido.titulo}".`,
      );
    }

    await Promise.all([
      cargarReservas(paginaActualReservas),
      cargarResumen(),
      cargarListaEspera(),
    ]);
  } catch (error) {
    console.error("❌ Error al cancelar reserva:", error);
    alert(error.message);
  }
}

async function notificarReserva(id) {
  try {
    const respuesta = await fetch(`${API_URL}/reservas/${id}/notificar`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
    });

    const data = await respuesta.json();
    if (!respuesta.ok)
      throw new Error(data.error || "No se pudo notificar al usuario.");

    alert("Se extendió el plazo y se notificó de nuevo al usuario.");
    await cargarReservas(paginaActualReservas);
  } catch (error) {
    console.error("❌ Error al notificar:", error);
    alert(error.message);
  }
}

// =====================================================
// LISTA DE ESPERA POR RECURSO (panel lateral)
// =====================================================
async function cargarListaEspera() {
  const contenedor = document.getElementById("lista-espera-contenedor");

  try {
    const respuesta = await fetch(`${API_URL}/reservas/lista-espera?limite=5`);
    if (!respuesta.ok) throw new Error("No se pudo cargar la lista de espera.");
    const data = await respuesta.json();

    if (data.length === 0) {
      contenedor.innerHTML =
        '<p class="text-muted mb-0">No hay recursos con lista de espera.</p>';
      return;
    }

    contenedor.innerHTML = data
      .map((recurso) => {
        const cola = recurso.cola
          .map((persona, index) => {
            if (
              index === 0 &&
              persona.estado_reserva === "Pendiente de recoger"
            ) {
              return `<span class="turno-1"><i class="bi bi-check-circle-fill"></i> ${persona.usuario_nombre}</span>`;
            }
            return `<span>${persona.usuario_nombre}</span>`;
          })
          .join("");

        return `
          <div class="espera-item">
            <div class="espera-item-top">
              <span class="nombre">${recurso.titulo}</span>
              <span class="contador">${recurso.cola.length} en cola</span>
            </div>
            <div class="espera-cola">${cola}</div>
          </div>
        `;
      })
      .join("");
  } catch (error) {
    console.error("❌ Error al cargar la lista de espera:", error);
  }
}

// =====================================================
// BUSCADOR INTELIGENTE: USUARIO (modal)
// =====================================================
const buscarUsuarioInput = document.getElementById("reserva-buscar-usuario");
const usuarioResultados = document.getElementById("reserva-usuario-resultados");
const usuarioChip = document.getElementById("reserva-usuario-chip");
const idUsuarioInput = document.getElementById("reserva-id-usuario");

buscarUsuarioInput.addEventListener("input", () => {
  clearTimeout(debounceUsuario);
  const texto = buscarUsuarioInput.value.trim();

  if (texto.length < 2) {
    usuarioResultados.classList.remove("activo");
    return;
  }

  debounceUsuario = setTimeout(async () => {
    try {
      const respuesta = await fetch(
        `${API_URL}/usuarios?busqueda=${encodeURIComponent(texto)}&limite=6&pagina=1`,
      );
      const data = await respuesta.json();
      renderizarResultadosUsuario(data.items || []);
    } catch (error) {
      console.error("❌ Error al buscar usuarios:", error);
    }
  }, 300);
});

function renderizarResultadosUsuario(items) {
  if (items.length === 0) {
    usuarioResultados.innerHTML =
      '<div class="autocomplete-item sin-resultados">Sin resultados</div>';
    usuarioResultados.classList.add("activo");
    return;
  }

  usuarioResultados.innerHTML = items
    .map((u) => {
      const nombre = [u.nombre, u.apellido_paterno, u.apellido_materno]
        .filter(Boolean)
        .join(" ");
      return `
        <div class="autocomplete-item" data-id="${u.id_usuario}" data-nombre="${nombre}" data-detalle="${u.numero_control} · ${u.rol}${u.tiene_multas_vigentes ? " · Bloqueado" : ""}">
          <span class="icono usuario"><i class="bi bi-person"></i></span>
          <div class="texto">
            <div class="principal">${nombre}</div>
            <div class="secundario">${u.numero_control} · ${u.rol}${u.tiene_multas_vigentes ? " · ⚠️ Bloqueado" : ""}</div>
          </div>
        </div>
      `;
    })
    .join("");

  usuarioResultados.classList.add("activo");

  usuarioResultados
    .querySelectorAll(".autocomplete-item[data-id]")
    .forEach((item) => {
      item.addEventListener("click", () => {
        idUsuarioInput.value = item.dataset.id;
        document.getElementById("reserva-usuario-chip-nombre").textContent =
          item.dataset.nombre;
        document.getElementById("reserva-usuario-chip-detalle").textContent =
          item.dataset.detalle;
        usuarioChip.classList.add("activo");
        buscarUsuarioInput.value = "";
        buscarUsuarioInput.style.display = "none";
        usuarioResultados.classList.remove("activo");
      });
    });
}

document
  .getElementById("reserva-usuario-quitar")
  .addEventListener("click", () => {
    idUsuarioInput.value = "";
    usuarioChip.classList.remove("activo");
    buscarUsuarioInput.style.display = "block";
    buscarUsuarioInput.value = "";
    buscarUsuarioInput.focus();
  });

// =====================================================
// BUSCADOR INTELIGENTE: RECURSO (modal)
// =====================================================
const buscarRecursoInput = document.getElementById("reserva-buscar-recurso");
const recursoResultados = document.getElementById("reserva-recurso-resultados");
const recursoChip = document.getElementById("reserva-recurso-chip");
const idRecursoInput = document.getElementById("reserva-id-recurso");

buscarRecursoInput.addEventListener("input", () => {
  clearTimeout(debounceRecurso);
  const texto = buscarRecursoInput.value.trim();

  if (texto.length < 2) {
    recursoResultados.classList.remove("activo");
    return;
  }

  debounceRecurso = setTimeout(async () => {
    try {
      const respuesta = await fetch(
        `${API_URL}/catalogo?busqueda=${encodeURIComponent(texto)}&limite=6&pagina=1`,
      );
      const data = await respuesta.json();
      renderizarResultadosRecurso(data.items || []);
    } catch (error) {
      console.error("❌ Error al buscar recursos:", error);
    }
  }, 300);
});

function renderizarResultadosRecurso(items) {
  if (items.length === 0) {
    recursoResultados.innerHTML =
      '<div class="autocomplete-item sin-resultados">Sin resultados</div>';
    recursoResultados.classList.add("activo");
    return;
  }

  recursoResultados.innerHTML = items
    .map((item) => {
      const esLibro = item.tipo_recurso === "Libro";
      const icono = esLibro ? "bi-book" : "bi-laptop";
      const claseIcono = esLibro ? "libro" : "laptop";
      const disponible = item.estado_disponibilidad === "Disponible";

      return `
        <div class="autocomplete-item" data-id="${item.id_recurso}" data-tipo="${item.tipo_recurso}" data-nombre="${item.titulo}" data-detalle="${item.subtitulo ?? ""}" data-disponible="${disponible}">
          <span class="icono ${claseIcono}"><i class="bi ${icono}"></i></span>
          <div class="texto">
            <div class="principal">${item.titulo}</div>
            <div class="secundario">${item.subtitulo ?? ""}</div>
          </div>
          <span class="disponibilidad ${disponible ? "si" : "no"}">${disponible ? "Disponible" : "Prestado"}</span>
        </div>
      `;
    })
    .join("");

  recursoResultados.classList.add("activo");

  recursoResultados
    .querySelectorAll(".autocomplete-item[data-id]")
    .forEach((item) => {
      item.addEventListener("click", () => {
        idRecursoInput.value = item.dataset.id;

        const esLibro = item.dataset.tipo === "Libro";
        document.getElementById("reserva-recurso-chip-icono").innerHTML =
          `<i class="bi ${esLibro ? "bi-book" : "bi-laptop"}"></i>`;
        document.getElementById("reserva-recurso-chip-nombre").textContent =
          item.dataset.nombre;

        const disponibleTexto =
          item.dataset.disponible === "true"
            ? "Disponible ahora"
            : "Actualmente prestado (entrará a lista de espera)";
        document.getElementById("reserva-recurso-chip-detalle").textContent =
          `${item.dataset.detalle} · ${disponibleTexto}`;

        recursoChip.classList.add("activo");
        buscarRecursoInput.value = "";
        buscarRecursoInput.style.display = "none";
        recursoResultados.classList.remove("activo");
      });
    });
}

document
  .getElementById("reserva-recurso-quitar")
  .addEventListener("click", () => {
    idRecursoInput.value = "";
    recursoChip.classList.remove("activo");
    buscarRecursoInput.style.display = "block";
    buscarRecursoInput.value = "";
    buscarRecursoInput.focus();
  });

// Cerrar los dropdowns si se hace clic fuera
document.addEventListener("click", (event) => {
  if (
    !event.target.closest("#reserva-buscar-usuario") &&
    !event.target.closest("#reserva-usuario-resultados")
  ) {
    usuarioResultados.classList.remove("activo");
  }
  if (
    !event.target.closest("#reserva-buscar-recurso") &&
    !event.target.closest("#reserva-recurso-resultados")
  ) {
    recursoResultados.classList.remove("activo");
  }
});

// =====================================================
// Reiniciar el modal cada vez que se abre
// =====================================================
modalReservaEl.addEventListener("show.bs.modal", () => {
  formReserva.reset();
  idUsuarioInput.value = "";
  idRecursoInput.value = "";
  usuarioChip.classList.remove("activo");
  recursoChip.classList.remove("activo");
  buscarUsuarioInput.style.display = "block";
  buscarRecursoInput.style.display = "block";
  usuarioResultados.classList.remove("activo");
  recursoResultados.classList.remove("activo");
});

// =====================================================
// Guardar nueva reserva
// =====================================================
btnGuardarReserva.addEventListener("click", async () => {
  const id_usuario = idUsuarioInput.value;
  const id_recurso = idRecursoInput.value;

  if (!id_usuario || !id_recurso) {
    alert("Selecciona un usuario y un recurso de los resultados de búsqueda.");
    return;
  }

  btnGuardarReserva.disabled = true;

  try {
    const respuesta = await fetch(`${API_URL}/reservas`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id_usuario,
        id_recurso,
      }),
    });

    const data = await respuesta.json();
    if (!respuesta.ok)
      throw new Error(data.error || "No se pudo crear la reserva.");

    modalReserva.hide();
    alert(data.mensaje);

    await Promise.all([
      cargarReservas(1),
      cargarResumen(),
      cargarListaEspera(),
    ]);
  } catch (error) {
    console.error("❌ Error al crear reserva:", error);
    alert(error.message);
  } finally {
    btnGuardarReserva.disabled = false;
  }
});

// =====================================================
// Inicio
// =====================================================
document.addEventListener("DOMContentLoaded", () => {
  cargarResumen();
  cargarReservas(1);
  cargarListaEspera();
});
