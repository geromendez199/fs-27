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

## Biblioteca agrícola CC0

Fuente: [kayquer/agribusiness-agriculture-3d-props](https://github.com/kayquer/agribusiness-agriculture-3d-props), licencia CC0-1.0.

Se descargaron modelos GLB livianos para el entorno y referencias visuales agrícolas. Se muestran como maquinaria estacionada y decoración, mientras la conducción y las físicas siguen usando el catálogo procedural.

- `combine_harvester.glb`
- `tractor_with_grain_cart.glb`
- `tractor_with_open_planter.glb`
- `self_propelled_sprayer.glb`
- `machinery_shed_workshop.glb`
- `grain_silo_battery.glb`
- `silo_bag.glb`
- `farmhouse_with_veranda.glb`
- `cattle_feedlot.glb`

Los mods de KingMods y de otros portales de Farming Simulator no se redistribuyen automáticamente. Cada mod puede tener licencia propia, restricciones de reempaquetado, assets de marcas o enlaces de descarga que no autorizan integrarlo en FS-27. Para incorporarlos legalmente haría falta una licencia explícita del autor o que el archivo indique una licencia compatible.

## Vehículos, animales y personaje CC0

Fuente: [mintdotgg/free-3d-models](https://github.com/mintdotgg/free-3d-models), licencia CC0-1.0. Todos los archivos fueron seleccionados del `catalog.json` y están por debajo de 2 MB.

- `blue-pickup-truck.glb` · referencia visual para Raptor.
- `compact-pickup-truck.glb` · referencia visual para Hilux.
- `black-city-car.glb` · referencia visual para Yaris.
- `low-poly-tractor.glb` · fallback agrícola adicional.
- `farmer-in-overalls.glb` · personaje de granjero.
- `dorper-sheep.glb`, `berkshire-pig.glb`, `farm-chicken.glb` · animales de corral.

Fuente: [trebeljahr/quaternius-showcase](https://github.com/trebeljahr/quaternius-showcase), licencia MIT del showcase y assets gratuitos de Quaternius.

- `cow.glb`, `bull.glb`, `horse.glb`, `alpaca.glb` · animales de estancia.

Estos assets se cargan como props reales del mundo y tienen normalización de escala, base Y=0, sombras, reflejos y fallback procedural. La simulación de conducción continúa usando las máquinas del catálogo original.
