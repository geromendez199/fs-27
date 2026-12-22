# FS-27 · Assets externos

Los assets de esta carpeta se usan como decoración de mundo y tienen fallback procedural si no cargan. No reemplazan la lógica ni el catálogo de vehículos.

## Poly Haven

Fuente: [Poly Haven](https://polyhaven.com/) · licencia CC0 1.0 · descarga consultada desde la API pública de Poly Haven.

### Modelos glTF 1K

- `public/models/boulder_01/` · roca de entorno.
- `public/models/modular_chainlink_fence/` · tramo de cerco.
- `public/models/covered_car/` · vehículo cubierto decorativo para el galpón.

Los modelos se cargan mediante `modelLoader.js`, se normalizan a metros, apoyan su base en Y=0 y reciben sombras y reflejos. Si un archivo falla, el mundo continúa con la decoración procedural existente.

### Texturas PBR 1K

- `aerial_mud_1.jpg` · barro y rodadas.
- `grass_ground.jpg` · suelo natural.
- `stony_dirt_path.jpg` · ripio y camino.
- `asphalt_01.jpg` · asfalto.
- `box_profile_metal_sheet.jpg` · chapa acanalada.

Las texturas fueron descargadas en JPG 1K desde la API de materiales de Poly Haven. En esta iteración quedan disponibles como biblioteca PBR y los materiales existentes conservan su fallback procedural para no alterar la lógica del terreno.

## Vehículos y maquinaria

No se integraron modelos de tractores, cosechadoras o implementos de marcas reales porque no se encontró una descarga CC0 verificable y suficientemente liviana para distribuir desde GitHub Pages. Las 24 máquinas y 20 implementos continúan usando los modelos procedurales mejorados, sin perder ninguna entrada del concesionario.
