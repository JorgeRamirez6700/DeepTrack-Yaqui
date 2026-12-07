import test from 'node:test';
import assert from 'node:assert/strict';
import { crearGuardiaExportacion } from '../src/utils/guardiaExportacion.js';

test('cambio de contexto o desmontaje impide descarga obsoleta', async () => {
  const g=crearGuardiaExportacion();
  g.activar(); const a=g.ticket();
  assert.equal(g.vigente(a),true);
  g.invalidar(); assert.equal(g.vigente(a),false);
  g.activar(); const b=g.ticket();
  assert.equal(g.vigente(a),false);
  assert.equal(g.vigente(b),true);
  g.invalidar(); assert.equal(g.activa(),false);
});
