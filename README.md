# FS-27 · Estancia El Molino

Juego agrícola original para navegador, con cuatro parcelas de 8 × 40 metros dentro de una zona de conducción de 124 × 124 metros. Utiliza Three.js r169 incluido en vendor y WebGL 2. La partida individual funciona sin servicios externos. [Jugar en GitHub Pages](https://geromendez199.github.io/fs-27/).

## Ejecutar

Desde la raíz, ejecutar `python3 -m http.server 3000 --bind 127.0.0.1` y abrir http://localhost:3000. En GitHub Pages seleccionar la rama main y la carpeta raíz. Las partidas se guardan por origen, navegador y partida. Al cambiar de dominio se inicia otro almacenamiento.

## Controles

| Entrada | Acción |
|---|---|
| WASD o flechas | Acelerar, retroceder y girar |
| Z · Pie | Bajar detenido o subir a la máquina más cercana |
| Esc · P | Pausa y guardado · Concesionario |
| C · X | Crucero y freno de mano |
| G · H | Mantener rumbo o trabajar una pasada norte/sur |
| Q · E · R | Guardar implemento, acoplarlo o cambiar labor |
| V o F · B o espacio | Altura y encendido |
| L | Luces |
| Tab o 1/2/3 | Exterior, trabajo y primera persona |
| Arrastrar · rueda · doble clic | Orbitar, zoom y restablecer |
| Mando estándar | Stick izquierdo, gatillos, A encendido, B freno, X altura, Y cámara |

En móvil, usar las flechas y los botones laterales. Los indicadores amarillos señalan funciones activas. Para crear otra granja, ir a Inicio y elegir Nueva partida. El préstamo está en Gestión. En Empezar de cero podés financiar tierra y alquilar una cosechadora con cabezal.

## Partidas y concesionario

Cada partida ocupa su propia entrada en localStorage. Continuar abre la más reciente. El juego guarda cada 20 segundos durante la simulación, al salir y después de transacciones. El guardado manual y la exportación están en pausa. Para mover una partida a otro navegador, exportar un JSON y usar Cargar partida → Importar respaldo JSON. La importación crea una copia. La versión 3 copia los slots locales anteriores al primer arranque y conserva los originales.

El vehículo activo se carga detenido. El estado de crucero y GPS se reinicia por seguridad. Cada tipo de máquina se puede tener una vez por partida. Las máquinas que dejás estacionadas conservan su posición. Para cambiar, elegir Mis vehículos → Conducir. Alquilar cobra la entrada al confirmar y una cuota cada medianoche del juego hasta devolver el equipo. La venta depende del desgaste. Antes de vender o devolver, vaciar la tolva. El remolque se carga con el vehículo detenido junto al silo desde Gestión. Para vender, elegir Vender como destino de descarga y volver a entrar en el círculo.

Los lotes se numeran de oeste a este. La sembradora consume una dosis por celda y la pulverizadora usa una de fertilizante por celda en crecimiento. El arroz inunda su parcela y la humedad retrasa la conducción. Un día del juego equivale a un mes agrícola.

## Cómo probar el catálogo

Abrí Nueva partida y elegí Sandbox para probar libremente con capital alto. Consultá las [fichas de las 44 máquinas](CATALOGO.md). Los vehículos y los implementos se compran por separado. Elegí primero el tractor y después el implemento en Especializados. Para recuperar un equipo adquirido usá Mis vehículos.

- **Potencia y precisión**. Probá la DB ExactEmerge con el Mahindra 4110 y luego con el Quadtrac. En Gestión elegí maíz, soja o girasol. Pasá por tierra arada con el implemento abajo y encendido. Solo se consume semilla en celdas aptas. El 8R muestra telemetría. El Pauny requiere conducción manual.
- **Usados y taller**. Probá un 1805 usado con carga alta. Si se detiene, soltá el acelerador y esperá a que baje de 85 °C. Con el Ford 8000 observá la hidráulica y la batería. Abrí Gestión para reparar, lavar, pintar, poner duales cuando corresponda y ajustar el lastre. El taller se opera desde el menú.
- **Transporte**. Compará Hilux y Yaris sobre tierra mojada. Las camionetas admiten el remolque liviano. Para cosechar en movimiento dejá un tractor con tolva Cestari o Akron a menos de 10 m de la cosechadora. Para descargar acercá la tolva activa a un camión. Detenelo en el círculo del silo para vender o almacenar según el destino seleccionado.
- **Silobolsa**. Mantené el camión alejado mientras llenás la tolva. Con otro tractor y la embolsadora activa acercate a la tolva cargada. Para recuperar el grano, activá la extractora a menos de 9 m de la bolsa y con un camión a menos de 10 m. La bolsa se acorta al vaciarse.
- **Ganadería**. Picá maíz, sorgo, alfalfa o pasto y llevá el silaje al silo. Pasá la enfardadora por rastrojo, pasto o alfalfa madura. Con el mixer cerca de un fardo, 20 kg de silaje y 10 kg de grano en silo, elegí Mezclar TMR en Gestión.
- **Tratamientos**. Con pulverizadora o fertilizadora, cambiá Aplicar en Gestión. La primera admite herbicida y la segunda cal. Ambas permiten fertilizar.

## Cooperativo de dos jugadores

Elegí Cooperativo en Inicio. Hay 32 salas con variantes del mismo terreno, cultivos, estación, horario y distribución inicial. El primer jugador aloja la partida y puede compartir el enlace desde pausa. El segundo elige el mismo número. Un tercero debe elegir otro mapa. Al salir el anfitrión termina la sesión. Esta modalidad comparte las parcelas y las ventas con equipo básico. La tienda y las partidas persistentes corresponden al modo individual.

La señalización usa PeerJS Cloud. Los datos viajan por WebRTC entre jugadores o BroadcastChannel entre pestañas del mismo navegador. Los participantes pueden conocer datos de conexión de su par. Algunas redes restringen WebRTC. No hay un servidor dedicado que mantenga las partidas abiertas.

## Sistemas

## Pulido de esta versión

- Las máquinas procedurales ahora tienen cabina, interior, volante, asiento, espejos, escalones, guardabarros, luces, escape, contrapeso, enganche y materiales de chapa con clearcoat. Las orugas del Quadtrac incluyen bogies y rodillos. Los implementos muestran bastidor, tolvas, discos y botalón reticulado.
- El audio se activa con la primera interacción e incluye motor según RPM y carga, arranque en frío, hidráulica, cosechadora, bocina, baliza, alarmas y ambiente de día o noche. `J` activa la bocina y `K` la baliza.
- El terreno usa bump maps procedurales, surcos más marcados, barro húmedo, caminos diferenciados, niebla cálida, nubes animadas, golden hour y sombra suave. Cultivos y partículas usan instancing para limitar el costo de render.
- El concesionario tiene comparación de potencia, fiabilidad, tracción y consumo, etiquetas de nuevo/usado y un botón Vista 3D con rotación por arrastre. El HUD muestra RPM, carga, temperatura y la siguiente acción contextual.
- GPS y ayudante dibujan una línea de guía sobre el lote. La cámara de cabina adapta su posición al tipo de máquina y la resolución se ajusta en resize y orientación para pantallas Retina.
- En cooperativo se interpolan posiciones, luces, baliza, estado del implemento, partículas de trabajo, nombre, avatar y latencia. La sala intenta reconectar durante unos segundos después de una desconexión.

Las métricas de rendimiento disponibles en esta iteración se tomaron con Chromium y SwiftShader. La escena de arranque bajó de aproximadamente 383.596 a 213.034 triángulos por cuadro en ese entorno. Safari/WebKit no pudo ejecutarse en el contenedor porque faltan bibliotecas GTK del sistema, por lo que la compatibilidad con Safari se mantiene por APIs estándar y debe validarse en un dispositivo Apple real.

- core, sky, climate y terrain gestionan el render, las estaciones y la pendiente.
- field usa celdas de dos metros, crecimiento e instancias de cultivo. La cebada, el trigo, el maíz y el arroz comparten un modelo vegetal simplificado.
- drive, guidance y camera convierten teclado, tacto y mando en dirección y velocidad. El ayudante cubre una pasada. Girar o frenar cancela la asistencia.
- vehicle y effects junto con fleetArt dibujan la flota con geometría procedural, suciedad, luces y las últimas 700 marcas de ruedas.
- main ejecuta física a paso fijo de 1/60 s y render adaptativo. El paso de simulación no garantiza la frecuencia de pantalla.
- farm y production gestionan partidas, inventario, transacciones y recetas. Ganadería, bosque y paneles funcionan desde el menú. El cooperativo depende del navegador anfitrión.

## Pruebas

Con Node 24 ejecutar `node tests/economy.mjs` , `node tests/career.mjs` y `node tests/machinery.mjs`. Con TypeScript 5.8 se pueden verificar los módulos de datos mediante `tsc --noEmit --allowJs --checkJs --target es2022 --module esnext gameState.js saveManager.js shopSystem.js`. Para la prueba de integración usar el servidor local en el puerto 3000, Python con Playwright y Chromium en /usr/bin/chromium. Ejecutar `python3 tests/browser.py` y `python3 tests/fleet.py` en un entorno de pruebas aislado. Se renderiza el arranque con SwiftShader, se acelera la simulación sin dibujar los fotogramas intermedios y se verifica la persistencia. No es un benchmark de GPU.
