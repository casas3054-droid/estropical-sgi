// Rutas HTTP concentradas en un archivo para simplificar el explorador de VS Code.
const express = require('express');
const { authRequired, allowRoles } = require('./seguridad');

function registrarRutas(app) {
  // /api/auth - módulo acceso
  {
    const controller = require('./acceso');
    const router = express.Router();
    router.post('/login', controller.post_login);
    router.get('/me', authRequired, controller.get_me);
    app.use('/api/auth', router);
  }

  // /api/dashboard - módulo inicio
  {
    const controller = require('./inicio');
    const router = express.Router();
    router.get('/', authRequired, controller.get_root);
    router.get('/search', authRequired, controller.get_search);
    app.use('/api/dashboard', router);
  }

  // /api/clients - módulo clientes
  {
    const controller = require('./clientes');
    const router = express.Router();
    router.get('/', authRequired, controller.get_root);
    router.post('/', authRequired, allowRoles('ADMIN','AGENTE'), controller.post_root);
    router.put('/:id', authRequired, controller.put_id);
    app.use('/api/clients', router);
  }

  // /api/providers - módulo proveedores
  {
    const controller = require('./proveedores');
    const router = express.Router();
    router.get('/', authRequired, controller.get_root);
    router.post('/', authRequired, allowRoles('ADMIN','AGENTE'), controller.post_root);
    router.put('/:id', authRequired, allowRoles('ADMIN','AGENTE'), controller.put_id);
    app.use('/api/providers', router);
  }

  // /api/services - módulo servicios
  {
    const controller = require('./servicios');
    const router = express.Router();
    router.get('/', authRequired, controller.get_root);
    router.post('/', authRequired, allowRoles('ADMIN','AGENTE'), controller.post_root);
    router.put('/:id', authRequired, allowRoles('ADMIN','AGENTE'), controller.put_id);
    app.use('/api/services', router);
  }

  // /api/quotations - módulo cotizaciones
  {
    const controller = require('./cotizaciones');
    const router = express.Router();
    router.get('/', authRequired, controller.get_root);
    router.get('/:id', authRequired, controller.get_id);
    router.post('/', authRequired, allowRoles('ADMIN','AGENTE'), controller.post_root);
    router.put('/:id/status', authRequired, allowRoles('ADMIN','AGENTE'), controller.put_id_status);
    app.use('/api/quotations', router);
  }

  // /api/reservations - módulo reservas
  {
    const controller = require('./reservas');
    const router = express.Router();
    router.get('/', authRequired, controller.get_root);
    router.post('/from-quotation/:id', authRequired, allowRoles('ADMIN','AGENTE'), controller.post_from_quotation_id);
    router.put('/:id/status', authRequired, allowRoles('ADMIN','AGENTE'), controller.put_id_status);
    app.use('/api/reservations', router);
  }

  // /api/payments - módulo pagos
  {
    const controller = require('./pagos');
    const router = express.Router();
    router.get('/', authRequired, controller.get_root);
    router.post('/', authRequired, allowRoles('ADMIN','AGENTE'), controller.post_root);
    router.put('/:id/status', authRequired, allowRoles('ADMIN','AGENTE'), controller.put_id_status);
    app.use('/api/payments', router);
  }

  // /api/recommendations - módulo recomendaciones
  {
    const controller = require('./recomendaciones');
    const router = express.Router();
    router.get('/', authRequired, controller.get_root);
    router.post('/generate/:clientId', authRequired, allowRoles('ADMIN','AGENTE'), controller.post_generate_clientId);
    app.use('/api/recommendations', router);
  }

  // /api/reports - módulo reportes
  {
    const controller = require('./reportes');
    const router = express.Router();
    router.get('/summary', authRequired, allowRoles('ADMIN','AGENTE'), controller.get_summary);
    router.get('/reservations.csv', authRequired, allowRoles('ADMIN','AGENTE'), controller.get_reservations_csv);
    app.use('/api/reports', router);
  }

  // /api/admin - módulo administracion
  {
    const controller = require('./administracion');
    const router = express.Router();
    router.use(authRequired,allowRoles('ADMIN'));
    router.get('/roles', controller.get_roles);
    router.get('/users', controller.get_users);
    router.post('/users', controller.post_users);
    router.put('/users/:id/status', controller.put_users_id_status);
    router.get('/audit', controller.get_audit);
    app.use('/api/admin', router);
  }

}

module.exports = { registrarRutas };
