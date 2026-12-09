# RUAG webapp

Next.js 16 (React 19, Tailwind v4, framer-motion, lucide-react) en Vercel: un push a `main` despliega. Comparte el proyecto Supabase `gwxfatfszplhjhmaerrq` con la app Android (`C:\Users\cesar\AndroidStudioProjects\RUAGDigital`).

- `/admin`: panel de administración. **No se rediseña** junto con el portal.
- `/` (login y registro) y `/dashboard`: portal del trabajador. En iPhone se usa como PWA ("Agregar a inicio").

## Comandos

```powershell
npm run dev            # http://localhost:3000
npx tsc --noEmit -p .  # tipos
npx next build         # igual que Vercel
```

## Probar (obligatorio antes de decir "listo")

- Navegador a 375×812 (iPhone) y a escritorio; revisar la consola y los logs del servidor.
- El indicador "N" de Next tapa la pestaña Inicio en desarrollo: ocultarlo (`nextjs-portal { display:none }`) para probar.
- Turbopack a veces no detecta cambios de `app/globals.css` escritos por un script: si un estilo nuevo no aparece, añadir un salto de línea al archivo desde la consola y recargar.
- Los datos son reales: no firmar, no guardar la ficha, no subir archivos ni cerrar la sesión del usuario. Para ver estados que el usuario no tiene (ficha abierta, documento vencido) se usa una bandera temporal solo de desarrollo que bloquee las escrituras, y se borra al terminar.

## Portal del trabajador · estilo iPhone (rediseño 11.0)

Mismo diseño que la app Android 11.0 (tokens y reglas en `docs/design/ruag-digital.md` del repo Android), con convenciones de iOS. Lienzo con antes y después: página "PWA iPhone" de https://claude.ai/artifact/TgH5AwFAJCJa6rS3Kh2FHi. Todo cambio visual se dibuja primero ahí y se programa cuando el usuario lo aprueba.

**Piezas**
- `app/globals.css`: tokens `@theme` (bone, paper, linen, mist, ink, graphite, muted, hint, ash, mint, mint-deep, amber-ink, coral…) y clases `.ios-ui`, `.ios-press`, `.ios-blur`, `.ios-row`/`.ios-row-body` (separador que empieza después del ícono).
- `app/page.tsx` (login y registro): en el celular, estilo iPhone; desde 1024 px (PC, donde entran los administradores), tarjeta blanca centrada sobre un plano de obra a todo el ancho (`components/LoginFondo.tsx`, opción A aprobada en la página "Web (PC)" del lienzo). Un solo juego de campos (`Campo`) que se pinta como lista de iOS o con rótulo arriba (`CampoPc`). Sin datos del sistema ni capturas en el login.
- `components/worker/ios.tsx`: `LargeTitle`, `SectionLabel`, `Group`, `Row`, `IconChip`, `Badge`, `PrimaryButton`, `SecondaryButton`, `ProgressBar`, `TabBar`, `Sheet`, `ActionSheet`, `Field`, `Segmented`, `EmptyState`, `EASE_IOS`.
- `app/dashboard/page.tsx`: barra de pestañas (Inicio, Registros, SSOMA, Lectura, Perfil), Inicio (Para hoy, legajo, accesos), las cuatro pestañas, hojas Tu cuenta y Ayuda, renovar documento vencido, ventana para firmar.
- `components/FichaForm.tsx`: ficha de 5 pasos y ficha cerrada (mismas reglas de documentos que la app).
- `components/WorkerTour.tsx`: guía de bienvenida y 7 pasos; sale una vez (`ruag_tour_11`) y luego desde Perfil › Guía de uso.
- `components/ProfilePhotoGate.tsx` y `PhotoEditor.tsx`: foto de perfil como hoja.
- `components/IosInstallHint.tsx`: hoja "Ponla en tu inicio" (aviso automático en iPhone y fila en Perfil).
- `components/ChatSystem.tsx`: lo comparten admin y trabajador. Lo del trabajador va en ramas `!isAdmin`; la página controla si está abierto (`isOpen`, `onOpen`, `onClose`).

**Reglas**
- Títulos grandes de 34 px; texto de 17 px; rótulos de 13 px; minúscula tipo oración, sin MAYÚSCULAS sostenidas.
- Listas agrupadas en una tarjeta blanca sobre fondo bone; filas de 52–56 px; toque mínimo de 44 px.
- Tinta para actuar; menta solo para estado; ámbar aviso; coral error o vencido.
- Hojas que suben desde abajo con asa, "Cancelar/Cerrar" a la izquierda y la acción a la derecha; menús de acciones de iOS para elegir (renovar, cerrar sesión).
- Curva `EASE_IOS` (0.23, 1, 0.32, 1); resortes sin rebote (damping 40, stiffness 380); presión con escala 0.97. Nada en bucle.
- Mientras carga, Inicio muestra tarjetas vacías: nunca números falsos.

**Temporadas** (`utils/season.ts`, hooks en `components/Seasonal.tsx`, se calculan en el cliente)
- Octubre: Halloween. Del 1 de diciembre al 6 de enero: Navidad, igual que en Android (página "Navidad" del lienzo).
- Navidad (`components/worker/Navidad.tsx`, ilustraciones en `public/navidad/`, hechas en ElevenLabs):
  - Banda roja con nieve detrás del título en las 5 pestañas, salvo en la ficha. En Inicio se suman la casita, el acebo en "Para hoy", los regalos en el legajo, las luces en los accesos y la escena del muñeco al final.
  - El chat y la pestaña activa van en rojo (tokens `navidad*`).
  - Los colores de estado no cambian y nada se mueve.
