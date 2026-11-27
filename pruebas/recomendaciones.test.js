const test = require('node:test');
const assert = require('node:assert/strict');
const { scoreService } = require('../modelos/motor-recomendaciones');

test('prioriza destino y presupuesto compatibles', () => {
  const result = scoreService(
    { destinos: 'Lima, Cusco', actividades: 'cultura', presupuesto: 1000 },
    { nombre: 'Paquete Lima cultural', destino: 'Lima', descripcion: 'cultura y museos', precio_base: 800 }
  );
  assert.ok(result.score >= 90);
});

test('penaliza servicio muy por encima del presupuesto', () => {
  const result = scoreService(
    { destinos: 'Lima', actividades: '', presupuesto: 500 },
    { nombre: 'Hotel premium', destino: 'Miami', descripcion: '', precio_base: 2000 }
  );
  assert.ok(result.score < 45);
});
