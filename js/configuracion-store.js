(function (root, factory) {
  const api = factory();

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }

  root.ConfiguracionStore = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const STORAGE_KEY = "biblioteca-configuracion";

  function getDefaultConfig() {
    return {
      institucion: {
        nombreEscuela: "Tecnológico Superior de Jalisco",
        campus: "Campus Arandas",
        logo: null,
      },
      respaldo: {
        frecuencia: "Diaria",
        hora: "03:00",
        ultimoRespaldo: null,
        historial: [
          { fecha: "Hoy, 03:00 a.m.", peso: "48.2 MB" },
          { fecha: "Ayer, 03:00 a.m.", peso: "47.9 MB" },
          { fecha: "07/07/2026, 03:00 a.m.", peso: "47.5 MB" },
        ],
      },
      politicas: {
        alumno: { libros: 7, laptops: 2 },
        docente: { libros: 15, laptops: 5 },
        bibliotecario: { libros: 30, laptops: 10 },
      },
      costos: {
        hojaBn: 0.5,
        hojaColor: 2,
        multaDiaria: 5,
        fondoInicial: 500,
        stockCritico: 10,
      },
      ultimaActualizacion: null,
    };
  }

  function deepMerge(target, source) {
    const output = { ...target };

    Object.keys(source || {}).forEach((key) => {
      const value = source[key];
      if (value && typeof value === "object" && !Array.isArray(value)) {
        output[key] = deepMerge(output[key] || {}, value);
      } else {
        output[key] = value;
      }
    });

    return output;
  }

  function getStorage(storage) {
    if (storage) {
      return storage;
    }

    if (typeof window !== "undefined" && window.localStorage) {
      return window.localStorage;
    }

    return null;
  }

  function loadConfig(storage) {
    const store = getStorage(storage);

    if (!store) {
      return getDefaultConfig();
    }

    try {
      const raw = store.getItem(STORAGE_KEY);
      if (!raw) {
        return getDefaultConfig();
      }

      const parsed = JSON.parse(raw);
      return deepMerge(getDefaultConfig(), parsed);
    } catch (error) {
      return getDefaultConfig();
    }
  }

  function saveConfig(config, storage) {
    const store = getStorage(storage);

    if (!store) {
      return false;
    }

    try {
      store.setItem(STORAGE_KEY, JSON.stringify(config));
      return true;
    } catch (error) {
      return false;
    }
  }

  function addBackupHistory(config, backup) {
    const historial = [
      {
        fecha: backup.fecha,
        peso: backup.peso,
      },
      ...(config.respaldo?.historial || []),
    ].slice(0, 5);

    return {
      ...config,
      respaldo: {
        ...config.respaldo,
        ultimoRespaldo: backup,
        historial,
      },
    };
  }

  return {
    STORAGE_KEY,
    getDefaultConfig,
    loadConfig,
    saveConfig,
    addBackupHistory,
    deepMerge,
  };
});
