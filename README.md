# FS-27 · Estancia El Molino

Juego agrícola original para navegador, con una parcela de 32 × 40 metros dentro de una zona de conducción de 66 × 66 metros. Utiliza Three.js r169 incluido en vendor y WebGL 2. No requiere compilación ni servicios externos.

## Ejecutar

Desde la raíz, ejecutar `python3 -m http.server 3000 --bind 127.0.0.1` y abrir http://localhost:3000. En GitHub Pages seleccionar la rama main y la carpeta raíz. Las partidas se guardan por origen, dispositivo y modo. Al cambiar de dominio se inicia otro almacenamiento.

## Controles

| Entrada | Acción |
|---|---|
| WASD o flechas | Acelerar, retroceder y girar |
| C · P | Crucero y freno de mano |
| G · H | Mantener rumbo o trabajar una pasada norte/sur |
| Q · E · R | Guardar implemento, acoplarlo o cambiar labor |
| V o F · B o espacio | Altura y encendido |
| L | Luces |
| Tab o 1/2/3 | Exterior, trabajo y primera persona |
| Arrastrar · rueda · doble clic | Orbitar, zoom y restablecer |
| Mando estándar | Stick izquierdo, gatillos, A encendido, B freno, X altura, Y cámara |

En móvil, usar las flechas y los botones laterales. Los indicadores amarillos señalan funciones activas. Para iniciar otra partida abrir gestión, elegir modo y pulsar Abrir partida. El modo Desde cero permite financiar el campo por préstamo.

## Sistemas

- core, sky, climate y terrain gestionan el render, las estaciones y la pendiente.
- field usa celdas de dos metros, crecimiento e instancias de cultivo. La cebada, el trigo, el maíz y el arroz comparten un modelo vegetal simplificado.
- drive, guidance y camera convierten teclado, tacto y mando en dirección y velocidad. El ayudante cubre una pasada. Girar o frenar cancela la asistencia.
- vehicle y effects modelan una máquina genérica con tres implementos, suciedad, luces y las últimas 700 marcas de ruedas.
- main ejecuta física a paso fijo de 1/60 s y render adaptativo. El paso de simulación no garantiza la frecuencia de pantalla.
- farm y production gestionan partidas, inventario, transacciones y recetas. Ganadería, bosque y paneles funcionan desde el menú. No hay servidor multijugador.

## Pruebas

Con Node 24 ejecutar `node tests/economy.mjs`. Para la prueba de integración usar el servidor local en el puerto 3000, Python con Playwright y Chromium en /usr/bin/chromium. Ejecutar `python3 tests/browser.py` en un entorno de pruebas aislado. Se renderiza el arranque con SwiftShader, se acelera la simulación sin dibujar los fotogramas intermedios y se verifica la persistencia. No es un benchmark de GPU.
