import test from 'node:test';
import assert from 'node:assert/strict';
import { permiteActualizacion } from '../src/utils/actualizacionSondas.js';

test('actualización solo en monitoreo visible e inactivo', () => {
  const base={pagina:'mapa',visible:true,cargando:false,modal:false,retirando:false};
  for (const pagina of ['inicio','mapa','calidad','alertas'])
    assert.equal(permiteActualizacion({...base,pagina}),true);
  for (const cambio of [{visible:false},{cargando:true},{modal:true},{retirando:true},{pagina:'reportes'},{pagina:'usuarios'}])
    assert.equal(permiteActualizacion({...base,...cambio}),false);
});
