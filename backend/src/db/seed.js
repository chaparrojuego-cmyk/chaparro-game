const db = require('./database');

console.log('🌳 Sembrando datos iniciales del Chaparro de la Vega...');

// ============================================
// MISIONES INICIALES
// ============================================
const misiones = [
  {
    id: 'mision_primeros_100',
    titulo: 'Primer brote',
    descripcion: 'Consigue tus primeras 100 bellotas',
    tipo: 'clics_totales',
    objetivo: 100,
    recompensa: 50,
    orden: 1
  },
  {
    id: 'mision_1000_bellotas',
    titulo: 'Raíces fuertes',
    descripcion: 'Consigue 1.000 bellotas en total',
    tipo: 'clics_totales',
    objetivo: 1000,
    recompensa: 200,
    orden: 2
  },
  {
    id: 'mision_10000_bellotas',
    titulo: 'Copa frondosa',
    descripcion: 'Consigue 10.000 bellotas en total',
    tipo: 'clics_totales',
    objetivo: 10000,
    recompensa: 1500,
    orden: 3
  },
  {
    id: 'mision_50000_bellotas',
    titulo: 'Guardián del Chaparro',
    descripcion: 'Consigue 50.000 bellotas en total',
    tipo: 'clics_totales',
    objetivo: 50000,
    recompensa: 5000,
    orden: 4
  },
  {
    id: 'mision_clics_diarios_500',
    titulo: 'Visita diaria',
    descripcion: 'Consigue 500 bellotas hoy',
    tipo: 'clics_diarios',
    objetivo: 500,
    recompensa: 100,
    orden: 5
  },
  {
    id: 'mision_invitar_1_amigo',
    titulo: 'Comparte el legado',
    descripcion: 'Invita a 1 amigo a la mini app',
    tipo: 'invitar_amigos',
    objetivo: 1,
    recompensa: 500,
    orden: 6
  },
  {
    id: 'mision_invitar_5_amigos',
    titulo: 'Embajador del árbol milenario',
    descripcion: 'Invita a 5 amigos a la mini app',
    tipo: 'invitar_amigos',
    objetivo: 5,
    recompensa: 3000,
    orden: 7
  },
  {
    id: 'mision_primer_kit',
    titulo: 'Bien equipado',
    descripcion: 'Compra tu primer kit en la tienda',
    tipo: 'comprar_kit',
    objetivo: 1,
    recompensa: 300,
    orden: 8
  }
];

const insertMision = db.prepare(`
  INSERT OR REPLACE INTO misiones (id, titulo, descripcion, tipo, objetivo, recompensa, activa, orden)
  VALUES (@id, @titulo, @descripcion, @tipo, @objetivo, @recompensa, 1, @orden)
`);

for (const m of misiones) insertMision.run(m);
console.log(`✅ ${misiones.length} misiones insertadas`);

// ============================================
// KITS DE LA TIENDA
// ============================================
const kits = [
  {
    id: 'kit_bellota_dorada',
    nombre: 'Bellota Dorada',
    descripcion: 'Suma 1.000 bellotas al instante',
    tipo_efecto: 'bellotas_instantaneas',
    valor_efecto: 1000,
    duracion_horas: null,
    precio_stars: 50,
    precio_tron: 0.5,
    orden: 1
  },
  {
    id: 'kit_doble_cosecha_24h',
    nombre: 'Doble Cosecha (24h)',
    descripcion: 'Multiplica x2 las bellotas por clic durante 24 horas',
    tipo_efecto: 'multiplicador',
    valor_efecto: 2.0,
    duracion_horas: 24,
    precio_stars: 80,
    precio_tron: 0.8,
    orden: 2
  },
  {
    id: 'kit_triple_cosecha_24h',
    nombre: 'Triple Cosecha (24h)',
    descripcion: 'Multiplica x3 las bellotas por clic durante 24 horas',
    tipo_efecto: 'multiplicador',
    valor_efecto: 3.0,
    duracion_horas: 24,
    precio_stars: 150,
    precio_tron: 1.5,
    orden: 3
  },
  {
    id: 'kit_mano_firme',
    nombre: 'Mano Firme',
    descripcion: 'Aumenta permanentemente +1 bellota por clic',
    tipo_efecto: 'bellotas_por_clic',
    valor_efecto: 1,
    duracion_horas: null,
    precio_stars: 200,
    precio_tron: 2.0,
    orden: 4
  },
  {
    id: 'kit_saco_grande',
    nombre: 'Saco Grande de Bellotas',
    descripcion: 'Suma 5.000 bellotas al instante',
    tipo_efecto: 'bellotas_instantaneas',
    valor_efecto: 5000,
    duracion_horas: null,
    precio_stars: 220,
    precio_tron: 2.2,
    orden: 5
  }
];

const insertKit = db.prepare(`
  INSERT OR REPLACE INTO kits (id, nombre, descripcion, tipo_efecto, valor_efecto, duracion_horas, precio_stars, precio_tron, activo, orden)
  VALUES (@id, @nombre, @descripcion, @tipo_efecto, @valor_efecto, @duracion_horas, @precio_stars, @precio_tron, 1, @orden)
`);

for (const k of kits) insertKit.run(k);
console.log(`✅ ${kits.length} kits insertados`);

console.log('🌳 Listo. Base de datos inicializada.');
