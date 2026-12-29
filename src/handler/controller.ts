import { crearClienteSchema, editarClienteSchema, filtrosClienteSchema, ClienteService, CargueService, cargueSchema } from '@poseidon/core';
import { body, ok, rutasMaestro } from '../api/shared/controller.js';
import type { Route, RouteContext } from '../api/shared/handler.js';

const servicio = ({ repos }: RouteContext) => new ClienteService(repos);

export const routes: Route[] = [
  ...rutasMaestro('/v1/clientes', servicio, {
    crear: crearClienteSchema,
    editar: editarClienteSchema,
    filtros: filtrosClienteSchema,
  }),
  {
    method: 'POST',
    path: '/v1/clientes/cargue',
    rol: 'despachador',
    idempotent: true,
    handle: async (c) => ok(await new CargueService(c.repos).clientes(body(c, cargueSchema))),
  },
];
