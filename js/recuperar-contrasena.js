const formRecuperar = document.getElementById("form-recuperar");
const alertaError = document.getElementById("recuperar-error");
const alertaExito = document.getElementById("recuperar-exito");
const btnRecuperar = document.getElementById("btn-recuperar");

function mostrarAlerta(elemento, mensaje) {
  if (!elemento) return;
  elemento.textContent = mensaje;
  elemento.classList.remove("d-none");
}

function limpiarAlertas() {
  alertaError?.classList.add("d-none");
  alertaExito?.classList.add("d-none");
}

formRecuperar?.addEventListener("submit", async (event) => {
  event.preventDefault();
  limpiarAlertas();

  const correo = document.getElementById("correo")?.value.trim() || "";
  const numeroControl =
    document.getElementById("numero-control")?.value.trim() || "";

  if (!correo || !numeroControl) {
    mostrarAlerta(alertaError, "Ingresa correo y número de control.");
    return;
  }

  btnRecuperar.disabled = true;
  btnRecuperar.innerHTML =
    '<span class="spinner-border spinner-border-sm me-2"></span>Enviando...';

  try {
    const respuesta = await fetch("/api/auth/solicitar-recuperacion", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        correo,
        numero_control: numeroControl,
      }),
    });
    const data = await respuesta.json().catch(() => ({}));

    if (!respuesta.ok) {
      throw new Error(data.error || "No fue posible enviar la solicitud.");
    }

    formRecuperar.reset();
    mostrarAlerta(
      alertaExito,
      data.mensaje ||
        "Solicitud registrada. Un administrador deberá validar el cambio.",
    );
  } catch (error) {
    mostrarAlerta(alertaError, error.message);
  } finally {
    btnRecuperar.disabled = false;
    btnRecuperar.textContent = "Solicitar recuperación";
  }
});
