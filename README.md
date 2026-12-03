# Sistema de Biblioteca TSJ — Demo

Demo navegable de una aplicación web para la gestión de una biblioteca escolar: **catálogo**, **préstamos**, **reservas**, **multas**, **caja**, **impresiones**, **usuarios**, **carreras**, **reportes** y **configuración**.

> **Este repositorio contiene solo la demo estática.** Los datos son ficticios y se guardan en el navegador (`localStorage`); no hay backend ni base de datos. El código fuente completo (Node.js + Express + PostgreSQL) vive en un repositorio privado y está disponible bajo petición.

## Demo en línea

👉 **[Abrir la demo](https://jjavierc45845.github.io/biblioteca-tsj/)**

![Dashboard de la demo](docs/preview-dashboard.png)

### Credenciales de demostración

| Rol | Correo | Contraseña |
| --- | --- | --- |
| Administrador | `admin@tsj.edu.mx` | `demo1234` |
| Bibliotecario | `biblioteca@tsj.edu.mx` | `demo1234` |

El rol **Administrador** tiene acceso a todos los módulos. El rol **Bibliotecario** solo ve catálogo, préstamos, multas, caja e impresiones, igual que en el sistema original.

## Qué puedes probar

- **Dashboard** con indicadores, semáforo de inventario, bitácora de actividad y notificaciones.
- **Catálogo** de libros y laptops: alta, edición, baja, búsqueda, filtros y paginación.
- **Realizar préstamo** en tres pasos, con validación de usuarios bloqueados, adeudos y recursos apartados.
- **Préstamos**: renovación, devolución y cálculo de días de retraso.
- **Reservas**: lista de espera, aviso de disponibilidad, cancelación y entrega convertida en préstamo.
- **Multas**: pago con comprobante y desbloqueo automático del usuario.
- **Caja**: apertura y cierre de turno, ingresos, egresos y desglose por concepto.
- **Impresiones**: cálculo de costo por hoja, registro, cobro y eliminación.
- **Usuarios** y **carreras**: CRUD, roles, bloqueo y restablecimiento de contraseña temporal.
- **Reportes**: materiales más solicitados, alumnos con más préstamos, bajas de inventario y exportación.
- **Configuración**: datos de la institución, reglas de préstamo, costos, consumibles, respaldos y tema claro/oscuro.

Los cambios persisten en `localStorage`. Desde la barra lateral puedes **cerrar sesión** o **reiniciar la demo** para volver a los datos originales.

> Las exportaciones de reportes se generan localmente en el navegador: un PDF de muestra y un archivo CSV con la etiqueta de Excel.

## Tecnologías

| Capa | Herramientas |
| --- | --- |
| Frontend | HTML5, CSS3, JavaScript vanilla |
| UI | Bootstrap 5.3 + Bootstrap Icons (CDN) |
| Tipografías | Inter y Sora (Google Fonts) |
| Persistencia | `localStorage` (sin servidor) |
| API simulada | Intercepción de `fetch` en el navegador (`js/demo-api.js`) |

## Estructura

```
├── index.html              # Dashboard
├── catalogo.html           # Catálogo de libros y laptops
├── realizarprestamo.html   # Flujo de préstamo en 3 pasos
├── prestamos.html          # Préstamos activos e historial
├── reservas.html           # Reservas y lista de espera
├── multas.html             # Multas y sanciones
├── caja.html               # Turnos y transacciones
├── impresiones.html        # Servicio de impresión
├── usuarios.html           # Gestión de usuarios
├── carreras.html           # Carreras y departamentos
├── reportes.html           # Reportes y exportaciones
├── configuracion.html      # Configuración del sistema
├── login.html              # Acceso a la demo
├── js/demo-api.js          # API simulada y datos ficticios
├── js/auth.js              # Sesión, permisos y reinicio de la demo
├── style/demo.css          # Estilos propios de la demo
└── img/                    # Iconos de la aplicación
```

## Código fuente completo

La versión original funciona con **Node.js + Express + PostgreSQL** e incluye autenticación con JWT, control de roles, transacciones y endpoints para cada módulo. Por seguridad, ese código, las migraciones y los archivos internos se mantienen en un repositorio privado. Si necesitas revisarlo, escríbeme.

## Autor

**José Javier Cano García**
