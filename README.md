# FS-27 · Estancia El Molino

Juego agrícola original para navegador, con cuatro parcelas de 8 × 40 metros dentro de una zona de conducción de 66 × 66 metros. Utiliza Three.js r169 incluido en vendor y WebGL 2. No requiere compilación ni servicios externos.

## Ejecutar

Desde la raíz, ejecutar `python3 -m http.server 3000 --bind 127.0.0.1` y abrir http://localhost:3000. En GitHub Pages seleccionar la rama main y la carpeta raíz. Las partidas se guardan por origen, navegador y partida. Al cambiar de dominio se inicia otro almacenamiento.

## Controles

| Entrada | Acción |
|---|---|
| WASD o flechas | Acelerar, retroceder y girar |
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

El vehículo activo se carga detenido. El estado de crucero y GPS se reinicia por seguridad. Cada tipo de máquina se puede tener una vez por partida y solo se dibuja la máquina activa. Para cambiar, elegir Mis vehículos → Conducir. Alquilar cobra la entrada al confirmar y una cuota cada medianoche del juego hasta devolver el equipo. La venta depende del desgaste. Antes de vender o devolver, vaciar la tolva. El remolque se carga con el vehículo detenido junto al silo desde Gestión. Para vender, elegir Vender como destino de descarga y volver a entrar en el círculo.

Los lotes se numeran de oeste a este. La sembradora consume una dosis por celda y la pulverizadora usa una de fertilizante por celda en crecimiento. El arroz inunda su parcela y la humedad retrasa la conducción. Un día del juego equivale a un mes agrícola.

## Sistemas

- core, sky, climate y terrain gestionan el render, las estaciones y la pendiente.
- field usa celdas de dos metros, crecimiento e instancias de cultivo. La cebada, el trigo, el maíz y el arroz comparten un modelo vegetal simplificado.
- drive, guidance y camera convierten teclado, tacto y mando en dirección y velocidad. El ayudante cubre una pasada. Girar o frenar cancela la asistencia.
- vehicle y effects modelan dos variantes de una máquina modular con cinco implementos, suciedad, luces y las últimas 700 marcas de ruedas.
- main ejecuta física a paso fijo de 1/60 s y render adaptativo. El paso de simulación no garantiza la frecuencia de pantalla.
- farm y production gestionan partidas, inventario, transacciones y recetas. Ganadería, bosque y paneles funcionan desde el menú. No hay servidor multijugador.

## Pruebas

Con Node 24 ejecutar `node tests/economy.mjs` y `node tests/career.mjs`. Con TypeScript 5.8 se pueden verificar los módulos de datos mediante `tsc --noEmit --allowJs --checkJs --target es2022 --module esnext gameState.js saveManager.js shopSystem.js`. Para la prueba de integración usar el servidor local en el puerto 3000, Python con Playwright y Chromium en /usr/bin/chromium. Ejecutar `python3 tests/browser.py` en un entorno de pruebas aislado. Se renderiza el arranque con SwiftShader, se acelera la simulación sin dibujar los fotogramas intermedios y se verifica la persistencia. No es un benchmark de GPU.
