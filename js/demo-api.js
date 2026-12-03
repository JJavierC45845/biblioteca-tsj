/* =========================================================================
   DEMO API · Biblioteca TSJ
   Simula el backend Express con datos locales (localStorage).
   Intercepta window.fetch para las rutas /api/* y responde en memoria.
   ========================================================================= */
(function () {
  "use strict";

  const DEMO_KEY = "demo-biblioteca-v1";
  const SEED_VERSION = 1;
  const CONFIG_KEY = "biblioteca-configuracion";

  const ahora = new Date();
  const iso = (fecha) => fecha.toISOString();

  function fechaRelativa(dias, hora = 9, minuto = 0) {
    const fecha = new Date(ahora);
    fecha.setDate(fecha.getDate() + dias);
    fecha.setHours(hora, minuto, 0, 0);
    return fecha.toISOString();
  }

  function soloFecha(fecha) {
    if (!fecha) return null;
    const valor = new Date(fecha);
    if (Number.isNaN(valor.getTime())) return null;
    return valor.toISOString().slice(0, 10);
  }

  function diasEntre(desde, hasta) {
    const inicio = new Date(desde);
    const fin = new Date(hasta);
    if (Number.isNaN(inicio.getTime()) || Number.isNaN(fin.getTime())) return 0;
    return Math.floor((fin - inicio) / 86400000);
  }

  function normalizar(texto = "") {
    return String(texto)
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  function escaparRegex(texto = "") {
    return String(texto).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function nombreCompleto(usuario) {
    return [usuario?.nombre, usuario?.apellido_paterno, usuario?.apellido_materno]
      .filter(Boolean)
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function paginar(items, pagina, limite) {
    const paginaActual = Math.max(parseInt(pagina, 10) || 1, 1);
    const porPagina = Math.min(Math.max(parseInt(limite, 10) || 10, 1), 50);
    const inicio = (paginaActual - 1) * porPagina;
    return {
      items: items.slice(inicio, inicio + porPagina),
      total: items.length,
      pagina: paginaActual,
      limite: porPagina,
      totalPaginas: Math.max(Math.ceil(items.length / porPagina), 1),
    };
  }

  function crearSeed() {
    const carrerasBase = [
      "Ingeniería en Sistemas Computacionales",
      "Ingeniería Industrial",
      "Ingeniería Electromecánica",
      "Ingeniería Electrónica",
      "Ingeniería en Gestión Empresarial",
      "Ingeniería en Industrias Alimentarias",
      "Ingeniería Ambiental",
      "Ingeniería en Innovación Agrícola Sustentable",
      "Licenciatura en Administración",
      "Arquitectura",
    ];

    const carreras = carrerasBase.map((nombre, indice) => ({
      id_carrera: indice + 1,
      nombre,
      creado_en: fechaRelativa(-420, 8),
    }));

    const config = {
      id: 1,
      nombre_institucion: "Tecnológico Superior de Jalisco",
      campus: "Campus Arandas",
      logo_institucional: "img/sidebar-icon-128.png",
      costo_hoja_bn: 0.5,
      costo_hoja_color: 2,
      multa_diaria: 5,
      fondo_inicial_caja: 500,
      umbral_stock_critico: 25,
      frecuencia_respaldo: "Diaria",
      hora_respaldo: "03:00:00",
      actualizado_en: fechaRelativa(-2, 18),
      diasPrestamo: {
        Alumno: { Libro: 7, Laptop: 2 },
        Docente: { Libro: 15, Laptop: 5 },
        Bibliotecario: { Libro: 30, Laptop: 10 },
      },
    };

    const consumibles = [
      { id_consumible: 1, nombre: "Tóner negro", tipo: "Toner", unidad: "pieza", stock_actual: 0, stock_minimo: 1, actualizado_en: fechaRelativa(-1, 9) },
      { id_consumible: 2, nombre: "Tóner color", tipo: "Toner", unidad: "pieza", stock_actual: 1, stock_minimo: 1, actualizado_en: fechaRelativa(-3, 9) },
      { id_consumible: 3, nombre: "Hojas tamaño carta", tipo: "Papel", unidad: "hoja", stock_actual: 480, stock_minimo: 100, actualizado_en: fechaRelativa(-1, 10) },
      { id_consumible: 4, nombre: "Hojas tamaño oficio", tipo: "Papel", unidad: "hoja", stock_actual: 120, stock_minimo: 50, actualizado_en: fechaRelativa(-4, 10) },
      { id_consumible: 5, nombre: "Grapas", tipo: "Otro", unidad: "caja", stock_actual: 2, stock_minimo: 5, actualizado_en: fechaRelativa(-6, 10) },
      { id_consumible: 6, nombre: "Clips", tipo: "Otro", unidad: "caja", stock_actual: 8, stock_minimo: 3, actualizado_en: fechaRelativa(-8, 10) },
    ];

    const usuarios = [
      { id_usuario: 1, nombre: "Ana Sofía", apellido_paterno: "Ramírez", apellido_materno: "Cortés", numero_control: "ADM-001", correo_institucional: "admin@tsj.edu.mx", rol: "Administrador", carrera_o_departamento: "Dirección Académica", contrasena: "demo1234" },
      { id_usuario: 2, nombre: "Luis Fernando", apellido_paterno: "Gómez", apellido_materno: "Hernández", numero_control: "BIB-001", correo_institucional: "biblioteca@tsj.edu.mx", rol: "Bibliotecario", carrera_o_departamento: "Biblioteca", contrasena: "demo1234" },
      { id_usuario: 3, nombre: "María Fernanda", apellido_paterno: "López", apellido_materno: "García", numero_control: "21030101", correo_institucional: "maria.lopez@tsj.edu.mx", rol: "Alumno", carrera_o_departamento: "Ingeniería en Sistemas Computacionales", contrasena: "21030101" },
      { id_usuario: 4, nombre: "Carlos Alberto", apellido_paterno: "Méndez", apellido_materno: "Ruiz", numero_control: "21030102", correo_institucional: "carlos.mendez@tsj.edu.mx", rol: "Alumno", carrera_o_departamento: "Ingeniería Industrial", contrasena: "21030102" },
      { id_usuario: 5, nombre: "Daniela", apellido_paterno: "Torres", apellido_materno: "Vega", numero_control: "21030103", correo_institucional: "daniela.torres@tsj.edu.mx", rol: "Alumno", carrera_o_departamento: "Ingeniería en Sistemas Computacionales", contrasena: "21030103" },
      { id_usuario: 6, nombre: "José Manuel", apellido_paterno: "Ramírez", apellido_materno: "Salas", numero_control: "DOC-010", correo_institucional: "jose.ramirez@tsj.edu.mx", rol: "Docente", carrera_o_departamento: "Docente", contrasena: "DOC-010" },
      { id_usuario: 7, nombre: "Andrea Guadalupe", apellido_paterno: "Flores", apellido_materno: "Niño", numero_control: "21030104", correo_institucional: "andrea.flores@tsj.edu.mx", rol: "Alumno", carrera_o_departamento: "Ingeniería en Gestión Empresarial", contrasena: "21030104" },
      { id_usuario: 8, nombre: "Roberto Carlos", apellido_paterno: "Sánchez", apellido_materno: "Luna", numero_control: "21030105", correo_institucional: "roberto.sanchez@tsj.edu.mx", rol: "Alumno", carrera_o_departamento: "Ingeniería Electromecánica", contrasena: "21030105" },
      { id_usuario: 9, nombre: "Valeria", apellido_paterno: "Jiménez", apellido_materno: "Ortiz", numero_control: "21030106", correo_institucional: "valeria.jimenez@tsj.edu.mx", rol: "Alumno", carrera_o_departamento: "Arquitectura", contrasena: "21030106" },
      { id_usuario: 10, nombre: "Miguel Ángel", apellido_paterno: "Hernández", apellido_materno: "Cruz", numero_control: "DOC-011", correo_institucional: "miguel.hernandez@tsj.edu.mx", rol: "Docente", carrera_o_departamento: "Docente", contrasena: "DOC-011" },
      { id_usuario: 11, nombre: "Paola Estefanía", apellido_paterno: "Morales", apellido_materno: "Ríos", numero_control: "21030107", correo_institucional: "paola.morales@tsj.edu.mx", rol: "Alumno", carrera_o_departamento: "Licenciatura en Administración", contrasena: "21030107" },
      { id_usuario: 12, nombre: "Juan Pablo", apellido_paterno: "Castillo", apellido_materno: "Moreno", numero_control: "21030108", correo_institucional: "juan.castillo@tsj.edu.mx", rol: "Alumno", carrera_o_departamento: "Ingeniería en Sistemas Computacionales", contrasena: "21030108" },
      { id_usuario: 13, nombre: "Sandra Patricia", apellido_paterno: "Núñez", apellido_materno: "Ibarra", numero_control: "BIB-002", correo_institucional: "sandra.nunez@tsj.edu.mx", rol: "Bibliotecario", carrera_o_departamento: "Biblioteca", contrasena: "demo1234" },
      { id_usuario: 14, nombre: "Ricardo Adrián", apellido_paterno: "Peña", apellido_materno: "Solís", numero_control: "21030109", correo_institucional: "ricardo.pena@tsj.edu.mx", rol: "Alumno", carrera_o_departamento: "Ingeniería Industrial", contrasena: "21030109" },
      { id_usuario: 15, nombre: "Estefanía", apellido_paterno: "Vargas", apellido_materno: "Campos", numero_control: "21030110", correo_institucional: "estefania.vargas@tsj.edu.mx", rol: "Alumno", carrera_o_departamento: "Ingeniería Ambiental", contrasena: "21030110" },
      { id_usuario: 16, nombre: "Óscar Iván", apellido_paterno: "Delgado", apellido_materno: "Ramos", numero_control: "DOC-012", correo_institucional: "oscar.delgado@tsj.edu.mx", rol: "Docente", carrera_o_departamento: "Docente", contrasena: "DOC-012" },
      { id_usuario: 17, nombre: "Natalia Sofía", apellido_paterno: "Reyes", apellido_materno: "Aguilar", numero_control: "21030111", correo_institucional: "natalia.reyes@tsj.edu.mx", rol: "Alumno", carrera_o_departamento: "Ingeniería en Innovación Agrícola Sustentable", contrasena: "21030111" },
      { id_usuario: 18, nombre: "Fernando Josué", apellido_paterno: "Lara", apellido_materno: "Medina", numero_control: "21030112", correo_institucional: "fernando.lara@tsj.edu.mx", rol: "Alumno", carrera_o_departamento: "Ingeniería Electrónica", contrasena: "21030112" },
      { id_usuario: 19, nombre: "Claudia Ivonne", apellido_paterno: "Serrano", apellido_materno: "Paz", numero_control: "21030113", correo_institucional: "claudia.serrano@tsj.edu.mx", rol: "Alumno", carrera_o_departamento: "Ingeniería en Industrias Alimentarias", contrasena: "21030113" },
      { id_usuario: 20, nombre: "Héctor David", apellido_paterno: "Montes", apellido_materno: "Rojas", numero_control: "21030114", correo_institucional: "hector.montes@tsj.edu.mx", rol: "Alumno", carrera_o_departamento: "Ingeniería Industrial", contrasena: "21030114" },
    ].map((usuario) => ({ ...usuario, tiene_multas_vigentes: false }));

    const recursos = [];
    let idRecurso = 0;

    function agregarLibro(datos, copias = 1) {
      for (let copia = 0; copia < copias; copia += 1) {
        idRecurso += 1;
        recursos.push({
          id_recurso: idRecurso,
          tipo_recurso: "Libro",
          titulo: datos.titulo,
          subtitulo: datos.autor,
          id_estado_disponibilidad: 1,
          autor: datos.autor,
          isbn: datos.isbn || null,
          editorial: datos.editorial || null,
          categoria_o_tema: datos.categoria || null,
          carrera_relacionada: datos.carrera || null,
          ubicacion: datos.ubicacion || null,
          marca: null,
          modelo: null,
          numero_serie: null,
          procesador: null,
          almacenamiento: null,
          estado_bateria: null,
          observaciones: null,
        });
      }
    }

    function agregarLaptop(datos) {
      idRecurso += 1;
      recursos.push({
        id_recurso: idRecurso,
        tipo_recurso: "Laptop",
        titulo: `${datos.marca} ${datos.modelo}`,
        subtitulo: datos.numero_serie,
        id_estado_disponibilidad: 1,
        autor: null,
        isbn: null,
        editorial: null,
        categoria_o_tema: null,
        carrera_relacionada: null,
        ubicacion: null,
        marca: datos.marca,
        modelo: datos.modelo,
        numero_serie: datos.numero_serie,
        procesador: datos.procesador || null,
        almacenamiento: datos.almacenamiento || null,
        estado_bateria: datos.estado_bateria || null,
        observaciones: datos.observaciones || null,
      });
    }

    const libros = [
      ["Cien años de soledad", "Gabriel García Márquez", "978-0307474728", "Vintage Español", "Novela", "Licenciatura en Administración", "A-01", 2],
      ["El principito", "Antoine de Saint-Exupéry", "978-0156012195", "Harcourt", "Literatura infantil", "Ingeniería en Gestión Empresarial", "A-02", 2],
      ["Don Quijote de la Mancha", "Miguel de Cervantes", "978-8420412146", "Alfaguara", "Clásicos", "Licenciatura en Administración", "A-03", 1],
      ["Cálculo de una variable", "James Stewart", "978-6075266381", "Cengage", "Matemáticas", "Ingeniería Industrial", "B-01", 2],
      ["Álgebra lineal", "Stanley Grossman", "978-6071513979", "McGraw-Hill", "Matemáticas", "Ingeniería en Sistemas Computacionales", "B-02", 2],
      ["Física universitaria", "Sears Zemansky", "978-6073238704", "Pearson", "Física", "Ingeniería Electromecánica", "B-03", 1],
      ["Química general", "Raymond Chang", "978-6071514236", "McGraw-Hill", "Química", "Ingeniería Ambiental", "B-04", 1],
      ["Fundamentos de programación", "Luis Joyanes Aguilar", "978-6071514051", "McGraw-Hill", "Sistemas", "Ingeniería en Sistemas Computacionales", "C-01", 2],
      ["Estructuras de datos en Java", "Mark Allen Weiss", "978-6073239409", "Pearson", "Sistemas", "Ingeniería en Sistemas Computacionales", "C-02", 1],
      ["Bases de datos", "Abraham Silberschatz", "978-6071513993", "McGraw-Hill", "Sistemas", "Ingeniería en Sistemas Computacionales", "C-03", 2],
      ["Ingeniería de software", "Ian Sommerville", "978-6073237858", "Pearson", "Sistemas", "Ingeniería en Sistemas Computacionales", "C-04", 1],
      ["Administración", "Stephen Robbins", "978-6073238121", "Pearson", "Gestión", "Ingeniería en Gestión Empresarial", "D-01", 2],
      ["Contabilidad financiera", "Gerardo Guajardo Cantú", "978-6071514205", "McGraw-Hill", "Gestión", "Licenciatura en Administración", "D-02", 1],
      ["Marketing", "Philip Kotler", "978-6073238912", "Pearson", "Gestión", "Licenciatura en Administración", "D-03", 1],
      ["Investigación de operaciones", "Hamdy Taha", "978-6073237991", "Pearson", "Industrial", "Ingeniería Industrial", "E-01", 1],
      ["Diseño de elementos de máquinas", "Joseph Shigley", "978-6071514382", "McGraw-Hill", "Mecánica", "Ingeniería Electromecánica", "E-02", 1],
      ["Electrónica de potencia", "Daniel Hart", "978-6071514429", "McGraw-Hill", "Electrónica", "Ingeniería Electrónica", "E-03", 1],
      ["Termodinámica", "Yunus Çengel", "978-6071514456", "McGraw-Hill", "Mecánica", "Ingeniería Electromecánica", "E-04", 1],
      ["Arquitectura: forma, espacio y orden", "Francis D. K. Ching", "978-8425224298", "Gustavo Gili", "Arquitectura", "Arquitectura", "F-01", 1],
      ["Historia de México", "Enrique Florescano", "978-6071630535", "Santillana", "Historia", "Licenciatura en Administración", "F-02", 1],
      ["Ética profesional", "José Luis López", "978-6071500011", "Trillas", "Humanidades", "Ingeniería Industrial", "F-03", 1],
      ["Metodología de la investigación", "Roberto Hernández Sampieri", "978-6071514002", "McGraw-Hill", "Metodología", "Ingeniería en Gestión Empresarial", "G-01", 2],
      ["Estadística aplicada", "Ronald Walpole", "978-6073238442", "Pearson", "Matemáticas", "Ingeniería Industrial", "G-02", 1],
      ["Redes de computadoras", "Andrew Tanenbaum", "978-6073238009", "Pearson", "Sistemas", "Ingeniería en Sistemas Computacionales", "C-05", 1],
      ["Inteligencia artificial: un enfoque moderno", "Stuart Russell", "978-6071514044", "McGraw-Hill", "Sistemas", "Ingeniería en Sistemas Computacionales", "C-06", 1],
      ["Desarrollo sustentable", "María del Carmen Durán", "978-6071500028", "Trillas", "Ambiental", "Ingeniería Ambiental", "H-01", 1],
      ["Operaciones unitarias en ingeniería química", "Warren McCabe", "978-6071514463", "McGraw-Hill", "Alimentarias", "Ingeniería en Industrias Alimentarias", "H-02", 1],
      ["Innovación agrícola sustentable", "OCDE", "978-9264010011", "OECD Publishing", "Agrícola", "Ingeniería en Innovación Agrícola Sustentable", "H-03", 1],
      ["Emprendimiento", "Brian Tracy", "978-6071500035", "Trillas", "Gestión", "Ingeniería en Gestión Empresarial", "D-04", 1],
      ["Comunicación efectiva", "María Pérez", "978-6071500042", "Trillas", "Humanidades", "Licenciatura en Administración", "F-04", 1],
    ].map(([titulo, autor, isbn, editorial, categoria, carrera, ubicacion, copias]) => ({ titulo, autor, isbn, editorial, categoria, carrera, ubicacion, copias }));

    libros.forEach((libro) => {
      agregarLibro(libro, libro.copias);
    });

    [
      { marca: "Lenovo", modelo: "ThinkPad E14", numero_serie: "LNV-E14-001", procesador: "Intel Core i5-1135G7", almacenamiento: "512 GB SSD", estado_bateria: "92%" },
      { marca: "Lenovo", modelo: "ThinkPad E14", numero_serie: "LNV-E14-002", procesador: "Intel Core i5-1135G7", almacenamiento: "512 GB SSD", estado_bateria: "88%" },
      { marca: "HP", modelo: "ProBook 450 G9", numero_serie: "HP-450-001", procesador: "Intel Core i7-1255U", almacenamiento: "1 TB SSD", estado_bateria: "95%" },
      { marca: "HP", modelo: "ProBook 450 G9", numero_serie: "HP-450-002", procesador: "Intel Core i7-1255U", almacenamiento: "1 TB SSD", estado_bateria: "90%" },
      { marca: "Dell", modelo: "Latitude 3420", numero_serie: "DELL-3420-001", procesador: "Intel Core i5-1145G7", almacenamiento: "256 GB SSD", estado_bateria: "84%" },
      { marca: "Apple", modelo: "MacBook Air M1", numero_serie: "APL-MBA-001", procesador: "Apple M1", almacenamiento: "256 GB SSD", estado_bateria: "97%" },
      { marca: "Asus", modelo: "VivoBook 15", numero_serie: "ASUS-VB-001", procesador: "AMD Ryzen 5 5500U", almacenamiento: "512 GB SSD", estado_bateria: "89%" },
      { marca: "Asus", modelo: "VivoBook 15", numero_serie: "ASUS-VB-002", procesador: "AMD Ryzen 5 5500U", almacenamiento: "512 GB SSD", estado_bateria: "86%" },
    ].forEach(agregarLaptop);

    const idRecursoDe = (titulo, copia = 0) => {
      const encontrados = recursos.filter((recurso) => recurso.titulo === titulo);
      return encontrados[copia]?.id_recurso || encontrados[0]?.id_recurso || null;
    };

    const prestamos = [
      { id_prestamo: 1, id_usuario: 5, id_recurso: idRecursoDe("Bases de datos"), fecha_hora_inicio: fechaRelativa(-21, 10), fecha_hora_vencimiento: fechaRelativa(-14, 10), fecha_hora_entrega_real: null, renovaciones_aplicadas: 0, dias_retraso: 0, id_estado_prestamo: 1 },
      { id_prestamo: 2, id_usuario: 7, id_recurso: idRecursoDe("Lenovo ThinkPad E14"), fecha_hora_inicio: fechaRelativa(-9, 11), fecha_hora_vencimiento: fechaRelativa(-7, 11), fecha_hora_entrega_real: null, renovaciones_aplicadas: 0, dias_retraso: 0, id_estado_prestamo: 1 },
      { id_prestamo: 3, id_usuario: 3, id_recurso: idRecursoDe("Cien años de soledad"), fecha_hora_inicio: fechaRelativa(-2, 12), fecha_hora_vencimiento: fechaRelativa(5, 12), fecha_hora_entrega_real: null, renovaciones_aplicadas: 0, dias_retraso: 0, id_estado_prestamo: 1 },
      { id_prestamo: 4, id_usuario: 4, id_recurso: idRecursoDe("Cálculo de una variable"), fecha_hora_inicio: fechaRelativa(-5, 9), fecha_hora_vencimiento: fechaRelativa(2, 9), fecha_hora_entrega_real: null, renovaciones_aplicadas: 0, dias_retraso: 0, id_estado_prestamo: 1 },
      { id_prestamo: 5, id_usuario: 6, id_recurso: idRecursoDe("HP ProBook 450 G9"), fecha_hora_inicio: fechaRelativa(-3, 15), fecha_hora_vencimiento: fechaRelativa(2, 15), fecha_hora_entrega_real: null, renovaciones_aplicadas: 0, dias_retraso: 0, id_estado_prestamo: 1 },
      { id_prestamo: 6, id_usuario: 10, id_recurso: idRecursoDe("Ingeniería de software"), fecha_hora_inicio: fechaRelativa(-10, 10), fecha_hora_vencimiento: fechaRelativa(5, 10), fecha_hora_entrega_real: null, renovaciones_aplicadas: 1, dias_retraso: 0, id_estado_prestamo: 1 },
      { id_prestamo: 7, id_usuario: 8, id_recurso: idRecursoDe("Física universitaria"), fecha_hora_inicio: fechaRelativa(-20, 13), fecha_hora_vencimiento: fechaRelativa(-13, 13), fecha_hora_entrega_real: fechaRelativa(-12, 9), renovaciones_aplicadas: 0, dias_retraso: 1, id_estado_prestamo: 2 },
      { id_prestamo: 8, id_usuario: 11, id_recurso: idRecursoDe("Administración"), fecha_hora_inicio: fechaRelativa(-30, 11), fecha_hora_vencimiento: fechaRelativa(-23, 11), fecha_hora_entrega_real: fechaRelativa(-24, 10), renovaciones_aplicadas: 0, dias_retraso: 2, id_estado_prestamo: 2 },
      { id_prestamo: 9, id_usuario: 12, id_recurso: idRecursoDe("Dell Latitude 3420"), fecha_hora_inicio: fechaRelativa(-1, 16), fecha_hora_vencimiento: fechaRelativa(1, 16), fecha_hora_entrega_real: null, renovaciones_aplicadas: 0, dias_retraso: 0, id_estado_prestamo: 1 },
      { id_prestamo: 10, id_usuario: 14, id_recurso: idRecursoDe("Metodología de la investigación"), fecha_hora_inicio: fechaRelativa(-3, 8), fecha_hora_vencimiento: fechaRelativa(4, 8), fecha_hora_entrega_real: null, renovaciones_aplicadas: 0, dias_retraso: 0, id_estado_prestamo: 1 },
      { id_prestamo: 11, id_usuario: 13, id_recurso: idRecursoDe("El principito", 0), fecha_hora_inicio: fechaRelativa(-1, 9), fecha_hora_vencimiento: fechaRelativa(29, 9), fecha_hora_entrega_real: null, renovaciones_aplicadas: 0, dias_retraso: 0, id_estado_prestamo: 1 },
    ];

    const reservas = [
      { id_reserva: 1, id_usuario: 9, id_recurso: idRecursoDe("Cien años de soledad", 1), fecha_hora_solicitud: fechaRelativa(-1, 10), fecha_hora_expiracion_reserva: fechaRelativa(2, 10), estado_reserva: "Pendiente de recoger" },
      { id_reserva: 2, id_usuario: 11, id_recurso: idRecursoDe("El principito", 0), fecha_hora_solicitud: fechaRelativa(-2, 11), fecha_hora_expiracion_reserva: fechaRelativa(88, 11), estado_reserva: "En espera" },
      { id_reserva: 3, id_usuario: 15, id_recurso: idRecursoDe("Lenovo ThinkPad E14", 1), fecha_hora_solicitud: fechaRelativa(-2, 12), fecha_hora_expiracion_reserva: fechaRelativa(1, 12), estado_reserva: "Pendiente de recoger" },
      { id_reserva: 4, id_usuario: 17, id_recurso: idRecursoDe("Álgebra lineal"), fecha_hora_solicitud: fechaRelativa(-14, 9), fecha_hora_expiracion_reserva: fechaRelativa(-11, 9), estado_reserva: "Completada" },
      { id_reserva: 5, id_usuario: 18, id_recurso: idRecursoDe("Química general"), fecha_hora_solicitud: fechaRelativa(-8, 14), fecha_hora_expiracion_reserva: fechaRelativa(82, 14), estado_reserva: "Cancelada" },
      { id_reserva: 6, id_usuario: 19, id_recurso: idRecursoDe("Marketing"), fecha_hora_solicitud: fechaRelativa(-5, 13), fecha_hora_expiracion_reserva: fechaRelativa(-2, 13), estado_reserva: "Pendiente de recoger" },
      { id_reserva: 7, id_usuario: 20, id_recurso: idRecursoDe("Bases de datos", 0), fecha_hora_solicitud: fechaRelativa(-1, 16), fecha_hora_expiracion_reserva: fechaRelativa(89, 16), estado_reserva: "En espera" },
    ];

    const multas = [
      { id_multa: 1, id_prestamo: 7, id_usuario: 8, dias_retraso: 1, monto: 5, estado: "Pagada", fecha_hora_generada: fechaRelativa(-12, 9), fecha_hora_pagada: fechaRelativa(-11, 10), id_transaccion_caja: null, folio: "CJ-000004", metodo_pago: "Efectivo" },
      { id_multa: 2, id_prestamo: 8, id_usuario: 11, dias_retraso: 2, monto: 10, estado: "Pagada", fecha_hora_generada: fechaRelativa(-24, 9), fecha_hora_pagada: fechaRelativa(-23, 11), id_transaccion_caja: null, folio: "CJ-000006", metodo_pago: "Transferencia" },
    ];

    const transacciones = [
      { id_transaccion: 1, id_turno: 1, id_usuario: 19, persona: "Claudia Ivonne Serrano Paz", concepto: "Multa", concepto_detalle: "Retraso: Marketing", tipo_pago: "Ingreso", metodo_pago: "Efectivo", monto: 25, notas: null, fecha_hora: fechaRelativa(0, 9, 15), folio: "CJ-000001" },
      { id_transaccion: 2, id_turno: 1, id_usuario: 3, persona: "María Fernanda López García", concepto: "Impresion", concepto_detalle: "Ensayo de Historia · 4 hoja(s) · 1 copia(s) · Blanco y Negro", tipo_pago: "Ingreso", metodo_pago: "Efectivo", monto: 2, notas: null, fecha_hora: fechaRelativa(0, 9, 40), folio: "CJ-000002" },
      { id_transaccion: 3, id_turno: 1, id_usuario: null, persona: "Papelería Central", concepto: "Gasto", concepto_detalle: "Compra de tóner negro", tipo_pago: "Egreso", metodo_pago: "Transferencia", monto: 450, notas: null, fecha_hora: fechaRelativa(0, 10, 5), folio: "CJ-000003" },
      { id_transaccion: 4, id_turno: 1, id_usuario: null, persona: "Sociedad de Alumnos", concepto: "Otro", concepto_detalle: "Venta de bolsas ecológicas", tipo_pago: "Ingreso", metodo_pago: "Efectivo", monto: 60, notas: null, fecha_hora: fechaRelativa(0, 10, 30), folio: "CJ-000004" },
      { id_transaccion: 5, id_turno: 1, id_usuario: 11, persona: "Paola Estefanía Morales Ríos", concepto: "Impresion", concepto_detalle: "Reporte de prácticas · 10 hoja(s) · 2 copia(s) · Color", tipo_pago: "Ingreso", metodo_pago: "Efectivo", monto: 40, notas: null, fecha_hora: fechaRelativa(0, 11, 10), folio: "CJ-000005" },
      { id_transaccion: 6, id_turno: 1, id_usuario: null, persona: "Servicios Integrales", concepto: "Gasto", concepto_detalle: "Material de limpieza", tipo_pago: "Egreso", metodo_pago: "Efectivo", monto: 120, notas: null, fecha_hora: fechaRelativa(0, 11, 45), folio: "CJ-000006" },
      { id_transaccion: 7, id_turno: 1, id_usuario: 20, persona: "Héctor David Montes Rojas", concepto: "Otro", concepto_detalle: "Reposición de credencial", tipo_pago: "Ingreso", metodo_pago: "Efectivo", monto: 30, notas: null, fecha_hora: fechaRelativa(0, 12, 15), folio: "CJ-000007" },
    ];

    const turnos = [
      { id_turno: 1, cajero: "Luis Fernando Gómez Hernández", fondo_inicial: 500, notas_apertura: "Turno matutino", estado: "Abierto", fecha_hora_apertura: fechaRelativa(0, 8), efectivo_contado: null, diferencia: null, notas_cierre: null, fecha_hora_cierre: null },
    ];

    const impresiones = [
      { id_impresion: 1, id_usuario: 3, nombre_documento: "Ensayo de Historia", tipo_impresion: "Blanco y Negro", cantidad_hojas: 4, copias: 1, costo_total: 2, fecha_hora_inicio: fechaRelativa(0, 9, 40), fecha_hora_impresion: fechaRelativa(0, 9, 42), id_transaccion_caja: 2, folio: "CJ-000002", metodo_pago: "Efectivo" },
      { id_impresion: 2, id_usuario: 11, nombre_documento: "Reporte de prácticas", tipo_impresion: "Color", cantidad_hojas: 10, copias: 2, costo_total: 40, fecha_hora_inicio: fechaRelativa(0, 11, 10), fecha_hora_impresion: fechaRelativa(0, 11, 12), id_transaccion_caja: 5, folio: "CJ-000005", metodo_pago: "Efectivo" },
      { id_impresion: 3, id_usuario: 4, nombre_documento: "Apuntes de Cálculo", tipo_impresion: "Blanco y Negro", cantidad_hojas: 6, copias: 1, costo_total: 3, fecha_hora_inicio: fechaRelativa(0, 12, 30), fecha_hora_impresion: null, id_transaccion_caja: null, folio: null, metodo_pago: null },
      { id_impresion: 4, id_usuario: 6, nombre_documento: "Guía de exposición", tipo_impresion: "Color", cantidad_hojas: 2, copias: 1, costo_total: 4, fecha_hora_inicio: fechaRelativa(0, 13, 5), fecha_hora_impresion: null, id_transaccion_caja: null, folio: null, metodo_pago: null },
      { id_impresion: 5, id_usuario: 12, nombre_documento: "Proyecto final", tipo_impresion: "Blanco y Negro", cantidad_hojas: 20, copias: 1, costo_total: 10, fecha_hora_inicio: fechaRelativa(-1, 16, 20), fecha_hora_impresion: fechaRelativa(-1, 16, 22), id_transaccion_caja: null, folio: "CJ-000008", metodo_pago: "Efectivo" },
      { id_impresion: 6, id_usuario: 15, nombre_documento: "Resumen de artículo", tipo_impresion: "Blanco y Negro", cantidad_hojas: 3, copias: 2, costo_total: 3, fecha_hora_inicio: fechaRelativa(-2, 10, 15), fecha_hora_impresion: fechaRelativa(-2, 10, 17), id_transaccion_caja: null, folio: "CJ-000009", metodo_pago: "Efectivo" },
      { id_impresion: 7, id_usuario: 18, nombre_documento: "Diagrama de circuitos", tipo_impresion: "Color", cantidad_hojas: 1, copias: 1, costo_total: 2, fecha_hora_inicio: fechaRelativa(-1, 11, 40), fecha_hora_impresion: null, id_transaccion_caja: null, folio: null, metodo_pago: null },
      { id_impresion: 8, id_usuario: 19, nombre_documento: "Recetario", tipo_impresion: "Blanco y Negro", cantidad_hojas: 8, copias: 1, costo_total: 4, fecha_hora_inicio: fechaRelativa(-3, 9, 30), fecha_hora_impresion: fechaRelativa(-3, 9, 32), id_transaccion_caja: null, folio: "CJ-000010", metodo_pago: "Transferencia" },
      { id_impresion: 9, id_usuario: 20, nombre_documento: "Carta de presentación", tipo_impresion: "Blanco y Negro", cantidad_hojas: 1, copias: 3, costo_total: 1.5, fecha_hora_inicio: fechaRelativa(0, 13, 25), fecha_hora_impresion: null, id_transaccion_caja: null, folio: null, metodo_pago: null },
    ];

    const bajas = [
      { id_baja: 1, id_recurso: idRecursoDe("Historia de México"), tipo_recurso: "Libro", motivo: "Obsoleto", valor_reposicion: 350, notas: "Ejemplar con contenido desactualizado.", fecha_hora_baja: fechaRelativa(-35, 12) },
      { id_baja: 2, id_recurso: idRecursoDe("Electrónica de potencia"), tipo_recurso: "Libro", motivo: "Dañado", valor_reposicion: 480, notas: "Pastas y varias páginas deterioradas por humedad.", fecha_hora_baja: fechaRelativa(-18, 12) },
    ];

    const respaldos = [
      { id_respaldo: 1, fecha_hora: fechaRelativa(0, 3), estado: "Exitoso", peso_mb: 48.2, nombre_archivo: "biblioteca_2026-12-02.sql", destino: "Local", tipo: "Automático" },
      { id_respaldo: 2, fecha_hora: fechaRelativa(-1, 3), estado: "Exitoso", peso_mb: 47.9, nombre_archivo: "biblioteca_2026-12-01.sql", destino: "Local", tipo: "Automático" },
      { id_respaldo: 3, fecha_hora: fechaRelativa(-3, 17), estado: "Exitoso", peso_mb: 47.5, nombre_archivo: "biblioteca_manual.sql", destino: "Local", tipo: "Manual" },
    ];

    const logs = [
      { id_log: 1, id_usuario_responsable: 2, responsable_nombre: "Luis Fernando Gómez Hernández", accion: "Registró préstamo", detalle: "registró 1 préstamo(s) para Héctor David Montes Rojas", icono: "blue", fecha_hora: fechaRelativa(0, 12, 5) },
      { id_log: 2, id_usuario_responsable: 2, responsable_nombre: "Luis Fernando Gómez Hernández", accion: "Registró pago de multa", detalle: "registró el pago de una multa de $25.00 de Claudia Ivonne Serrano Paz", icono: "green", fecha_hora: fechaRelativa(0, 9, 18) },
      { id_log: 3, id_usuario_responsable: 1, responsable_nombre: "Ana Sofía Ramírez Cortés", accion: "Editó usuario", detalle: "actualizó el perfil de Paola Estefanía Morales Ríos", icono: "green", fecha_hora: fechaRelativa(-1, 17, 20) },
      { id_log: 4, id_usuario_responsable: 2, responsable_nombre: "Luis Fernando Gómez Hernández", accion: "Creó reserva (lista para recoger)", detalle: 'reservó "Cien años de soledad" para Valeria Jiménez Ortiz', icono: "purple", fecha_hora: fechaRelativa(-1, 10, 4) },
      { id_log: 5, id_usuario_responsable: 1, responsable_nombre: "Ana Sofía Ramírez Cortés", accion: "Creó usuario", detalle: "creó el perfil de Héctor David Montes Rojas", icono: "purple", fecha_hora: fechaRelativa(-2, 12, 10) },
      { id_log: 6, id_usuario_responsable: 2, responsable_nombre: "Luis Fernando Gómez Hernández", accion: "Registró devolución", detalle: 'registró la devolución de "Física universitaria"', icono: "coral", fecha_hora: fechaRelativa(-12, 9, 5) },
      { id_log: 7, id_usuario_responsable: 1, responsable_nombre: "Ana Sofía Ramírez Cortés", accion: "Generó respaldo", detalle: "generó un respaldo manual de la base de datos", icono: "blue", fecha_hora: fechaRelativa(-3, 17, 2) },
      { id_log: 8, id_usuario_responsable: 1, responsable_nombre: "Ana Sofía Ramírez Cortés", accion: "Eliminó usuario", detalle: "eliminó el perfil de un usuario de prueba", icono: "coral", fecha_hora: fechaRelativa(-6, 15, 40) },
    ];

    recursos.forEach((recurso) => {
      if (bajas.some((baja) => Number(baja.id_recurso) === Number(recurso.id_recurso))) {
        recurso.id_estado_disponibilidad = 3;
      }
    });

    prestamos
      .filter((prestamo) => Number(prestamo.id_estado_prestamo) === 1)
      .forEach((prestamo) => {
        const recurso = recursos.find(
          (item) => Number(item.id_recurso) === Number(prestamo.id_recurso),
        );
        if (recurso) recurso.id_estado_disponibilidad = 2;
      });

    return {
      version: SEED_VERSION,
      creado_en: iso(ahora),
      config,
      carreras,
      consumibles,
      usuarios,
      recursos,
      prestamos,
      reservas,
      multas,
      turnos,
      transacciones,
      impresiones,
      bajas,
      respaldos,
      logs,
      consecutivos: {
        prestamo: 11,
        reserva: 7,
        multa: 2,
        recurso: idRecurso,
        usuario: 20,
        carrera: carreras.length,
        transaccion: 7,
        turno: 1,
        impresion: 9,
        respaldo: 3,
        baja: 2,
        log: 8,
      },
    };
  }

  function cargarEstado() {
    try {
      const guardado = localStorage.getItem(DEMO_KEY);
      if (guardado) {
        const estado = JSON.parse(guardado);
        if (estado && estado.version === SEED_VERSION) {
          return estado;
        }
      }
    } catch (error) {
      console.warn("No se pudo leer el estado de la demo:", error);
    }

    const nuevo = crearSeed();
    try {
      localStorage.setItem(DEMO_KEY, JSON.stringify(nuevo));
    } catch (error) {
      console.warn("No se pudo guardar el estado inicial de la demo:", error);
    }
    return nuevo;
  }

  const estado = cargarEstado();

  function guardar() {
    try {
      localStorage.setItem(DEMO_KEY, JSON.stringify(estado));
    } catch (error) {
      console.warn("No se pudo guardar el estado de la demo:", error);
    }
  }

  function siguienteConsecutivo(clave) {
    estado.consecutivos[clave] = (estado.consecutivos[clave] || 0) + 1;
    return estado.consecutivos[clave];
  }

  // =====================================================================
  // UTILIDADES DE DOMINIO
  // =====================================================================
  function hoyIso() {
    return new Date().toISOString();
  }

  function fechaCorta(fecha) {
    if (!fecha) return "";
    const valor = new Date(fecha);
    if (Number.isNaN(valor.getTime())) return "";
    return valor.toLocaleDateString("es-MX", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  }

  function diasDeRetraso(fechaVencimiento) {
    if (!fechaVencimiento) return 0;
    const vencimiento = new Date(fechaVencimiento);
    if (Number.isNaN(vencimiento.getTime())) return 0;
    return Math.max(Math.floor((Date.now() - vencimiento.getTime()) / 86400000), 0);
  }

  function usuarioPorId(id) {
    return estado.usuarios.find((usuario) => Number(usuario.id_usuario) === Number(id));
  }

  function recursoPorId(id) {
    return estado.recursos.find((recurso) => Number(recurso.id_recurso) === Number(id));
  }

  function prestamoPorId(id) {
    return estado.prestamos.find((prestamo) => Number(prestamo.id_prestamo) === Number(id));
  }

  function tituloRecurso(recurso) {
    if (!recurso) return "Recurso";
    if (recurso.tipo_recurso === "Libro") return recurso.titulo;
    return `${recurso.marca || ""} ${recurso.modelo || ""}`.trim() || recurso.titulo;
  }

  function nombreUsuario(usuario) {
    return nombreCompleto(usuario) || "Usuario sin nombre";
  }

  function usuarioSesion() {
    try {
      return JSON.parse(localStorage.getItem("bibliotecaUsuario") || "null");
    } catch (error) {
      return null;
    }
  }

  function estadoDisponibilidad(recurso) {
    if (!recurso) return "Baja";
    if (Number(recurso.id_estado_disponibilidad) === 3) return "Baja";
    if (Number(recurso.id_estado_disponibilidad) === 2) return "Prestado";
    return "Disponible";
  }

  function registrarLog({ accion, detalle, icono = "blue" }) {
    const responsable = usuarioSesion();
    const id = siguienteConsecutivo("log");
    estado.logs.unshift({
      id_log: id,
      id_usuario_responsable: responsable?.id_usuario ?? null,
      responsable_nombre: responsable
        ? nombreUsuario(responsable)
        : "Sistema",
      accion,
      detalle,
      icono,
      fecha_hora: hoyIso(),
    });
    estado.logs = estado.logs.slice(0, 60);
  }

  // =====================================================================
  // MULTAS AUTOMÁTICAS POR PRÉSTAMOS VENCIDOS
  // =====================================================================
  function sincronizarMultasPendientes() {
    const multaDiaria = Number(estado.config.multa_diaria ?? 5);
    let cambios = false;

    estado.prestamos
      .filter(
        (prestamo) =>
          Number(prestamo.id_estado_prestamo) === 1 &&
          !prestamo.fecha_hora_entrega_real,
      )
      .forEach((prestamo) => {
        const dias = diasDeRetraso(prestamo.fecha_hora_vencimiento);
        const existente = estado.multas.find(
          (multa) => Number(multa.id_prestamo) === Number(prestamo.id_prestamo),
        );

        if (dias <= 0) return;

        if (existente) {
          if (existente.estado === "Pendiente" && existente.dias_retraso !== dias) {
            existente.dias_retraso = dias;
            existente.monto = Number((dias * multaDiaria).toFixed(2));
            cambios = true;
          }
          return;
        }

        estado.multas.push({
          id_multa: siguienteConsecutivo("multa"),
          id_prestamo: prestamo.id_prestamo,
          id_usuario: prestamo.id_usuario,
          dias_retraso: dias,
          monto: Number((dias * multaDiaria).toFixed(2)),
          estado: "Pendiente",
          fecha_hora_generada: hoyIso(),
          fecha_hora_pagada: null,
          id_transaccion_caja: null,
          folio: null,
          metodo_pago: null,
        });
        cambios = true;
      });

    estado.usuarios.forEach((usuario) => {
      const tienePendientes = estado.multas.some(
        (multa) =>
          Number(multa.id_usuario) === Number(usuario.id_usuario) &&
          multa.estado === "Pendiente",
      );
      if (Boolean(usuario.tiene_multas_vigentes) !== tienePendientes) {
        usuario.tiene_multas_vigentes = tienePendientes;
        cambios = true;
      }
    });

    if (cambios) guardar();
  }

  // =====================================================================
  // CAJA
  // =====================================================================
  function turnoAbierto() {
    return estado.turnos.find((turno) => turno.estado === "Abierto") || null;
  }

  function obtenerOCrearTurno(cajero = "Sistema") {
    const abierto = turnoAbierto();
    if (abierto) return abierto;

    const turno = {
      id_turno: siguienteConsecutivo("turno"),
      cajero: cajero || "Sistema",
      fondo_inicial: Number(estado.config.fondo_inicial_caja ?? 500),
      notas_apertura: "Turno abierto automáticamente al registrar un cobro.",
      estado: "Abierto",
      fecha_hora_apertura: hoyIso(),
      efectivo_contado: null,
      diferencia: null,
      notas_cierre: null,
      fecha_hora_cierre: null,
    };
    estado.turnos.push(turno);
    return turno;
  }

  function siguienteFolioCaja() {
    const numeros = [];
    estado.transacciones.forEach((transaccion) => {
      const coincidencia = String(transaccion.folio || "").match(/(\d+)$/);
      if (coincidencia) numeros.push(Number(coincidencia[1]));
    });
    estado.impresiones.forEach((impresion) => {
      const coincidencia = String(impresion.folio || "").match(/(\d+)$/);
      if (coincidencia) numeros.push(Number(coincidencia[1]));
    });
    const siguiente = (numeros.length ? Math.max(...numeros) : 0) + 1;
    return `CJ-${String(siguiente).padStart(6, "0")}`;
  }

  function registrarTransaccionInterna({
    id_usuario = null,
    persona,
    concepto,
    concepto_detalle = null,
    tipo_pago = "Ingreso",
    metodo_pago = "Efectivo",
    monto,
    notas = null,
    cajero = "Sistema",
  }) {
    const turno = obtenerOCrearTurno(cajero);
    const transaccion = {
      id_transaccion: siguienteConsecutivo("transaccion"),
      id_turno: turno.id_turno,
      id_usuario: id_usuario || null,
      persona: persona || "Público general",
      concepto,
      concepto_detalle,
      tipo_pago,
      metodo_pago,
      monto: Number(Number(monto || 0).toFixed(2)),
      notas,
      fecha_hora: hoyIso(),
      folio: siguienteFolioCaja(),
    };
    estado.transacciones.push(transaccion);
    return transaccion;
  }

  function resumenTurno(turno) {
    const movimientos = estado.transacciones.filter(
      (transaccion) => Number(transaccion.id_turno) === Number(turno.id_turno),
    );
    const ingresos = movimientos
      .filter((transaccion) => transaccion.tipo_pago === "Ingreso")
      .reduce((total, transaccion) => total + Number(transaccion.monto || 0), 0);
    const egresos = movimientos
      .filter((transaccion) => transaccion.tipo_pago === "Egreso")
      .reduce((total, transaccion) => total + Number(transaccion.monto || 0), 0);
    const fondoInicial = Number(turno.fondo_inicial || 0);
    return {
      turno,
      fondo_inicial: fondoInicial,
      ingresos: Number(ingresos.toFixed(2)),
      egresos: Number(egresos.toFixed(2)),
      efectivo_esperado: Number((fondoInicial + ingresos - egresos).toFixed(2)),
    };
  }

  // =====================================================================
  // RESPUESTAS
  // =====================================================================
  function json(body, status = 200) {
    return new Response(JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json; charset=utf-8" },
    });
  }

  function error(mensaje, status = 400) {
    return json({ error: mensaje }, status);
  }

  function noEncontrado(mensaje = "Recurso no encontrado.") {
    return error(mensaje, 404);
  }

  // =====================================================================
  // SERIALIZADORES
  // =====================================================================
  function serializarUsuario(usuario) {
    return {
      id_usuario: usuario.id_usuario,
      nombre: usuario.nombre,
      apellido_paterno: usuario.apellido_paterno,
      apellido_materno: usuario.apellido_materno || null,
      numero_control: usuario.numero_control,
      correo_institucional: usuario.correo_institucional,
      carrera_o_departamento: usuario.carrera_o_departamento,
      rol: usuario.rol,
      tiene_multas_vigentes: Boolean(usuario.tiene_multas_vigentes),
    };
  }

  function serializarRecurso(recurso) {
    return {
      id_recurso: recurso.id_recurso,
      tipo_recurso: recurso.tipo_recurso,
      titulo: recurso.tipo_recurso === "Libro" ? recurso.titulo : `${recurso.marca} ${recurso.modelo}`.trim(),
      subtitulo: recurso.tipo_recurso === "Libro" ? recurso.autor : recurso.numero_serie,
      id_estado_disponibilidad: recurso.id_estado_disponibilidad,
      estado_disponibilidad: estadoDisponibilidad(recurso),
    };
  }

  function serializarPrestamo(prestamo) {
    const usuario = usuarioPorId(prestamo.id_usuario);
    const recurso = recursoPorId(prestamo.id_recurso);
    const dias = diasDeRetraso(prestamo.fecha_hora_vencimiento);
    const activo = Number(prestamo.id_estado_prestamo) === 1 && !prestamo.fecha_hora_entrega_real;
    const estadoVisual = !activo ? "Devuelto" : dias > 0 ? "Vencido" : "Activo";

    return {
      id: prestamo.id_prestamo,
      usuario: usuario ? nombreUsuario(usuario) : "Usuario eliminado",
      libroLaptop: recurso ? tituloRecurso(recurso) : "Sin recurso",
      fechaInicio: soloFecha(prestamo.fecha_hora_inicio),
      fechaDevolucion: soloFecha(prestamo.fecha_hora_vencimiento),
      fechaEntregaReal: soloFecha(prestamo.fecha_hora_entrega_real),
      renovaciones: Number(prestamo.renovaciones_aplicadas || 0),
      diasRetraso: activo ? dias : Number(prestamo.dias_retraso || 0),
      estado: estadoVisual,
      tipo: recurso?.tipo_recurso || "Libro",
    };
  }

  function serializarReserva(reserva) {
    const usuario = usuarioPorId(reserva.id_usuario);
    const recurso = recursoPorId(reserva.id_recurso);
    let estadoVisual = reserva.estado_reserva;
    if (
      reserva.estado_reserva === "Pendiente de recoger" &&
      new Date(reserva.fecha_hora_expiracion_reserva).getTime() < Date.now()
    ) {
      estadoVisual = "Vencida";
    }

    return {
      id_reserva: reserva.id_reserva,
      id_usuario: reserva.id_usuario,
      id_recurso: reserva.id_recurso,
      fecha_hora_solicitud: reserva.fecha_hora_solicitud,
      fecha_hora_expiracion_reserva: reserva.fecha_hora_expiracion_reserva,
      estado_reserva: reserva.estado_reserva,
      estado_visual: estadoVisual,
      usuario_nombre: usuario ? nombreUsuario(usuario) : "Usuario eliminado",
      numero_control: usuario?.numero_control || null,
      tiene_multas_vigentes: Boolean(usuario?.tiene_multas_vigentes),
      tipo_recurso: recurso?.tipo_recurso || "Libro",
      recurso_titulo: recurso ? tituloRecurso(recurso) : "Recurso eliminado",
    };
  }

  function serializarMulta(multa) {
    const usuario = usuarioPorId(multa.id_usuario);
    const prestamo = prestamoPorId(multa.id_prestamo);
    const recurso = prestamo ? recursoPorId(prestamo.id_recurso) : null;
    const estadoVisual =
      multa.estado === "Pendiente" && Number(multa.dias_retraso) > 15
        ? "Vencida"
        : multa.estado;

    return {
      id_multa: multa.id_multa,
      id_usuario: multa.id_usuario,
      id_prestamo: multa.id_prestamo,
      usuario_nombre: usuario ? nombreUsuario(usuario) : "Usuario eliminado",
      tiene_multas_vigentes: Boolean(usuario?.tiene_multas_vigentes),
      fecha_hora_vencimiento: prestamo?.fecha_hora_vencimiento || null,
      dias_retraso: Number(multa.dias_retraso || 0),
      monto: Number(multa.monto || 0),
      estado: multa.estado,
      estado_visual: estadoVisual,
      fecha_hora_generada: multa.fecha_hora_generada,
      fecha_hora_pagada: multa.fecha_hora_pagada,
      folio: multa.folio,
      metodo_pago: multa.metodo_pago,
      tipo_recurso: recurso?.tipo_recurso || "Libro",
      recurso_titulo: recurso ? tituloRecurso(recurso) : "Recurso eliminado",
    };
  }

  function serializarImpresion(impresion) {
    const usuario = usuarioPorId(impresion.id_usuario);
    return {
      id: impresion.id_impresion,
      id_usuario: impresion.id_usuario,
      usuario: usuario ? nombreUsuario(usuario) : "Sin usuario",
      documento: impresion.nombre_documento || "Documento",
      tipo:
        String(impresion.tipo_impresion || "").toLowerCase() === "color"
          ? "Color"
          : "Blanco y negro",
      hojas: Number(impresion.cantidad_hojas || 0),
      copias: Number(impresion.copias || 1),
      total: Number(impresion.costo_total || 0),
      estado: impresion.fecha_hora_impresion ? "Pagada" : "Pendiente",
      fecha: fechaCorta(impresion.fecha_hora_inicio),
      folio: impresion.folio,
      metodoPago: impresion.metodo_pago,
    };
  }

  // =====================================================================
  // REGISTRO DE RUTAS
  // =====================================================================
  const rutas = [];

  function ruta(metodo, patron, handler) {
    rutas.push({ metodo, patron, handler });
  }

  // =====================================================================
  // AUTENTICACIÓN
  // =====================================================================
  function crearToken(usuario) {
    const payload = { id_usuario: usuario.id_usuario, rol: usuario.rol, demo: true };
    return `demo.${btoa(unescape(encodeURIComponent(JSON.stringify(payload))))}`;
  }

  ruta("POST", /^\/api\/auth\/login$/, ({ cuerpo }) => {
    const correo = String(cuerpo.correo || "").trim().toLowerCase();
    const contrasena = String(cuerpo.contrasena || "");

    if (!correo || !contrasena) {
      return error("Correo y contraseña son obligatorios.");
    }

    const usuario = estado.usuarios.find(
      (item) => String(item.correo_institucional || "").toLowerCase() === correo,
    );

    if (!usuario || String(usuario.contrasena || "") !== contrasena) {
      return error("Correo o contraseña incorrectos.", 401);
    }

    return json({
      token: crearToken(usuario),
      usuario: {
        id_usuario: usuario.id_usuario,
        nombre: usuario.nombre,
        apellido_paterno: usuario.apellido_paterno,
        apellido_materno: usuario.apellido_materno,
        correo_institucional: usuario.correo_institucional,
        rol: usuario.rol,
        numero_control: usuario.numero_control,
        carrera_o_departamento: usuario.carrera_o_departamento,
      },
    });
  });

  ruta("POST", /^\/api\/auth\/solicitar-recuperacion$/, ({ cuerpo }) => {
    const correo = String(cuerpo.correo || "").trim().toLowerCase();
    const numeroControl = String(cuerpo.numero_control || "").trim();

    const usuario = estado.usuarios.find(
      (item) =>
        String(item.correo_institucional || "").toLowerCase() === correo &&
        String(item.numero_control || "").trim() === numeroControl,
    );

    if (!usuario) {
      return error("Los datos no coinciden con ningún usuario registrado.", 404);
    }

    return json({
      mensaje:
        "Solicitud registrada. Un administrador validará el cambio de contraseña.",
    });
  });

  // =====================================================================
  // CONFIGURACIÓN PÚBLICA Y COMPLETA
  // =====================================================================
  ruta("GET", /^\/api\/configuracion\/publica$/, () => {
    return json({
      nombre_institucion: estado.config.nombre_institucion,
      campus: estado.config.campus,
      logo_institucional: estado.config.logo_institucional,
    });
  });

  function configuracionCompleta() {
    return {
      ...estado.config,
      diasPrestamo: {
        ...estado.config.diasPrestamo,
        Administrador: estado.config.diasPrestamo.Bibliotecario,
      },
    };
  }

  ruta("GET", /^\/api\/configuracion$/, () => json(configuracionCompleta()));

  ruta("PUT", /^\/api\/configuracion$/, ({ cuerpo }) => {
    const campos = [
      "nombre_institucion",
      "campus",
      "costo_hoja_bn",
      "costo_hoja_color",
      "multa_diaria",
      "fondo_inicial_caja",
      "umbral_stock_critico",
      "frecuencia_respaldo",
      "hora_respaldo",
      "logo_institucional",
    ];

    campos.forEach((campo) => {
      if (cuerpo[campo] !== undefined) estado.config[campo] = cuerpo[campo];
    });

    if (cuerpo.diasPrestamo && typeof cuerpo.diasPrestamo === "object") {
      estado.config.diasPrestamo = {
        ...estado.config.diasPrestamo,
        ...cuerpo.diasPrestamo,
      };
    }

    estado.config.actualizado_en = hoyIso();
    guardar();

    try {
      const clave = "biblioteca-configuracion";
      const actual = JSON.parse(localStorage.getItem(clave) || "null") || {};
      const costos = {
        ...(actual.costos || {}),
        hojaBn: Number(estado.config.costo_hoja_bn),
        hojaColor: Number(estado.config.costo_hoja_color),
        multaDiaria: Number(estado.config.multa_diaria),
        fondoInicial: Number(estado.config.fondo_inicial_caja),
        stockCritico: Number(estado.config.umbral_stock_critico),
      };
      localStorage.setItem(
        clave,
        JSON.stringify({
          ...actual,
          institucion: {
            nombreEscuela: estado.config.nombre_institucion,
            campus: estado.config.campus,
            logo: estado.config.logo_institucional,
          },
          costos,
          ultimaActualizacion: hoyIso(),
        }),
      );
    } catch (errorGuardado) {
      /* almacenamiento no disponible */
    }

    return json(configuracionCompleta());
  });

  ruta("GET", /^\/api\/configuracion\/respaldos$/, ({ url }) => {
    const limite = Math.max(parseInt(url.searchParams.get("limite"), 10) || 5, 1);
    return json(
      [...estado.respaldos]
        .sort((a, b) => new Date(b.fecha_hora) - new Date(a.fecha_hora))
        .slice(0, limite),
    );
  });

  ruta("POST", /^\/api\/configuracion\/respaldos$/, () => {
    const respaldo = {
      id_respaldo: siguienteConsecutivo("respaldo"),
      fecha_hora: hoyIso(),
      estado: "Exitoso",
      peso_mb: Number((45 + Math.random() * 6).toFixed(1)),
      nombre_archivo: `biblioteca_manual_${new Date().toISOString().slice(0, 10)}.sql`,
      destino: "Local",
      tipo: "Manual",
    };
    estado.respaldos.unshift(respaldo);
    registrarLog({
      accion: "Generó respaldo",
      detalle: "generó un respaldo manual de la base de datos",
      icono: "blue",
    });
    guardar();
    return json(respaldo);
  });

  // =====================================================================
  // CONSUMIBLES
  // =====================================================================
  ruta("GET", /^\/api\/consumibles$/, () => json(estado.consumibles));

  ruta("PUT", /^\/api\/consumibles$/, ({ cuerpo }) => {
    const items = Array.isArray(cuerpo.consumibles) ? cuerpo.consumibles : [];
    items.forEach((item) => {
      const consumible = estado.consumibles.find(
        (actual) => Number(actual.id_consumible) === Number(item.id_consumible),
      );
      if (!consumible) return;
      consumible.stock_actual = Math.max(parseInt(item.stock_actual, 10) || 0, 0);
      consumible.stock_minimo = Math.max(parseInt(item.stock_minimo, 10) || 0, 0);
      consumible.actualizado_en = hoyIso();
    });
    guardar();
    return json({ consumibles: estado.consumibles });
  });

  // =====================================================================
  // CATÁLOGO
  // =====================================================================
  ruta("GET", /^\/api\/catalogo$/, ({ url }) => {
    const pagina = Math.max(parseInt(url.searchParams.get("pagina"), 10) || 1, 1);
    const limite = Math.min(
      Math.max(parseInt(url.searchParams.get("limite"), 10) || 12, 1),
      50,
    );
    const tipoParam = url.searchParams.get("tipo") || "";
    const estadoParam = url.searchParams.get("estado") || "todos";
    const busqueda = url.searchParams.get("busqueda") || "";
    const texto = normalizar(busqueda);

    const tipo =
      tipoParam === "Libros" || tipoParam === "Libro"
        ? "Libro"
        : tipoParam === "Laptops" || tipoParam === "Laptop"
          ? "Laptop"
          : null;

    const items = estado.recursos
      .filter((recurso) => (tipo ? recurso.tipo_recurso === tipo : true))
      .map(serializarRecurso)
      .filter((recurso) => {
        if (!texto) return true;
        return (
          normalizar(recurso.titulo).includes(texto) ||
          normalizar(recurso.subtitulo || "").includes(texto)
        );
      })
      .filter((recurso) =>
        estadoParam && estadoParam !== "todos"
          ? recurso.estado_disponibilidad === estadoParam
          : true,
      )
      .sort((a, b) => b.id_recurso - a.id_recurso);

    const total = items.length;
    const inicio = (pagina - 1) * limite;

    return json({
      items: items.slice(inicio, inicio + limite),
      pagina,
      limite,
      total,
      totalPaginas: Math.max(Math.ceil(total / limite), 1),
    });
  });

  function cuerpoLibro(cuerpo) {
    return {
      titulo: String(cuerpo.titulo || "").trim(),
      autor: String(cuerpo.autor || "").trim(),
      isbn: cuerpo.isbn ? String(cuerpo.isbn).trim() : null,
      editorial: cuerpo.editorial ? String(cuerpo.editorial).trim() : null,
      categoria_o_tema: cuerpo.categoria ? String(cuerpo.categoria).trim() : null,
      carrera_relacionada: cuerpo.carrera ? String(cuerpo.carrera).trim() : null,
      ubicacion: cuerpo.ubicacion ? String(cuerpo.ubicacion).trim() : null,
    };
  }

  ruta("POST", /^\/api\/libros$/, ({ cuerpo }) => {
    const datos = cuerpoLibro(cuerpo);
    if (!datos.titulo || !datos.autor) {
      return error("El título y el autor son obligatorios.");
    }

    const ejemplares = Math.min(
      Math.max(parseInt(cuerpo.ejemplares, 10) || 1, 1),
      50,
    );
    const creados = [];

    for (let indice = 0; indice < ejemplares; indice += 1) {
      const recurso = {
        id_recurso: siguienteConsecutivo("recurso"),
        tipo_recurso: "Libro",
        titulo: datos.titulo,
        subtitulo: datos.autor,
        id_estado_disponibilidad: 1,
        autor: datos.autor,
        isbn: datos.isbn,
        editorial: datos.editorial,
        categoria_o_tema: datos.categoria_o_tema,
        carrera_relacionada: datos.carrera_relacionada,
        ubicacion: datos.ubicacion,
        marca: null,
        modelo: null,
        numero_serie: null,
        procesador: null,
        almacenamiento: null,
        estado_bateria: null,
        observaciones: null,
      };
      estado.recursos.push(recurso);
      creados.push(recurso);
    }

    registrarLog({
      accion: "Registró libro",
      detalle: `registró "${datos.titulo}" (${ejemplares} ejemplar(es))`,
      icono: "purple",
    });
    guardar();
    return json({ mensaje: "Libro registrado correctamente.", libros: creados }, 201);
  });

  ruta("GET", /^\/api\/libros\/(\d+)$/, ({ params }) => {
    const recurso = recursoPorId(params[0]);
    if (!recurso || recurso.tipo_recurso !== "Libro") return noEncontrado();
    return json({
      id_libro: recurso.id_recurso,
      id_recurso: recurso.id_recurso,
      titulo: recurso.titulo,
      autor: recurso.autor,
      isbn: recurso.isbn,
      editorial: recurso.editorial,
      categoria_o_tema: recurso.categoria_o_tema,
      carrera_relacionada: recurso.carrera_relacionada,
      ubicacion: recurso.ubicacion,
      id_estado_disponibilidad: recurso.id_estado_disponibilidad,
      estado_disponibilidad: estadoDisponibilidad(recurso),
    });
  });

  ruta("PUT", /^\/api\/libros\/(\d+)$/, ({ params, cuerpo }) => {
    const recurso = recursoPorId(params[0]);
    if (!recurso || recurso.tipo_recurso !== "Libro") return noEncontrado();
    const datos = cuerpoLibro(cuerpo);
    if (!datos.titulo || !datos.autor) {
      return error("El título y el autor son obligatorios.");
    }
    Object.assign(recurso, datos, { subtitulo: datos.autor });
    guardar();
    return json({ mensaje: "Libro actualizado correctamente." });
  });

  ruta("DELETE", /^\/api\/libros\/(\d+)$/, ({ params }) => {
    return eliminarRecurso(params[0], "Libro");
  });

  function cuerpoLaptop(cuerpo) {
    return {
      marca: String(cuerpo.marca || "").trim(),
      modelo: String(cuerpo.modelo || "").trim(),
      numero_serie: String(cuerpo.numero_serie || "").trim(),
      procesador: cuerpo.procesador ? String(cuerpo.procesador).trim() : null,
      almacenamiento: cuerpo.almacenamiento
        ? String(cuerpo.almacenamiento).trim()
        : null,
      estado_bateria: cuerpo.estado_bateria
        ? String(cuerpo.estado_bateria).trim()
        : null,
      observaciones: cuerpo.observaciones
        ? String(cuerpo.observaciones).trim()
        : null,
    };
  }

  ruta("POST", /^\/api\/laptops$/, ({ cuerpo }) => {
    const datos = cuerpoLaptop(cuerpo);
    if (!datos.marca || !datos.modelo || !datos.numero_serie) {
      return error("Marca, modelo y número de serie son obligatorios.");
    }
    if (
      estado.recursos.some(
        (recurso) =>
          recurso.tipo_recurso === "Laptop" &&
          String(recurso.numero_serie || "").toLowerCase() ===
            datos.numero_serie.toLowerCase(),
      )
    ) {
      return error("Ya existe una laptop con ese número de serie.");
    }

    const recurso = {
      id_recurso: siguienteConsecutivo("recurso"),
      tipo_recurso: "Laptop",
      titulo: `${datos.marca} ${datos.modelo}`,
      subtitulo: datos.numero_serie,
      id_estado_disponibilidad: 1,
      autor: null,
      isbn: null,
      editorial: null,
      categoria_o_tema: null,
      carrera_relacionada: null,
      ubicacion: null,
      ...datos,
    };
    estado.recursos.push(recurso);
    registrarLog({
      accion: "Registró laptop",
      detalle: `registró la laptop ${datos.marca} ${datos.modelo}`,
      icono: "purple",
    });
    guardar();
    return json({ mensaje: "Laptop registrada correctamente.", laptop: recurso }, 201);
  });

  ruta("GET", /^\/api\/laptops\/(\d+)$/, ({ params }) => {
    const recurso = recursoPorId(params[0]);
    if (!recurso || recurso.tipo_recurso !== "Laptop") return noEncontrado();
    return json({
      id_laptop: recurso.id_recurso,
      id_recurso: recurso.id_recurso,
      marca: recurso.marca,
      modelo: recurso.modelo,
      numero_serie: recurso.numero_serie,
      procesador: recurso.procesador,
      almacenamiento: recurso.almacenamiento,
      estado_bateria: recurso.estado_bateria,
      observaciones: recurso.observaciones,
      id_estado_disponibilidad: recurso.id_estado_disponibilidad,
      estado_disponibilidad: estadoDisponibilidad(recurso),
    });
  });

  ruta("PUT", /^\/api\/laptops\/(\d+)$/, ({ params, cuerpo }) => {
    const recurso = recursoPorId(params[0]);
    if (!recurso || recurso.tipo_recurso !== "Laptop") return noEncontrado();
    const datos = cuerpoLaptop(cuerpo);
    if (!datos.marca || !datos.modelo || !datos.numero_serie) {
      return error("Marca, modelo y número de serie son obligatorios.");
    }
    Object.assign(recurso, datos, {
      titulo: `${datos.marca} ${datos.modelo}`,
      subtitulo: datos.numero_serie,
    });
    guardar();
    return json({ mensaje: "Laptop actualizada correctamente." });
  });

  ruta("DELETE", /^\/api\/laptops\/(\d+)$/, ({ params }) => {
    return eliminarRecurso(params[0], "Laptop");
  });

  function eliminarRecurso(id, tipo) {
    const recurso = recursoPorId(id);
    if (!recurso || recurso.tipo_recurso !== tipo) return noEncontrado();
    const tienePrestamo = estado.prestamos.some(
      (prestamo) =>
        Number(prestamo.id_recurso) === Number(id) &&
        Number(prestamo.id_estado_prestamo) === 1,
    );
    if (tienePrestamo) {
      return error(
        "No se puede eliminar el recurso porque tiene un préstamo activo.",
      );
    }

    estado.recursos = estado.recursos.filter(
      (item) => Number(item.id_recurso) !== Number(id),
    );
    estado.reservas = estado.reservas.filter(
      (reserva) => Number(reserva.id_recurso) !== Number(id),
    );
    registrarLog({
      accion: "Eliminó recurso",
      detalle: `eliminó "${tituloRecurso(recurso)}" del catálogo`,
      icono: "coral",
    });
    guardar();
    return json({ mensaje: "Recurso eliminado correctamente." });
  }

  // =====================================================================
  // CARRERAS
  // =====================================================================
  ruta("GET", /^\/api\/carreras$/, ({ url }) => {
    const tienePaginacion = url.searchParams.has("pagina");
    const ordenadas = [...estado.carreras].sort((a, b) =>
      a.nombre.localeCompare(b.nombre, "es"),
    );

    if (!tienePaginacion) {
      return json(ordenadas);
    }

    const pagina = Math.max(parseInt(url.searchParams.get("pagina"), 10) || 1, 1);
    const limite = Math.min(
      Math.max(parseInt(url.searchParams.get("limite"), 10) || 12, 1),
      50,
    );
    const busqueda = normalizar(url.searchParams.get("busqueda") || "");
    const filtradas = ordenadas.filter((carrera) =>
      busqueda ? normalizar(carrera.nombre).includes(busqueda) : true,
    );
    const inicio = (pagina - 1) * limite;

    return json({
      items: filtradas.slice(inicio, inicio + limite),
      total: filtradas.length,
      pagina,
      limite,
      totalPaginas: Math.max(Math.ceil(filtradas.length / limite), 1),
    });
  });

  ruta("POST", /^\/api\/carreras$/, ({ cuerpo }) => {
    const nombre = String(cuerpo.nombre || "").trim();
    if (!nombre) return error("El nombre de la carrera es obligatorio.");
    if (
      estado.carreras.some(
        (carrera) =>
          normalizar(carrera.nombre) === normalizar(nombre),
      )
    ) {
      return error("Ya existe una carrera con ese nombre.");
    }
    const carrera = {
      id_carrera: siguienteConsecutivo("carrera"),
      nombre,
      creado_en: hoyIso(),
    };
    estado.carreras.push(carrera);
    guardar();
    return json(carrera, 201);
  });

  ruta("PATCH", /^\/api\/carreras\/(\d+)$/, ({ params, cuerpo }) => {
    const carrera = estado.carreras.find(
      (item) => Number(item.id_carrera) === Number(params[0]),
    );
    if (!carrera) return noEncontrado("Carrera no encontrada.");
    const nombre = String(cuerpo.nombre || "").trim();
    if (!nombre) return error("El nombre de la carrera es obligatorio.");
    const anterior = carrera.nombre;
    carrera.nombre = nombre;

    if (anterior !== nombre) {
      estado.usuarios.forEach((usuario) => {
        if (usuario.carrera_o_departamento === anterior) {
          usuario.carrera_o_departamento = nombre;
        }
      });
      estado.recursos.forEach((recurso) => {
        if (recurso.carrera_relacionada === anterior) {
          recurso.carrera_relacionada = nombre;
        }
      });
    }

    guardar();
    return json(carrera);
  });

  ruta("DELETE", /^\/api\/carreras\/(\d+)$/, ({ params }) => {
    const carrera = estado.carreras.find(
      (item) => Number(item.id_carrera) === Number(params[0]),
    );
    if (!carrera) return noEncontrado("Carrera no encontrada.");
    const enUso = estado.usuarios.some(
      (usuario) => usuario.carrera_o_departamento === carrera.nombre,
    );
    if (enUso) {
      return error("No se puede eliminar: hay usuarios asociados a esta carrera.");
    }
    estado.carreras = estado.carreras.filter(
      (item) => Number(item.id_carrera) !== Number(params[0]),
    );
    guardar();
    return json({ mensaje: "Carrera eliminada correctamente." });
  });

  // =====================================================================
  // USUARIOS
  // =====================================================================
  ruta("GET", /^\/api\/usuarios\/resumen$/, () => {
    const total = estado.usuarios.length;
    const staff = estado.usuarios.filter((usuario) =>
      ["Administrador", "Bibliotecario"].includes(usuario.rol),
    ).length;
    return json({
      total,
      staff,
      alumnosDocentes: total - staff,
      bloqueados: estado.usuarios.filter(
        (usuario) => usuario.tiene_multas_vigentes,
      ).length,
    });
  });

  ruta("GET", /^\/api\/usuarios\/log-actividad$/, ({ url }) => {
    const limite = Math.min(
      Math.max(parseInt(url.searchParams.get("limite"), 10) || 8, 1),
      50,
    );
    return json(
      [...estado.logs]
        .sort((a, b) => new Date(b.fecha_hora) - new Date(a.fecha_hora))
        .slice(0, limite)
        .map((log) => ({
          responsable_nombre: log.responsable_nombre,
          accion: log.accion,
          detalle: log.detalle,
          icono: log.icono,
          fecha_hora: log.fecha_hora,
        })),
    );
  });

  ruta("GET", /^\/api\/usuarios$/, ({ url }) => {
    const pagina = Math.max(parseInt(url.searchParams.get("pagina"), 10) || 1, 1);
    const limite = Math.min(
      Math.max(parseInt(url.searchParams.get("limite"), 10) || 5, 1),
      50,
    );
    const busqueda = normalizar(url.searchParams.get("busqueda") || "");
    const carrera = url.searchParams.get("carrera") || "";
    const filtro = (url.searchParams.get("filtro") || "todos").toLowerCase();

    const items = estado.usuarios
      .filter((usuario) => {
        if (!busqueda) return true;
        return (
          normalizar(
            [
              usuario.nombre,
              usuario.apellido_paterno,
              usuario.apellido_materno,
              usuario.numero_control,
              usuario.correo_institucional,
              usuario.carrera_o_departamento,
            ].join(" "),
          ).includes(busqueda)
        );
      })
      .filter((usuario) =>
        carrera ? usuario.carrera_o_departamento === carrera : true,
      )
      .filter((usuario) => {
        if (filtro === "todos") return true;
        if (filtro === "bloqueados") return usuario.tiene_multas_vigentes;
        return normalizar(usuario.rol) === filtro;
      })
      .sort((a, b) =>
        `${a.nombre} ${a.apellido_paterno}`.localeCompare(
          `${b.nombre} ${b.apellido_paterno}`,
          "es",
        ),
      )
      .map(serializarUsuario);

    const total = items.length;
    const inicio = (pagina - 1) * limite;

    return json({
      items: items.slice(inicio, inicio + limite),
      total,
      pagina,
      limite,
      totalPaginas: Math.max(Math.ceil(total / limite), 1),
    });
  });

  ruta("GET", /^\/api\/usuarios\/(\d+)$/, ({ params }) => {
    const usuario = usuarioPorId(params[0]);
    if (!usuario) return noEncontrado("Usuario no encontrado.");
    return json(serializarUsuario(usuario));
  });

  ruta("POST", /^\/api\/usuarios$/, ({ cuerpo }) => {
    const nombre = String(cuerpo.nombre || "").trim();
    const apellidoPaterno = String(cuerpo.apellido_paterno || "").trim();
    const apellidoMaterno = String(cuerpo.apellido_materno || "").trim();
    const numeroControl = String(cuerpo.numero_control || "").trim();
    const correo = String(cuerpo.correo_institucional || "").trim().toLowerCase();
    const rol = String(cuerpo.rol || "").trim();
    const carrera = String(cuerpo.carrera_o_departamento || "").trim();

    if (!nombre || !apellidoPaterno || !numeroControl || !correo || !rol) {
      return error("Nombre, apellidos, matrícula, correo y rol son obligatorios.");
    }
    if (
      estado.usuarios.some(
        (usuario) =>
          String(usuario.correo_institucional || "").toLowerCase() === correo,
      )
    ) {
      return error("Ya existe un usuario con ese correo institucional.");
    }
    if (
      estado.usuarios.some(
        (usuario) => String(usuario.numero_control || "") === numeroControl,
      )
    ) {
      return error("Ya existe un usuario con ese número de control.");
    }

    const usuario = {
      id_usuario: siguienteConsecutivo("usuario"),
      nombre,
      apellido_paterno: apellidoPaterno,
      apellido_materno: apellidoMaterno || null,
      numero_control: numeroControl,
      correo_institucional: correo,
      rol,
      carrera_o_departamento: carrera || "Sin asignar",
      contrasena: numeroControl,
      tiene_multas_vigentes: false,
    };
    estado.usuarios.push(usuario);

    registrarLog({
      accion: "Creó usuario",
      detalle: `creó el perfil de ${nombre} ${apellidoPaterno}`,
      icono: "purple",
    });
    guardar();

    return json(
      {
        mensaje: "Usuario creado correctamente.",
        usuario: {
          ...serializarUsuario(usuario),
          contrasena_temporal: numeroControl,
        },
      },
      201,
    );
  });

  ruta("PUT", /^\/api\/usuarios\/(\d+)$/, ({ params, cuerpo }) => {
    const usuario = usuarioPorId(params[0]);
    if (!usuario) return noEncontrado("Usuario no encontrado.");

    const correo = String(cuerpo.correo_institucional || "")
      .trim()
      .toLowerCase();
    const numeroControl = String(cuerpo.numero_control || "").trim();

    if (
      estado.usuarios.some(
        (otro) =>
          Number(otro.id_usuario) !== Number(usuario.id_usuario) &&
          String(otro.correo_institucional || "").toLowerCase() === correo,
      )
    ) {
      return error("Ya existe otro usuario con ese correo institucional.");
    }
    if (
      estado.usuarios.some(
        (otro) =>
          Number(otro.id_usuario) !== Number(usuario.id_usuario) &&
          String(otro.numero_control || "") === numeroControl,
      )
    ) {
      return error("Ya existe otro usuario con ese número de control.");
    }

    Object.assign(usuario, {
      nombre: String(cuerpo.nombre || "").trim(),
      apellido_paterno: String(cuerpo.apellido_paterno || "").trim(),
      apellido_materno: String(cuerpo.apellido_materno || "").trim() || null,
      numero_control: numeroControl,
      correo_institucional: correo,
      rol: String(cuerpo.rol || usuario.rol).trim(),
      carrera_o_departamento:
        String(cuerpo.carrera_o_departamento || "").trim() || "Sin asignar",
    });

    registrarLog({
      accion: "Editó usuario",
      detalle: `actualizó el perfil de ${nombreUsuario(usuario)}`,
      icono: "green",
    });
    guardar();
    return json({
      mensaje: "Usuario actualizado correctamente.",
      usuario: serializarUsuario(usuario),
    });
  });

  ruta("PATCH", /^\/api\/usuarios\/(\d+)\/restablecer-contrasena$/, ({ params }) => {
    const usuario = usuarioPorId(params[0]);
    if (!usuario) return noEncontrado("Usuario no encontrado.");
    usuario.contrasena = usuario.numero_control;
    registrarLog({
      accion: "Restableció contraseña",
      detalle: `restableció la contraseña de ${nombreUsuario(usuario)}`,
      icono: "blue",
    });
    guardar();
    return json({
      mensaje: "Contraseña restablecida correctamente.",
      usuario: {
        id_usuario: usuario.id_usuario,
        nombre: usuario.nombre,
        apellido_paterno: usuario.apellido_paterno,
        numero_control: usuario.numero_control,
        contrasena_temporal: usuario.numero_control,
      },
    });
  });

  ruta("DELETE", /^\/api\/usuarios\/(\d+)$/, ({ params }) => {
    const usuario = usuarioPorId(params[0]);
    if (!usuario) return noEncontrado("Usuario no encontrado.");
    if (usuario.rol === "Administrador") {
      return error("No puedes eliminar una cuenta Administrador activa.", 409);
    }
    const sesion = usuarioSesion();
    if (sesion && Number(sesion.id_usuario) === Number(usuario.id_usuario)) {
      return error("No puedes eliminar tu propia cuenta.", 409);
    }

    estado.usuarios = estado.usuarios.filter(
      (item) => Number(item.id_usuario) !== Number(usuario.id_usuario),
    );
    estado.prestamos = estado.prestamos.filter(
      (prestamo) => Number(prestamo.id_usuario) !== Number(usuario.id_usuario),
    );
    estado.reservas = estado.reservas.filter(
      (reserva) => Number(reserva.id_usuario) !== Number(usuario.id_usuario),
    );
    estado.multas = estado.multas.filter(
      (multa) => Number(multa.id_usuario) !== Number(usuario.id_usuario),
    );

    registrarLog({
      accion: "Eliminó usuario",
      detalle: `eliminó el perfil de ${usuario.nombre} ${usuario.apellido_paterno}`,
      icono: "coral",
    });
    guardar();
    return json({ mensaje: "Usuario eliminado correctamente." });
  });

  // =====================================================================
  // PRÉSTAMOS
  // =====================================================================
  function diasPrestamo(rol, tipo) {
    const mapa = estado.config.diasPrestamo || {};
    return Number(mapa[rol]?.[tipo] ?? (tipo === "Laptop" ? 2 : 7));
  }

  function crearMultaParaPrestamo(prestamo, dias) {
    if (dias <= 0) return null;
    const existente = estado.multas.find(
      (multa) => Number(multa.id_prestamo) === Number(prestamo.id_prestamo),
    );
    if (existente) return existente;
    const multaDiaria = Number(estado.config.multa_diaria ?? 5);
    const multa = {
      id_multa: siguienteConsecutivo("multa"),
      id_prestamo: prestamo.id_prestamo,
      id_usuario: prestamo.id_usuario,
      dias_retraso: dias,
      monto: Number((dias * multaDiaria).toFixed(2)),
      estado: "Pendiente",
      fecha_hora_generada: hoyIso(),
      fecha_hora_pagada: null,
      id_transaccion_caja: null,
      folio: null,
      metodo_pago: null,
    };
    estado.multas.push(multa);
    const usuario = usuarioPorId(prestamo.id_usuario);
    if (usuario) usuario.tiene_multas_vigentes = true;
    return multa;
  }

  ruta("GET", /^\/api\/prestamos\/usuarios$/, () => {
    sincronizarMultasPendientes();
    return json(
      [...estado.usuarios]
        .sort((a, b) =>
          `${a.nombre} ${a.apellido_paterno}`.localeCompare(
            `${b.nombre} ${b.apellido_paterno}`,
            "es",
          ),
        )
        .map((usuario) => ({
          id: usuario.id_usuario,
          nombre: nombreUsuario(usuario),
          matricula: usuario.numero_control,
          rol: usuario.rol,
          carrera: usuario.carrera_o_departamento || "Sin carrera",
          bloqueado: Boolean(usuario.tiene_multas_vigentes),
          motivoBloqueo: usuario.tiene_multas_vigentes
            ? "El usuario tiene adeudos vigentes y no puede tomar préstamos."
            : null,
        })),
    );
  });

  ruta("GET", /^\/api\/prestamos\/recursos$/, () => {
    return json(
      estado.recursos
        .filter((recurso) => Number(recurso.id_estado_disponibilidad) === 1)
        .sort((a, b) => a.id_recurso - b.id_recurso)
        .map((recurso) => ({
          id: recurso.id_recurso,
          tipo: recurso.tipo_recurso,
          titulo: tituloRecurso(recurso),
          detalle:
            recurso.tipo_recurso === "Libro"
              ? recurso.autor
              : recurso.numero_serie,
          disponible: true,
        })),
    );
  });

  ruta("GET", /^\/api\/prestamos$/, ({ url }) => {
    const pagina = Math.max(parseInt(url.searchParams.get("page"), 10) || 1, 1);
    const limite = Math.min(
      Math.max(parseInt(url.searchParams.get("limit"), 10) || 8, 1),
      50,
    );
    const filtro = (url.searchParams.get("filtro") || "todos").toLowerCase();
    const busqueda = normalizar(url.searchParams.get("busqueda") || "");

    const items = estado.prestamos
      .filter(
        (prestamo) =>
          Number(prestamo.id_estado_prestamo) === 1 &&
          !prestamo.fecha_hora_entrega_real,
      )
      .map(serializarPrestamo)
      .filter((prestamo) =>
        filtro === "libros"
          ? prestamo.tipo === "Libro"
          : filtro === "laptops"
            ? prestamo.tipo === "Laptop"
            : true,
      )
      .filter((prestamo) =>
        busqueda
          ? normalizar(`${prestamo.usuario} ${prestamo.libroLaptop}`).includes(
              busqueda,
            )
          : true,
      )
      .sort((a, b) => Number(b.id) - Number(a.id));

    const total = items.length;
    const inicio = (pagina - 1) * limite;

    return json({
      items: items.slice(inicio, inicio + limite),
      pagina,
      limite,
      total,
      totalPaginas: Math.max(Math.ceil(total / limite), 1),
    });
  });

  ruta("POST", /^\/api\/prestamos$/, ({ cuerpo }) => {
    sincronizarMultasPendientes();
    const usuario = usuarioPorId(cuerpo.id_usuario);
    if (!usuario) return noEncontrado("El usuario seleccionado no existe.");
    if (usuario.tiene_multas_vigentes) {
      return error(
        "El usuario tiene adeudos vigentes y no puede solicitar préstamos.",
        409,
      );
    }

    const ids = Array.isArray(cuerpo.recursos) ? cuerpo.recursos : [];
    const idsUnicos = [...new Set(ids.map((id) => Number(id)))].filter(
      (id) => !Number.isNaN(id),
    );
    if (!idsUnicos.length) {
      return error("Selecciona al menos un recurso disponible.");
    }

    const creados = [];
    for (const idRecurso of idsUnicos) {
      const recurso = recursoPorId(idRecurso);
      if (!recurso) return error(`El recurso con id ${idRecurso} no existe.`);
      if (Number(recurso.id_estado_disponibilidad) !== 1) {
        return error(`El recurso "${tituloRecurso(recurso)}" ya no está disponible.`);
      }

      const reservaActiva = estado.reservas
        .filter(
          (reserva) =>
            Number(reserva.id_recurso) === idRecurso &&
            ["En espera", "Pendiente de recoger"].includes(
              reserva.estado_reserva,
            ),
        )
        .sort((a, b) => {
          const prioridadA = a.estado_reserva === "Pendiente de recoger" ? 0 : 1;
          const prioridadB = b.estado_reserva === "Pendiente de recoger" ? 0 : 1;
          if (prioridadA !== prioridadB) return prioridadA - prioridadB;
          return new Date(a.fecha_hora_solicitud) - new Date(b.fecha_hora_solicitud);
        })[0];

      if (reservaActiva && Number(reservaActiva.id_usuario) !== Number(usuario.id_usuario)) {
        return error(
          `El recurso "${tituloRecurso(recurso)}" está apartado para otro usuario.`,
          409,
        );
      }

      const dias = diasPrestamo(usuario.rol, recurso.tipo_recurso);
      const vencimiento = new Date();
      vencimiento.setDate(vencimiento.getDate() + dias);

      const prestamo = {
        id_prestamo: siguienteConsecutivo("prestamo"),
        id_usuario: usuario.id_usuario,
        id_recurso: idRecurso,
        fecha_hora_inicio: hoyIso(),
        fecha_hora_vencimiento: vencimiento.toISOString(),
        fecha_hora_entrega_real: null,
        renovaciones_aplicadas: 0,
        dias_retraso: 0,
        id_estado_prestamo: 1,
      };
      estado.prestamos.push(prestamo);
      recurso.id_estado_disponibilidad = 2;

      const reservaDelUsuario = estado.reservas.find(
        (reserva) =>
          Number(reserva.id_recurso) === idRecurso &&
          Number(reserva.id_usuario) === Number(usuario.id_usuario) &&
          ["En espera", "Pendiente de recoger"].includes(
            reserva.estado_reserva,
          ),
      );
      if (reservaDelUsuario) reservaDelUsuario.estado_reserva = "Completada";

      creados.push({
        id_prestamo: prestamo.id_prestamo,
        id_recurso: idRecurso,
        titulo: tituloRecurso(recurso),
        tipo: recurso.tipo_recurso,
        dias,
        fecha_vencimiento: prestamo.fecha_hora_vencimiento,
      });
    }

    registrarLog({
      accion: "Registró préstamo",
      detalle: `registró ${creados.length} préstamo(s) para ${nombreUsuario(usuario)}`,
      icono: "blue",
    });
    guardar();

    return json(
      {
        success: true,
        usuario: {
          id: usuario.id_usuario,
          nombre: nombreUsuario(usuario),
          matricula: usuario.numero_control,
        },
        prestamos: creados,
      },
      201,
    );
  });

  ruta("PATCH", /^\/api\/prestamos\/(\d+)\/devolver$/, ({ params, cuerpo }) => {
    const prestamo = prestamoPorId(params[0]);
    if (!prestamo) return noEncontrado("Préstamo no encontrado.");
    if (
      prestamo.fecha_hora_entrega_real ||
      Number(prestamo.id_estado_prestamo) !== 1
    ) {
      return error("Este préstamo ya fue cerrado.", 409);
    }

    const dias = diasDeRetraso(prestamo.fecha_hora_vencimiento);
    prestamo.fecha_hora_entrega_real = hoyIso();
    prestamo.dias_retraso = dias;
    prestamo.id_estado_prestamo = 2;

    const recurso = recursoPorId(prestamo.id_recurso);
    if (recurso) {
      const estadoDestino =
        cuerpo.estado_recurso === "Requiere mantenimiento" ||
        cuerpo.estado_recurso === "Dañado"
          ? 3
          : 1;
      recurso.id_estado_disponibilidad = estadoDestino;

      if (estadoDestino === 3) {
        estado.bajas.unshift({
          id_baja: siguienteConsecutivo("baja"),
          id_recurso: recurso.id_recurso,
          tipo_recurso: recurso.tipo_recurso,
          motivo: "Dañado",
          valor_reposicion: 0,
          notas: `Devuelto con estado: ${cuerpo.estado_recurso}.`,
          fecha_hora_baja: hoyIso(),
        });
      }
    }

    if (dias > 0) crearMultaParaPrestamo(prestamo, dias);

    registrarLog({
      accion: "Registró devolución",
      detalle: `registró la devolución de "${recurso ? tituloRecurso(recurso) : "recurso"}"`,
      icono: dias > 0 ? "coral" : "green",
    });
    sincronizarMultasPendientes();
    guardar();

    return json({
      mensaje: "Devolución registrada correctamente.",
      prestamo,
      dias_retraso: dias,
    });
  });

  ruta("PATCH", /^\/api\/prestamos\/(\d+)\/renovar$/, ({ params, cuerpo }) => {
    const prestamo = prestamoPorId(params[0]);
    if (!prestamo) return noEncontrado("Préstamo no encontrado.");
    if (
      prestamo.fecha_hora_entrega_real ||
      Number(prestamo.id_estado_prestamo) !== 1
    ) {
      return error("Solo se pueden renovar préstamos activos.", 409);
    }

    const usuario = usuarioPorId(prestamo.id_usuario);
    if (usuario?.tiene_multas_vigentes) {
      return error("No se puede renovar: el usuario tiene multas vigentes.", 409);
    }
    const reservaPendiente = estado.reservas.some(
      (reserva) =>
        Number(reserva.id_recurso) === Number(prestamo.id_recurso) &&
        ["En espera", "Pendiente de recoger"].includes(reserva.estado_reserva),
    );
    if (reservaPendiente) {
      return error("No se puede renovar: el recurso tiene una reserva pendiente.", 409);
    }

    const dias = Math.min(
      Math.max(parseInt(cuerpo.dias, 10) || 7, 1),
      30,
    );
    const vencimiento = new Date(prestamo.fecha_hora_vencimiento);
    vencimiento.setDate(vencimiento.getDate() + dias);
    prestamo.fecha_hora_vencimiento = vencimiento.toISOString();
    prestamo.renovaciones_aplicadas =
      Number(prestamo.renovaciones_aplicadas || 0) + 1;

    const recurso = recursoPorId(prestamo.id_recurso);
    registrarLog({
      accion: "Renovó préstamo",
      detalle: `renovó "${recurso ? tituloRecurso(recurso) : "recurso"}" por ${dias} día(s)`,
      icono: "purple",
    });
    guardar();

    return json({ mensaje: "Préstamo renovado correctamente.", prestamo });
  });

  // =====================================================================
  // RESERVAS
  // =====================================================================
  function reservasActivas() {
    return estado.reservas.filter((reserva) =>
      ["En espera", "Pendiente de recoger"].includes(reserva.estado_reserva),
    );
  }

  ruta("GET", /^\/api\/reservas\/resumen$/, () => {
    const ahora = Date.now();
    const activas = reservasActivas();
    return json({
      activas: activas.length,
      listas: activas.filter(
        (reserva) =>
          reserva.estado_reserva === "Pendiente de recoger" &&
          new Date(reserva.fecha_hora_expiracion_reserva).getTime() >= ahora,
      ).length,
      enEspera: activas.filter(
        (reserva) => reserva.estado_reserva === "En espera",
      ).length,
      vencidas: estado.reservas.filter(
        (reserva) =>
          reserva.estado_reserva === "Vencida" ||
          (reserva.estado_reserva === "Pendiente de recoger" &&
            new Date(reserva.fecha_hora_expiracion_reserva).getTime() < ahora),
      ).length,
    });
  });

  ruta("GET", /^\/api\/reservas\/lista-espera$/, ({ url }) => {
    const limite = Math.min(
      Math.max(parseInt(url.searchParams.get("limite"), 10) || 5, 1),
      20,
    );
    const grupos = new Map();

    reservasActivas()
      .sort(
        (a, b) =>
          new Date(a.fecha_hora_solicitud) - new Date(b.fecha_hora_solicitud),
      )
      .forEach((reserva) => {
        const recurso = recursoPorId(reserva.id_recurso);
        if (!recurso) return;
        const clave = recurso.id_recurso;
        if (!grupos.has(clave)) {
          grupos.set(clave, {
            id_recurso: recurso.id_recurso,
            titulo: tituloRecurso(recurso),
            tipo_recurso: recurso.tipo_recurso,
            cola: [],
          });
        }
        const usuario = usuarioPorId(reserva.id_usuario);
        grupos.get(clave).cola.push({
          id_reserva: reserva.id_reserva,
          usuario_nombre: usuario ? nombreUsuario(usuario) : "Usuario",
          estado_reserva: reserva.estado_reserva,
          fecha_hora_solicitud: reserva.fecha_hora_solicitud,
        });
      });

    return json(
      [...grupos.values()]
        .sort((a, b) => b.cola.length - a.cola.length)
        .slice(0, limite),
    );
  });

  ruta("GET", /^\/api\/reservas$/, ({ url }) => {
    const pagina = Math.max(parseInt(url.searchParams.get("pagina"), 10) || 1, 1);
    const limite = Math.min(
      Math.max(parseInt(url.searchParams.get("limite"), 10) || 5, 1),
      50,
    );
    const filtro = (url.searchParams.get("filtro") || "todas").toLowerCase();
    const busqueda = normalizar(url.searchParams.get("busqueda") || "");

    const items = estado.reservas
      .map(serializarReserva)
      .filter((reserva) => {
        if (filtro === "activas") {
          return ["En espera", "Pendiente de recoger"].includes(
            reserva.estado_visual,
          );
        }
        if (filtro === "espera") return reserva.estado_visual === "En espera";
        if (filtro === "listas") {
          return reserva.estado_visual === "Pendiente de recoger";
        }
        if (filtro === "recogidas") return reserva.estado_visual === "Completada";
        if (filtro === "canceladas") return reserva.estado_visual === "Cancelada";
        if (filtro === "vencidas") return reserva.estado_visual === "Vencida";
        return true;
      })
      .filter((reserva) =>
        busqueda
          ? normalizar(
              `${reserva.usuario_nombre} ${reserva.recurso_titulo} ${reserva.numero_control || ""}`,
            ).includes(busqueda)
          : true,
      )
      .sort(
        (a, b) =>
          new Date(b.fecha_hora_solicitud) -
          new Date(a.fecha_hora_solicitud),
      );

    const total = items.length;
    const inicio = (pagina - 1) * limite;

    return json({
      items: items.slice(inicio, inicio + limite),
      total,
      pagina,
      limite,
      totalPaginas: Math.max(Math.ceil(total / limite), 1),
    });
  });

  ruta("POST", /^\/api\/reservas$/, ({ cuerpo }) => {
    sincronizarMultasPendientes();
    const usuario = usuarioPorId(cuerpo.id_usuario);
    if (!usuario) return noEncontrado("Usuario no encontrado.");
    if (usuario.tiene_multas_vigentes) {
      return error(
        "Este usuario está bloqueado por multas pendientes y no puede generar nuevas reservas.",
        409,
      );
    }

    const recurso = recursoPorId(cuerpo.id_recurso);
    if (!recurso) return noEncontrado("Recurso no encontrado.");
    if (Number(recurso.id_estado_disponibilidad) === 3) {
      return error("El recurso está dado de baja y no puede reservarse.");
    }

    const duplicada = estado.reservas.some(
      (reserva) =>
        Number(reserva.id_usuario) === Number(usuario.id_usuario) &&
        Number(reserva.id_recurso) === Number(recurso.id_recurso) &&
        ["En espera", "Pendiente de recoger"].includes(reserva.estado_reserva),
    );
    if (duplicada) {
      return error("Este usuario ya tiene una reserva activa para este recurso.", 409);
    }

    const disponibleAhora = estadoDisponibilidad(recurso) === "Disponible";
    const expiracion = new Date();
    expiracion.setDate(expiracion.getDate() + (disponibleAhora ? 3 : 90));

    const reserva = {
      id_reserva: siguienteConsecutivo("reserva"),
      id_usuario: usuario.id_usuario,
      id_recurso: recurso.id_recurso,
      fecha_hora_solicitud: hoyIso(),
      fecha_hora_expiracion_reserva: expiracion.toISOString(),
      estado_reserva: disponibleAhora ? "Pendiente de recoger" : "En espera",
    };
    estado.reservas.push(reserva);

    registrarLog({
      accion: disponibleAhora
        ? "Creó reserva (lista para recoger)"
        : "Creó reserva (lista de espera)",
      detalle: `reservó "${tituloRecurso(recurso)}" para ${nombreUsuario(usuario)}`,
      icono: "purple",
    });
    guardar();

    return json(
      {
        ...reserva,
        titulo: tituloRecurso(recurso),
        disponibleAhora,
        mensaje: disponibleAhora
          ? `Reserva creada. "${tituloRecurso(recurso)}" está listo para recoger.`
          : `Reserva creada. "${tituloRecurso(recurso)}" se asignará cuando esté disponible.`,
      },
      201,
    );
  });

  function crearPrestamoDesdeReserva(reserva, recurso, usuario) {
    const dias = diasPrestamo(usuario.rol, recurso.tipo_recurso);
    const vencimiento = new Date();
    vencimiento.setDate(vencimiento.getDate() + dias);
    const prestamo = {
      id_prestamo: siguienteConsecutivo("prestamo"),
      id_usuario: usuario.id_usuario,
      id_recurso: recurso.id_recurso,
      fecha_hora_inicio: hoyIso(),
      fecha_hora_vencimiento: vencimiento.toISOString(),
      fecha_hora_entrega_real: null,
      renovaciones_aplicadas: 0,
      dias_retraso: 0,
      id_estado_prestamo: 1,
    };
    estado.prestamos.push(prestamo);
    recurso.id_estado_disponibilidad = 2;
    reserva.estado_reserva = "Completada";
    return prestamo;
  }

  ruta("PATCH", /^\/api\/reservas\/(\d+)\/recoger$/, ({ params }) => {
    const reserva = estado.reservas.find(
      (item) => Number(item.id_reserva) === Number(params[0]),
    );
    if (!reserva) return noEncontrado("Reserva no encontrada.");
    if (
      reserva.estado_reserva !== "Pendiente de recoger" ||
      new Date(reserva.fecha_hora_expiracion_reserva).getTime() < Date.now()
    ) {
      return error(
        "La reserva no existe, ya fue recogida o no está vigente para recoger.",
        409,
      );
    }

    const recurso = recursoPorId(reserva.id_recurso);
    const usuario = usuarioPorId(reserva.id_usuario);
    if (!recurso || !usuario) return noEncontrado("Reserva inconsistente.");

    const prestamo = crearPrestamoDesdeReserva(reserva, recurso, usuario);
    registrarLog({
      accion: "Confirmó recogida",
      detalle: `confirmó la recogida de "${tituloRecurso(recurso)}" para ${nombreUsuario(usuario)}`,
      icono: "blue",
    });
    guardar();

    return json({
      ...serializarReserva(reserva),
      prestamo: { id_prestamo: prestamo.id_prestamo },
    });
  });

  ruta("PATCH", /^\/api\/reservas\/(\d+)\/cancelar$/, ({ params }) => {
    const reserva = estado.reservas.find(
      (item) => Number(item.id_reserva) === Number(params[0]),
    );
    if (!reserva) return noEncontrado("Reserva no encontrada.");
    if (!["En espera", "Pendiente de recoger"].includes(reserva.estado_reserva)) {
      return error("La reserva ya no está activa.", 409);
    }

    reserva.estado_reserva = "Cancelada";

    const recurso = recursoPorId(reserva.id_recurso);
    let promovido = null;

    if (recurso && Number(recurso.id_estado_disponibilidad) === 1) {
      const siguiente = estado.reservas
        .filter(
          (item) =>
            Number(item.id_recurso) === Number(reserva.id_recurso) &&
            item.estado_reserva === "En espera",
        )
        .sort(
          (a, b) =>
            new Date(a.fecha_hora_solicitud) -
            new Date(b.fecha_hora_solicitud),
        )[0];

      if (siguiente) {
        siguiente.estado_reserva = "Pendiente de recoger";
        const expiracion = new Date();
        expiracion.setDate(expiracion.getDate() + 3);
        siguiente.fecha_hora_expiracion_reserva = expiracion.toISOString();
        const usuarioSiguiente = usuarioPorId(siguiente.id_usuario);
        promovido = {
          id_reserva: siguiente.id_reserva,
          usuario_nombre: usuarioSiguiente
            ? nombreUsuario(usuarioSiguiente)
            : "Usuario",
          titulo: tituloRecurso(recurso),
        };
      }
    }

    registrarLog({
      accion: "Canceló reserva",
      detalle: `canceló una reserva de "${recurso ? tituloRecurso(recurso) : "recurso"}"`,
      icono: "coral",
    });
    guardar();

    return json({ cancelada: true, promovido });
  });

  ruta("PATCH", /^\/api\/reservas\/(\d+)\/notificar$/, ({ params }) => {
    const reserva = estado.reservas.find(
      (item) => Number(item.id_reserva) === Number(params[0]),
    );
    if (!reserva) return noEncontrado("Reserva no encontrada.");
    if (!["En espera", "Pendiente de recoger"].includes(reserva.estado_reserva)) {
      return error("La reserva ya no está activa.", 409);
    }

    const expiracion = new Date();
    expiracion.setDate(expiracion.getDate() + 3);
    reserva.fecha_hora_expiracion_reserva = expiracion.toISOString();
    if (reserva.estado_reserva === "En espera") {
      reserva.estado_reserva = "Pendiente de recoger";
    }

    const recurso = recursoPorId(reserva.id_recurso);
    const usuario = usuarioPorId(reserva.id_usuario);
    registrarLog({
      accion: "Notificó disponibilidad",
      detalle: `notificó a ${usuario ? nombreUsuario(usuario) : "usuario"} que "${recurso ? tituloRecurso(recurso) : "recurso"}" ya está disponible`,
      icono: "blue",
    });
    guardar();

    return json({
      ...serializarReserva(reserva),
      usuario_nombre: usuario ? nombreUsuario(usuario) : "Usuario",
      titulo: recurso ? tituloRecurso(recurso) : "Recurso",
    });
  });

  // =====================================================================
  // MULTAS
  // =====================================================================
  ruta("GET", /^\/api\/multas\/resumen$/, () => {
    sincronizarMultasPendientes();
    const ahora = new Date();
    const mes = ahora.getMonth();
    const anio = ahora.getFullYear();
    const hoy = ahora.toDateString();

    return json({
      pendientes: Number(
        estado.multas
          .filter((multa) => multa.estado === "Pendiente")
          .reduce((total, multa) => total + Number(multa.monto || 0), 0)
          .toFixed(2),
      ),
      pagadasMes: Number(
        estado.multas
          .filter((multa) => {
            if (multa.estado !== "Pagada" || !multa.fecha_hora_pagada) return false;
            const fecha = new Date(multa.fecha_hora_pagada);
            return fecha.getMonth() === mes && fecha.getFullYear() === anio;
          })
          .reduce((total, multa) => total + Number(multa.monto || 0), 0)
          .toFixed(2),
      ),
      bloqueados: estado.usuarios.filter(
        (usuario) => usuario.tiene_multas_vigentes,
      ).length,
      generadasHoy: estado.multas.filter(
        (multa) => new Date(multa.fecha_hora_generada).toDateString() === hoy,
      ).length,
    });
  });

  ruta("GET", /^\/api\/multas\/bloqueados$/, ({ url }) => {
    sincronizarMultasPendientes();
    const limite = Math.min(
      Math.max(parseInt(url.searchParams.get("limite"), 10) || 6, 1),
      20,
    );

    return json(
      estado.usuarios
        .filter((usuario) => usuario.tiene_multas_vigentes)
        .map((usuario) => {
          const pendientes = estado.multas.filter(
            (multa) =>
              Number(multa.id_usuario) === Number(usuario.id_usuario) &&
              multa.estado === "Pendiente",
          );
          return {
            id_usuario: usuario.id_usuario,
            nombre: nombreUsuario(usuario),
            multas_pendientes: pendientes.length,
            peor_retraso: pendientes.reduce(
              (maximo, multa) => Math.max(maximo, Number(multa.dias_retraso || 0)),
              0,
            ),
            monto_total: Number(
              pendientes
                .reduce((total, multa) => total + Number(multa.monto || 0), 0)
                .toFixed(2),
            ),
          };
        })
        .filter((usuario) => usuario.multas_pendientes > 0)
        .sort((a, b) => b.monto_total - a.monto_total)
        .slice(0, limite),
    );
  });

  ruta("GET", /^\/api\/multas$/, ({ url }) => {
    sincronizarMultasPendientes();
    const pagina = Math.max(parseInt(url.searchParams.get("pagina"), 10) || 1, 1);
    const limite = Math.min(
      Math.max(parseInt(url.searchParams.get("limite"), 10) || 6, 1),
      50,
    );
    const filtro = (url.searchParams.get("filtro") || "todas").toLowerCase();
    const usuario = normalizar(url.searchParams.get("usuario") || "");
    const recurso = normalizar(url.searchParams.get("recurso") || "");

    const items = estado.multas
      .map(serializarMulta)
      .filter((multa) => {
        if (filtro === "pendientes") return multa.estado_visual === "Pendiente";
        if (filtro === "pagadas") return multa.estado_visual === "Pagada";
        if (filtro === "vencidas") return multa.estado_visual === "Vencida";
        return true;
      })
      .filter((multa) =>
        usuario ? normalizar(multa.usuario_nombre).includes(usuario) : true,
      )
      .filter((multa) =>
        recurso ? normalizar(multa.recurso_titulo).includes(recurso) : true,
      )
      .sort(
        (a, b) =>
          new Date(b.fecha_hora_generada) - new Date(a.fecha_hora_generada),
      );

    const total = items.length;
    const inicio = (pagina - 1) * limite;

    return json({
      items: items.slice(inicio, inicio + limite),
      total,
      pagina,
      limite,
      totalPaginas: Math.max(Math.ceil(total / limite), 1),
    });
  });

  ruta("PATCH", /^\/api\/multas\/(\d+)\/pagar$/, ({ params, cuerpo }) => {
    const multa = estado.multas.find(
      (item) => Number(item.id_multa) === Number(params[0]),
    );
    if (!multa) return noEncontrado("Multa no encontrada.");
    if (multa.estado === "Pagada") {
      return error("Esta multa ya fue pagada.", 409);
    }

    const usuario = usuarioPorId(multa.id_usuario);
    const prestamo = prestamoPorId(multa.id_prestamo);
    const recurso = prestamo ? recursoPorId(prestamo.id_recurso) : null;
    const persona = usuario ? nombreUsuario(usuario) : "Usuario";
    const metodo = cuerpo.metodo_pago || "Efectivo";
    const sesion = usuarioSesion();

    const transaccion = registrarTransaccionInterna({
      id_usuario: multa.id_usuario,
      persona,
      concepto: "Multa",
      concepto_detalle: `Retraso: ${recurso ? tituloRecurso(recurso) : "recurso"}`,
      tipo_pago: "Ingreso",
      metodo_pago: metodo,
      monto: multa.monto,
      cajero: sesion ? nombreUsuario(sesion) : "Sistema",
    });

    multa.estado = "Pagada";
    multa.fecha_hora_pagada = transaccion.fecha_hora;
    multa.id_transaccion_caja = transaccion.id_transaccion;
    multa.folio = transaccion.folio;
    multa.metodo_pago = metodo;

    if (usuario) {
      usuario.tiene_multas_vigentes = estado.multas.some(
        (item) =>
          Number(item.id_usuario) === Number(usuario.id_usuario) &&
          item.estado === "Pendiente",
      );
    }

    registrarLog({
      accion: "Registró pago de multa",
      detalle: `registró el pago de una multa de $${Number(multa.monto).toFixed(2)} de ${persona}`,
      icono: "green",
    });
    guardar();

    return json({
      mensaje: "Multa pagada correctamente.",
      comprobante: {
        folio: transaccion.folio,
        usuario: persona,
        concepto: `Retraso: ${recurso ? tituloRecurso(recurso) : "recurso"}`,
        monto: Number(multa.monto),
        metodo_pago: metodo,
        fecha: transaccion.fecha_hora,
      },
    });
  });

  // =====================================================================
  // CAJA
  // =====================================================================
  ruta("GET", /^\/api\/caja\/turno-actual$/, () => {
    const turno = turnoAbierto();
    if (!turno) return json({ abierto: false });
    const resumen = resumenTurno(turno);
    return json({
      abierto: true,
      turno: {
        id_turno: turno.id_turno,
        cajero: turno.cajero,
        fondo_inicial: Number(turno.fondo_inicial || 0),
        notas_apertura: turno.notas_apertura,
        fecha_hora_apertura: turno.fecha_hora_apertura,
      },
      resumen: {
        fondo_inicial: resumen.fondo_inicial,
        ingresos: resumen.ingresos,
        egresos: resumen.egresos,
        efectivo_esperado: resumen.efectivo_esperado,
      },
    });
  });

  ruta("POST", /^\/api\/caja\/abrir$/, ({ cuerpo }) => {
    if (turnoAbierto()) {
      return error("Ya existe una caja abierta. Ciérrala antes de abrir otra.", 409);
    }

    const turno = {
      id_turno: siguienteConsecutivo("turno"),
      cajero: String(cuerpo.cajero || "Sin asignar").trim(),
      fondo_inicial: Number(Number(cuerpo.fondo_inicial || 0).toFixed(2)),
      notas_apertura: cuerpo.notas_apertura || null,
      estado: "Abierto",
      fecha_hora_apertura: hoyIso(),
      efectivo_contado: null,
      diferencia: null,
      notas_cierre: null,
      fecha_hora_cierre: null,
    };
    estado.turnos.push(turno);
    registrarLog({
      accion: "Abrió caja",
      detalle: `abrió la caja con un fondo inicial de $${turno.fondo_inicial.toFixed(2)}`,
      icono: "green",
    });
    guardar();
    return json({ mensaje: "Caja abierta correctamente.", turno }, 201);
  });

  ruta("POST", /^\/api\/caja\/cerrar$/, ({ cuerpo }) => {
    const turno = turnoAbierto();
    if (!turno) return error("No hay una caja abierta para cerrar.", 409);

    const resumen = resumenTurno(turno);
    const contado = Number(Number(cuerpo.efectivo_contado || 0).toFixed(2));
    turno.estado = "Cerrado";
    turno.fecha_hora_cierre = hoyIso();
    turno.efectivo_contado = contado;
    turno.diferencia = Number((contado - resumen.efectivo_esperado).toFixed(2));
    turno.notas_cierre = cuerpo.notas_cierre || null;

    registrarLog({
      accion: "Cerró caja",
      detalle: `cerró la caja con una diferencia de $${turno.diferencia.toFixed(2)}`,
      icono: "coral",
    });
    guardar();

    return json({
      mensaje: "Caja cerrada correctamente.",
      turno,
      resumen: {
        fondo_inicial: resumen.fondo_inicial,
        ingresos: resumen.ingresos,
        egresos: resumen.egresos,
        efectivo_esperado: resumen.efectivo_esperado,
        efectivo_contado: contado,
        diferencia: turno.diferencia,
      },
    });
  });

  ruta("GET", /^\/api\/caja\/transacciones$/, ({ url }) => {
    const pagina = Math.max(parseInt(url.searchParams.get("pagina"), 10) || 1, 1);
    const limite = Math.min(
      Math.max(parseInt(url.searchParams.get("limite"), 10) || 8, 1),
      50,
    );
    const busqueda = normalizar(url.searchParams.get("busqueda") || "");
    const tipoPago = url.searchParams.get("tipo_pago") || "";

    const items = [...estado.transacciones]
      .filter((transaccion) => (tipoPago ? transaccion.tipo_pago === tipoPago : true))
      .filter((transaccion) =>
        busqueda
          ? normalizar(
              `${transaccion.persona} ${transaccion.folio || ""} ${transaccion.concepto_detalle || ""}`,
            ).includes(busqueda)
          : true,
      )
      .sort((a, b) => new Date(b.fecha_hora) - new Date(a.fecha_hora))
      .map((transaccion) => ({
        id_transaccion: transaccion.id_transaccion,
        folio: transaccion.folio,
        persona: transaccion.persona,
        concepto: transaccion.concepto,
        concepto_detalle: transaccion.concepto_detalle,
        tipo_pago: transaccion.tipo_pago,
        monto: Number(transaccion.monto || 0),
        fecha_hora: transaccion.fecha_hora,
        metodo_pago: transaccion.metodo_pago,
      }));

    const total = items.length;
    const inicio = (pagina - 1) * limite;

    return json({
      items: items.slice(inicio, inicio + limite),
      pagina,
      limite,
      total,
      totalPaginas: Math.max(Math.ceil(total / limite), 1),
    });
  });

  ruta("POST", /^\/api\/caja\/transacciones$/, ({ cuerpo }) => {
    const monto = Number(cuerpo.monto);
    const persona = String(cuerpo.persona || "").trim();
    if (!persona || !Number.isFinite(monto) || monto <= 0) {
      return error("Completa persona/proveedor y un monto válido.");
    }

    const turno = obtenerOCrearTurno(cuerpo.cajero || "Sistema");
    const transaccion = registrarTransaccionInterna({
      id_usuario: cuerpo.id_usuario || null,
      persona,
      concepto: cuerpo.concepto || "Otro",
      concepto_detalle: cuerpo.concepto_detalle || null,
      tipo_pago: cuerpo.tipo_pago === "Egreso" ? "Egreso" : "Ingreso",
      metodo_pago: cuerpo.metodo_pago || "Efectivo",
      monto,
      notas: cuerpo.notas || null,
      cajero: turno.cajero,
    });

    registrarLog({
      accion: "Registró transacción",
      detalle: `registró un ${transaccion.tipo_pago.toLowerCase()} de $${transaccion.monto.toFixed(2)} (${transaccion.concepto})`,
      icono: transaccion.tipo_pago === "Ingreso" ? "green" : "coral",
    });
    guardar();

    return json(
      { mensaje: "Transacción registrada correctamente.", transaccion },
      201,
    );
  });

  ruta("GET", /^\/api\/caja\/personas$/, ({ url }) => {
    const busqueda = normalizar(url.searchParams.get("q") || "");
    const limite = Math.min(
      Math.max(parseInt(url.searchParams.get("limite"), 10) || 8, 1),
      30,
    );
    if (busqueda.length < 2) return json([]);

    return json(
      estado.usuarios
        .filter((usuario) =>
          normalizar(
            `${nombreUsuario(usuario)} ${usuario.numero_control || ""} ${usuario.carrera_o_departamento || ""}`,
          ).includes(busqueda),
        )
        .slice(0, limite)
        .map((usuario) => ({
          id_usuario: usuario.id_usuario,
          nombre: nombreUsuario(usuario),
          numero_control: usuario.numero_control,
          tipo: usuario.rol,
        })),
    );
  });

  ruta("GET", /^\/api\/caja\/ingresos-por-concepto$/, ({ url }) => {
    const turno = turnoAbierto();
    const idTurno = Number(url.searchParams.get("id_turno") || turno?.id_turno || 0);
    const movimientos = estado.transacciones.filter(
      (transaccion) =>
        Number(transaccion.id_turno) === idTurno &&
        transaccion.tipo_pago === "Ingreso",
    );

    const sumar = (conceptos) =>
      Number(
        movimientos
          .filter((transaccion) => conceptos.includes(transaccion.concepto))
          .reduce((total, transaccion) => total + Number(transaccion.monto || 0), 0)
          .toFixed(2),
      );

    const multas = sumar(["Multa"]);
    const impresiones = sumar(["Impresion"]);
    const otros = sumar(["Gasto", "Otro"]);

    return json({
      multas,
      impresiones,
      otros,
      total: Number((multas + impresiones + otros).toFixed(2)),
    });
  });

  // =====================================================================
  // IMPRESIONES
  // =====================================================================
  ruta("GET", /^\/api\/impresiones\/usuarios$/, ({ url }) => {
    const busqueda = normalizar(url.searchParams.get("q") || "");
    const limite = Math.min(
      Math.max(parseInt(url.searchParams.get("limit"), 10) || 20, 1),
      50,
    );

    return json(
      estado.usuarios
        .filter((usuario) =>
          busqueda
            ? normalizar(
                `${nombreUsuario(usuario)} ${usuario.numero_control || ""} ${usuario.correo_institucional || ""}`,
              ).includes(busqueda)
            : true,
        )
        .sort((a, b) => nombreUsuario(a).localeCompare(nombreUsuario(b), "es"))
        .slice(0, limite)
        .map((usuario) => ({
          id_usuario: usuario.id_usuario,
          nombre: nombreUsuario(usuario),
          numero_control: usuario.numero_control,
          carrera_o_departamento: usuario.carrera_o_departamento,
          rol: usuario.rol,
        })),
    );
  });

  ruta("GET", /^\/api\/impresiones\/resumen$/, () => {
    return json({
      total: estado.impresiones.length,
      pendientes: estado.impresiones.filter(
        (impresion) => !impresion.fecha_hora_impresion,
      ).length,
      pagadas: estado.impresiones.filter(
        (impresion) => impresion.fecha_hora_impresion,
      ).length,
      ingresos: Number(
        estado.impresiones
          .reduce((total, impresion) => total + Number(impresion.costo_total || 0), 0)
          .toFixed(2),
      ),
      hojasTotales: estado.impresiones.reduce(
        (total, impresion) => total + Number(impresion.cantidad_hojas || 0),
        0,
      ),
    });
  });

  ruta("POST", /^\/api\/impresiones\/calcular$/, ({ cuerpo }) => {
    const tipo = String(cuerpo.tipo || "BN").toUpperCase();
    const hojas = Math.max(parseInt(cuerpo.hojas, 10) || 0, 0);
    const copias = Math.max(parseInt(cuerpo.copias, 10) || 1, 1);
    const tarifaBn = Number(cuerpo.tarifaBn ?? estado.config.costo_hoja_bn ?? 0.5);
    const tarifaColor = Number(
      cuerpo.tarifaColor ?? estado.config.costo_hoja_color ?? 2,
    );
    const tarifa = tipo === "COLOR" ? tarifaColor : tarifaBn;
    return json({
      precio: Number((hojas * copias * tarifa).toFixed(2)),
      tarifa,
      hojas,
      copias,
      tipo: tipo === "COLOR" ? "Color" : "Blanco y negro",
    });
  });

  ruta("POST", /^\/api\/impresiones$/, ({ cuerpo }) => {
    const usuario = usuarioPorId(cuerpo.idUsuario);
    if (!usuario) return error("Selecciona un usuario válido.");
    const hojas = Math.max(parseInt(cuerpo.hojas, 10) || 0, 0);
    const copias = Math.max(parseInt(cuerpo.copias, 10) || 1, 1);
    if (!hojas) return error("Indica la cantidad de hojas.");

    const impresion = {
      id_impresion: siguienteConsecutivo("impresion"),
      id_usuario: usuario.id_usuario,
      fecha_hora_inicio: hoyIso(),
      cantidad_hojas: hojas,
      tipo_impresion:
        String(cuerpo.tipo || "BN").toUpperCase() === "COLOR" ? "Color" : "Blanco y negro",
      costo_total: Number(Number(cuerpo.costoTotal || 0).toFixed(2)),
      fecha_hora_impresion: null,
      nombre_documento: String(cuerpo.documento || "Documento").trim(),
      copias,
      id_transaccion_caja: null,
      folio: null,
      metodo_pago: null,
    };
    estado.impresiones.push(impresion);

    registrarLog({
      accion: "Registró impresión",
      detalle: `registró una impresión de ${hojas} hoja(s) para ${nombreUsuario(usuario)}`,
      icono: "blue",
    });
    guardar();

    return json(
      {
        mensaje: "Impresión registrada correctamente.",
        impresion: serializarImpresion(impresion),
      },
      201,
    );
  });

  ruta("PATCH", /^\/api\/impresiones\/(\d+)$/, ({ params, cuerpo }) => {
    const impresion = estado.impresiones.find(
      (item) => Number(item.id_impresion) === Number(params[0]),
    );
    if (!impresion) return noEncontrado("Impresión no encontrada.");

    if (cuerpo.estado !== "Pagada") {
      impresion.fecha_hora_impresion = null;
      impresion.id_transaccion_caja = null;
      impresion.folio = null;
      impresion.metodo_pago = null;
      guardar();
      return json({ mensaje: "Impresión marcada como pendiente." });
    }

    if (impresion.fecha_hora_impresion && impresion.id_transaccion_caja) {
      return json({
        mensaje: "La impresión ya estaba pagada.",
        folio: impresion.folio,
      });
    }

    const usuario = usuarioPorId(impresion.id_usuario);
    const sesion = usuarioSesion();
    const metodo = cuerpo.metodo_pago || "Efectivo";
    const transaccion = registrarTransaccionInterna({
      id_usuario: impresion.id_usuario,
      persona: usuario ? nombreUsuario(usuario) : "Público general",
      concepto: "Impresion",
      concepto_detalle: impresion.nombre_documento,
      tipo_pago: "Ingreso",
      metodo_pago: metodo,
      monto: impresion.costo_total,
      cajero: sesion ? nombreUsuario(sesion) : "Sistema",
    });

    impresion.fecha_hora_impresion = transaccion.fecha_hora;
    impresion.id_transaccion_caja = transaccion.id_transaccion;
    impresion.folio = transaccion.folio;
    impresion.metodo_pago = metodo;

    registrarLog({
      accion: "Cobró impresión",
      detalle: `cobró una impresión de $${Number(impresion.costo_total).toFixed(2)}`,
      icono: "green",
    });
    guardar();

    return json({
      mensaje: "Impresión cobrada correctamente.",
      folio: transaccion.folio,
      impresion: serializarImpresion(impresion),
    });
  });

  ruta("DELETE", /^\/api\/impresiones\/(\d+)$/, ({ params }) => {
    const impresion = estado.impresiones.find(
      (item) => Number(item.id_impresion) === Number(params[0]),
    );
    if (!impresion) return noEncontrado("Impresión no encontrada.");
    estado.impresiones = estado.impresiones.filter(
      (item) => Number(item.id_impresion) !== Number(params[0]),
    );
    guardar();
    return json({ mensaje: "Impresión eliminada correctamente." });
  });

  ruta("GET", /^\/api\/impresiones$/, ({ url }) => {
    const pagina = Math.max(parseInt(url.searchParams.get("page"), 10) || 1, 1);
    const limite = Math.min(
      Math.max(parseInt(url.searchParams.get("limit"), 10) || 3, 1),
      50,
    );
    const busqueda = normalizar(url.searchParams.get("search") || "");
    const estadoFiltro = (url.searchParams.get("estado") || "todos").toLowerCase();

    const items = estado.impresiones
      .filter((impresion) => {
        if (estadoFiltro === "pendientes") return !impresion.fecha_hora_impresion;
        if (estadoFiltro === "pagadas") return Boolean(impresion.fecha_hora_impresion);
        return true;
      })
      .map(serializarImpresion)
      .filter((impresion) =>
        busqueda
          ? normalizar(`${impresion.usuario} ${impresion.documento}`).includes(busqueda)
          : true,
      )
      .sort(
        (a, b) =>
          new Date(estado.impresiones.find((i) => i.id_impresion === b.id).fecha_hora_inicio) -
          new Date(estado.impresiones.find((i) => i.id_impresion === a.id).fecha_hora_inicio),
      );

    const total = items.length;
    const inicio = (pagina - 1) * limite;

    return json({
      items: items.slice(inicio, inicio + limite),
      total,
      pagina,
      limite,
      totalPaginas: Math.max(Math.ceil(total / limite), 1),
    });
  });

  // =====================================================================
  // REPORTES
  // =====================================================================
  const ETIQUETAS_PERIODO = {
    dia: "Hoy",
    semana: "Esta semana",
    mes: "Este mes",
    semestre: "Este semestre",
    anio: "Este año",
  };

  function fechaInicioPeriodo(periodo) {
    const ahora = new Date();
    switch (periodo) {
      case "dia":
        return new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
      case "semana": {
        const diaSemana = ahora.getDay() || 7;
        const inicio = new Date(ahora);
        inicio.setDate(ahora.getDate() - diaSemana + 1);
        inicio.setHours(0, 0, 0, 0);
        return inicio;
      }
      case "semestre":
        return new Date(
          ahora.getFullYear(),
          ahora.getMonth() < 6 ? 0 : 6,
          1,
        );
      case "anio":
        return new Date(ahora.getFullYear(), 0, 1);
      case "mes":
      default:
        return new Date(ahora.getFullYear(), ahora.getMonth(), 1);
    }
  }

  function prestamosDelPeriodo(periodo) {
    const inicio = fechaInicioPeriodo(periodo);
    return estado.prestamos.filter(
      (prestamo) => new Date(prestamo.fecha_hora_inicio) >= inicio,
    );
  }

  function resumenReportes() {
    const libros = estado.recursos.filter(
      (recurso) =>
        recurso.tipo_recurso === "Libro" && Number(recurso.id_estado_disponibilidad) !== 3,
    );
    const laptops = estado.recursos.filter(
      (recurso) => recurso.tipo_recurso === "Laptop",
    );
    const librosPrestados = estado.prestamos.filter(
      (prestamo) =>
        !prestamo.fecha_hora_entrega_real &&
        recursoPorId(prestamo.id_recurso)?.tipo_recurso === "Libro",
    ).length;

    return {
      porcentajeLibrosPrestados:
        libros.length > 0 ? Math.round((librosPrestados / libros.length) * 100) : 0,
      laptopsDisponibles: laptops.filter(
        (recurso) => estadoDisponibilidad(recurso) === "Disponible",
      ).length,
      laptopsTotal: laptops.length,
      materialesBaja: estado.bajas.length,
    };
  }

  function materialesMasSolicitados(periodo, limite) {
    const grupos = new Map();
    prestamosDelPeriodo(periodo).forEach((prestamo) => {
      const recurso = recursoPorId(prestamo.id_recurso);
      if (!recurso) return;
      if (!grupos.has(recurso.id_recurso)) {
        grupos.set(recurso.id_recurso, {
          id_recurso: recurso.id_recurso,
          tipo_recurso: recurso.tipo_recurso,
          titulo: tituloRecurso(recurso),
          subtitulo:
            recurso.tipo_recurso === "Libro" ? recurso.autor : recurso.numero_serie,
          total: 0,
        });
      }
      grupos.get(recurso.id_recurso).total += 1;
    });
    return [...grupos.values()]
      .sort((a, b) => b.total - a.total)
      .slice(0, limite);
  }

  function alumnosConMasPrestamos(periodo, limite) {
    const grupos = new Map();
    prestamosDelPeriodo(periodo).forEach((prestamo) => {
      const usuario = usuarioPorId(prestamo.id_usuario);
      if (!usuario || usuario.rol !== "Alumno") return;
      if (!grupos.has(usuario.id_usuario)) {
        grupos.set(usuario.id_usuario, {
          id_usuario: usuario.id_usuario,
          nombre: `${usuario.nombre} ${usuario.apellido_paterno}`.trim(),
          numero_control: usuario.numero_control,
          carrera_o_departamento: usuario.carrera_o_departamento,
          total: 0,
        });
      }
      grupos.get(usuario.id_usuario).total += 1;
    });
    return [...grupos.values()]
      .sort((a, b) => b.total - a.total)
      .slice(0, limite);
  }

  function inventarioBajas() {
    return [...estado.bajas]
      .sort((a, b) => new Date(b.fecha_hora_baja) - new Date(a.fecha_hora_baja))
      .map((baja) => {
        const recurso = recursoPorId(baja.id_recurso);
        return {
          id_baja: baja.id_baja,
          id_recurso: baja.id_recurso,
          titulo: recurso ? tituloRecurso(recurso) : "Recurso eliminado",
          tipo_recurso: baja.tipo_recurso || recurso?.tipo_recurso || "Libro",
          motivo: baja.motivo,
          fecha_hora_baja: baja.fecha_hora_baja,
          valor_reposicion: Number(baja.valor_reposicion || 0),
          notas: baja.notas,
        };
      });
  }

  ruta("GET", /^\/api\/reportes\/resumen$/, () => json(resumenReportes()));

  ruta("GET", /^\/api\/reportes\/materiales-mas-solicitados$/, ({ url }) => {
    const periodo = url.searchParams.get("periodo") || "mes";
    const limite = Math.min(
      Math.max(parseInt(url.searchParams.get("limite"), 10) || 5, 1),
      20,
    );
    return json(materialesMasSolicitados(periodo, limite));
  });

  ruta("GET", /^\/api\/reportes\/alumnos-mas-prestamos$/, ({ url }) => {
    const periodo = url.searchParams.get("periodo") || "mes";
    const limite = Math.min(
      Math.max(parseInt(url.searchParams.get("limite"), 10) || 5, 1),
      20,
    );
    return json(alumnosConMasPrestamos(periodo, limite));
  });

  ruta("GET", /^\/api\/reportes\/bajas$/, () => json(inventarioBajas()));

  ruta("POST", /^\/api\/reportes\/bajas$/, ({ cuerpo }) => {
    const recurso = recursoPorId(cuerpo.id_recurso);
    if (!recurso) return noEncontrado("Recurso no encontrado.");
    if (Number(recurso.id_estado_disponibilidad) === 3) {
      return error("Este recurso ya está dado de baja.", 409);
    }

    const motivo = String(cuerpo.motivo || "Dañado").trim();
    const baja = {
      id_baja: siguienteConsecutivo("baja"),
      id_recurso: recurso.id_recurso,
      tipo_recurso: recurso.tipo_recurso,
      motivo,
      valor_reposicion: Number(Number(cuerpo.valor_reposicion || 0).toFixed(2)),
      notas: cuerpo.notas || null,
      fecha_hora_baja: hoyIso(),
    };
    estado.bajas.unshift(baja);
    recurso.id_estado_disponibilidad = 3;

    registrarLog({
      accion: "Dio de baja recurso",
      detalle: `dio de baja "${tituloRecurso(recurso)}" por ${motivo.toLowerCase()}`,
      icono: "coral",
    });
    guardar();

    return json(
      {
        mensaje: "Recurso dado de baja correctamente.",
        baja,
      },
      201,
    );
  });

  function textoPlanoPdf(texto) {
    return String(texto ?? "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[\\()]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function generarPdf(lineas) {
    const contenido = ["BT", "/F1 10 Tf", "40 750 Td", "14 TL"];
    lineas.slice(0, 48).forEach((linea) => {
      contenido.push(`(${textoPlanoPdf(linea)}) Tj`, "T*");
    });
    contenido.push("ET");
    const flujo = contenido.join("\n");
    const objetos = [
      "<< /Type /Catalog /Pages 2 0 R >>",
      "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
      "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>",
      `<< /Length ${flujo.length} >>\nstream\n${flujo}\nendstream`,
      "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    ];

    let pdf = "%PDF-1.4\n";
    const offsets = [];
    objetos.forEach((objeto, indice) => {
      offsets.push(pdf.length);
      pdf += `${indice + 1} 0 obj\n${objeto}\nendobj\n`;
    });
    const inicioXref = pdf.length;
    pdf += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n`;
    offsets.forEach((offset) => {
      pdf += `${String(offset).padStart(10, "0")} 00000 n \n`;
    });
    pdf += `trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R >>\nstartxref\n${inicioXref}\n%%EOF`;
    return pdf;
  }

  ruta("GET", /^\/api\/reportes\/exportar\/(pdf|excel|xlsx)$/, ({ params, url }) => {
    const formato = params[0] === "excel" || params[0] === "xlsx" ? "excel" : "pdf";
    const periodo = url.searchParams.get("periodo") || "mes";
    const etiqueta = ETIQUETAS_PERIODO[periodo] || ETIQUETAS_PERIODO.mes;
    const resumen = resumenReportes();
    const materiales = materialesMasSolicitados(periodo, 5);
    const alumnos = alumnosConMasPrestamos(periodo, 5);
    const bajas = inventarioBajas();

    const lineas = [
      "Reporte de Biblioteca TSJ",
      `Periodo: ${etiqueta} | Generado: ${new Date().toLocaleString("es-MX")}`,
      "",
      "RESUMEN",
      `Libros prestados: ${resumen.porcentajeLibrosPrestados}%`,
      `Laptops disponibles: ${resumen.laptopsDisponibles} / ${resumen.laptopsTotal}`,
      `Materiales de baja: ${resumen.materialesBaja}`,
      "",
      "MATERIALES MAS SOLICITADOS",
      ...materiales.map(
        (item, indice) => `${indice + 1}. ${item.titulo} (${item.total} prestamos)`,
      ),
      "",
      "ALUMNOS CON MAS PRESTAMOS",
      ...alumnos.map(
        (item, indice) =>
          `${indice + 1}. ${item.nombre} - ${item.numero_control} (${item.total})`,
      ),
      "",
      "INVENTARIO DE BAJAS",
      ...bajas.map(
        (item) =>
          `${item.titulo} | ${item.tipo_recurso} | ${item.motivo} | ${fechaCorta(item.fecha_hora_baja)}`,
      ),
    ];

    if (formato === "excel") {
      const filas = [
        ["Indicador", "Valor"],
        ["Periodo", etiqueta],
        ["Libros prestados (%)", resumen.porcentajeLibrosPrestados],
        ["Laptops disponibles", `${resumen.laptopsDisponibles} / ${resumen.laptopsTotal}`],
        ["Materiales de baja", resumen.materialesBaja],
        [],
        ["Material", "Tipo", "Solicitudes"],
        ...materiales.map((item) => [item.titulo, item.tipo_recurso, item.total]),
        [],
        ["Alumno", "Matricula", "Prestamos"],
        ...alumnos.map((item) => [item.nombre, item.numero_control, item.total]),
        [],
        ["Material", "Tipo", "Motivo", "Fecha", "Valor"],
        ...bajas.map((item) => [
          item.titulo,
          item.tipo_recurso,
          item.motivo,
          fechaCorta(item.fecha_hora_baja),
          item.valor_reposicion,
        ]),
      ];
      const csv = filas
        .map((fila) =>
          fila
            .map((celda) => `"${String(celda ?? "").replace(/"/g, '""')}"`)
            .join(","),
        )
        .join("\r\n");

      return new Response(`\uFEFF${csv}`, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="reporte-biblioteca-${periodo}.csv"`,
        },
      });
    }

    return new Response(generarPdf(lineas), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="reporte-biblioteca-${periodo}.pdf"`,
      },
    });
  });

  // =====================================================================
  // DASHBOARD
  // =====================================================================
  function umbralStock() {
    return Number(estado.config.umbral_stock_critico ?? 10);
  }

  function inventarioDisponibilidad() {
    const grupos = new Map();
    estado.recursos.forEach((recurso) => {
      if (Number(recurso.id_estado_disponibilidad) === 3) return;
      const nombre = tituloRecurso(recurso);
      const clave = `${recurso.tipo_recurso}|${nombre}`;
      if (!grupos.has(clave)) {
        grupos.set(clave, {
          nombre,
          tipo: recurso.tipo_recurso,
          total: 0,
          disponibles: 0,
        });
      }
      const grupo = grupos.get(clave);
      grupo.total += 1;
      if (estadoDisponibilidad(recurso) === "Disponible") grupo.disponibles += 1;
    });
    return [...grupos.values()];
  }

  ruta("GET", /^\/api\/dashboard\/tarjetas$/, () => {
    return json({
      totalLibros: estado.recursos.filter(
        (recurso) =>
          recurso.tipo_recurso === "Libro" &&
          Number(recurso.id_estado_disponibilidad) !== 3,
      ).length,
      usuariosActivos: estado.usuarios.filter(
        (usuario) => !usuario.tiene_multas_vigentes,
      ).length,
      prestamosActivos: estado.prestamos.filter(
        (prestamo) =>
          Number(prestamo.id_estado_prestamo) === 1 &&
          !prestamo.fecha_hora_entrega_real,
      ).length,
      reservasActivas: reservasActivas().length,
    });
  });

  ruta("GET", /^\/api\/dashboard\/riesgo$/, () => {
    sincronizarMultasPendientes();
    const umbral = umbralStock();
    const criticos = inventarioDisponibilidad().filter((item) => {
      const porcentaje = item.total > 0 ? (item.disponibles / item.total) * 100 : 0;
      return porcentaje <= umbral;
    }).length;

    return json({
      multasPendientes: Number(
        estado.multas
          .filter((multa) => multa.estado === "Pendiente")
          .reduce((total, multa) => total + Number(multa.monto || 0), 0)
          .toFixed(2),
      ),
      usuariosBloqueados: estado.usuarios.filter(
        (usuario) => usuario.tiene_multas_vigentes,
      ).length,
      alertasStockCritico: criticos,
      umbralStock: umbral,
    });
  });

  ruta("GET", /^\/api\/dashboard\/stock-critico$/, () => {
    const umbral = umbralStock();
    return json(
      inventarioDisponibilidad()
        .map((item) => ({
          ...item,
          porcentaje:
            item.total > 0 ? Math.round((item.disponibles / item.total) * 100) : 0,
        }))
        .map((item) => ({ ...item, color: "rojo" }))
        .filter((item) => item.porcentaje <= umbral)
        .sort((a, b) => a.porcentaje - b.porcentaje),
    );
  });

  function prestamosRecientes(tipo, limite) {
    return estado.prestamos
      .filter(
        (prestamo) => recursoPorId(prestamo.id_recurso)?.tipo_recurso === tipo,
      )
      .sort(
        (a, b) => new Date(b.fecha_hora_inicio) - new Date(a.fecha_hora_inicio),
      )
      .slice(0, limite)
      .map((prestamo) => {
        const recurso = recursoPorId(prestamo.id_recurso);
        return {
          titulo: recurso ? tituloRecurso(recurso) : "Recurso eliminado",
          fecha_hora_inicio: prestamo.fecha_hora_inicio,
          fecha_hora_entrega_real: prestamo.fecha_hora_entrega_real,
        };
      });
  }

  ruta("GET", /^\/api\/dashboard\/libros-recientes$/, ({ url }) => {
    const limite = Math.min(
      Math.max(parseInt(url.searchParams.get("limite"), 10) || 4, 1),
      20,
    );
    return json(prestamosRecientes("Libro", limite));
  });

  ruta("GET", /^\/api\/dashboard\/laptops-recientes$/, ({ url }) => {
    const limite = Math.min(
      Math.max(parseInt(url.searchParams.get("limite"), 10) || 4, 1),
      20,
    );
    return json(prestamosRecientes("Laptop", limite));
  });

  ruta("GET", /^\/api\/dashboard\/semaforo$/, ({ url }) => {
    const limite = Math.min(
      Math.max(parseInt(url.searchParams.get("limite"), 10) || 5, 1),
      20,
    );
    const umbral = umbralStock();
    return json(
      inventarioDisponibilidad()
        .map((fila) => {
          const porcentaje =
            fila.total > 0 ? (fila.disponibles / fila.total) * 100 : 0;
          let color = "verde";
          let etiqueta = "Disponible";
          if (porcentaje === 0) {
            color = "rojo";
            etiqueta = "Agotado";
          } else if (porcentaje <= umbral) {
            color = "rojo";
            etiqueta = "Stock crítico";
          } else if (porcentaje <= umbral * 2) {
            color = "amarillo";
            etiqueta = "Pocas unidades";
          }
          return {
            nombre: fila.nombre,
            total: fila.total,
            disponibles: fila.disponibles,
            color,
            etiqueta,
            porcentaje: Math.round(porcentaje),
          };
        })
        .sort((a, b) => a.porcentaje - b.porcentaje)
        .slice(0, limite),
    );
  });

  ruta("GET", /^\/api\/dashboard\/bitacora$/, ({ url }) => {
    sincronizarMultasPendientes();
    const limite = Math.min(
      Math.max(parseInt(url.searchParams.get("limite"), 10) || 4, 1),
      20,
    );
    return json(
      [...estado.logs]
        .sort((a, b) => new Date(b.fecha_hora) - new Date(a.fecha_hora))
        .slice(0, limite)
        .map((log) => ({
          responsable_nombre: log.responsable_nombre,
          detalle: log.detalle,
          icono: log.icono,
          fecha_hora: log.fecha_hora,
        })),
    );
  });

  // =====================================================================
  // NOTIFICACIONES
  // =====================================================================
  ruta("GET", /^\/api\/notificaciones$/, ({ url }) => {
    sincronizarMultasPendientes();
    const limite = Math.min(
      Math.max(parseInt(url.searchParams.get("limite"), 10) || 6, 1),
      20,
    );
    const ahora = Date.now();
    const notificaciones = [];

    const vencidos = estado.prestamos.filter(
      (prestamo) =>
        Number(prestamo.id_estado_prestamo) === 1 &&
        !prestamo.fecha_hora_entrega_real &&
        new Date(prestamo.fecha_hora_vencimiento).getTime() < ahora,
    );
    if (vencidos.length) {
      notificaciones.push({
        tipo: "prestamo",
        prioridad: "alta",
        icono: "bi-exclamation-triangle",
        titulo: `${vencidos.length} préstamo(s) vencido(s)`,
        descripcion: "Hay material con retraso que requiere seguimiento.",
        enlace: "prestamos.html",
        fecha: vencidos
          .map((prestamo) => prestamo.fecha_hora_vencimiento)
          .sort()
          .reverse()[0],
      });
    }

    const multasPendientes = estado.multas.filter(
      (multa) => multa.estado === "Pendiente",
    );
    if (multasPendientes.length) {
      const monto = multasPendientes.reduce(
        (total, multa) => total + Number(multa.monto || 0),
        0,
      );
      notificaciones.push({
        tipo: "multa",
        prioridad: "alta",
        icono: "bi-cash-coin",
        titulo: `${multasPendientes.length} multa(s) pendiente(s)`,
        descripcion: `Monto por cobrar: $${monto.toFixed(2)}.`,
        enlace: "multas.html",
        fecha: multasPendientes
          .map((multa) => multa.fecha_hora_generada)
          .sort()
          .reverse()[0],
      });
    }

    const listas = estado.reservas.filter(
      (reserva) =>
        reserva.estado_reserva === "Pendiente de recoger" &&
        new Date(reserva.fecha_hora_expiracion_reserva).getTime() >= ahora,
    );
    if (listas.length) {
      notificaciones.push({
        tipo: "reserva",
        prioridad: "media",
        icono: "bi-bookmark-check",
        titulo: `${listas.length} reserva(s) lista(s) para recoger`,
        descripcion: "Notifica a los usuarios antes de que expiren.",
        enlace: "reservas.html",
        fecha: listas
          .map((reserva) => reserva.fecha_hora_expiracion_reserva)
          .sort()[0],
      });
    }

    const umbral = umbralStock();
    const criticos = inventarioDisponibilidad().filter((item) => {
      const porcentaje = item.total > 0 ? (item.disponibles / item.total) * 100 : 0;
      return porcentaje <= umbral;
    });
    if (criticos.length) {
      notificaciones.push({
        tipo: "stock",
        prioridad: "media",
        icono: "bi-box-seam",
        titulo: `${criticos.length} recurso(s) en stock crítico`,
        descripcion: `Disponibilidad por debajo del ${umbral}%.`,
        enlace: "catalogo.html",
        fecha: hoyIso(),
      });
    }

    const respaldo = [...estado.respaldos].sort(
      (a, b) => new Date(b.fecha_hora) - new Date(a.fecha_hora),
    )[0];
    if (respaldo) {
      notificaciones.push({
        tipo: "respaldo",
        prioridad: "baja",
        icono: "bi-cloud-check",
        titulo: "Último respaldo disponible",
        descripcion: `${respaldo.nombre_archivo} · ${respaldo.estado}.`,
        enlace: "configuracion.html",
        fecha: respaldo.fecha_hora,
      });
    }

    const orden = { alta: 0, media: 1, baja: 2 };
    return json({
      notificaciones: notificaciones
        .sort((a, b) => orden[a.prioridad] - orden[b.prioridad])
        .slice(0, limite),
    });
  });

  // =====================================================================
  // ROUTER DE LA DEMO
  // =====================================================================
  const fetchNativo = window.fetch.bind(window);

  window.fetch = async function fetchDemo(input, init = {}) {
    let url;
    try {
      const destino =
        typeof input === "string"
          ? input
          : input instanceof Request
            ? input.url
            : String(input);
      url = new URL(destino, window.location.href);
    } catch (errorUrl) {
      return fetchNativo(input, init);
    }

    if (!url.pathname.startsWith("/api")) {
      return fetchNativo(input, init);
    }

    const metodo = String(
      init.method || (input instanceof Request ? input.method : "GET"),
    ).toUpperCase();

    let cuerpo = {};
    if (init.body) {
      try {
        cuerpo =
          typeof init.body === "string" ? JSON.parse(init.body) : init.body;
      } catch (errorCuerpo) {
        cuerpo = {};
      }
    }

    for (const definicion of rutas) {
      if (definicion.metodo !== metodo) continue;
      const coincidencia = url.pathname.match(definicion.patron);
      if (!coincidencia) continue;

      try {
        return await definicion.handler({
          url,
          cuerpo,
          params: coincidencia.slice(1),
        });
      } catch (errorRuta) {
        console.error("Error en la API de la demo:", errorRuta);
        return error(
          "Ocurrió un error inesperado en la demo. Reinicia la demo si el problema continúa.",
          500,
        );
      }
    }

    return error(
      `La ruta de demostración ${metodo} ${url.pathname} no está implementada.`,
      404,
    );
  };

  window.DemoAPI = {
    clave: DEMO_KEY,
    estado,
    guardar,
  };
})();








