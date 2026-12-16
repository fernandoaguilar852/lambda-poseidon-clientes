import { crearClienteSchema, editarClienteSchema, filtrosClienteSchema, ClienteService } from '@poseidon/core';
import { rutasMaestro } from '../api/shared/controller.js';
import type { Route, RouteContext } from '../api/shared/handler.js';

const servicio = ({ repos }: RouteContext) => new ClienteService(repos);

export const routes: Route[] = [
  ...rutasMaestro('/v1/clientes', servicio, {
    crear: crearClienteSchema,
    editar: editarClienteSchema,
    filtros: filtrosClienteSchema,
  }),
];
