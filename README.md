# Lambda clientes (Poseidon)

API HTTP del maestro de **clientes**: un cliente es un **tercero** que contrata transporte (generador de la carga) más
sus **condiciones comerciales** (objeto JSON libre: plazo de pago, contacto de facturación, notas). Función
`poseidon-clientes-prod`, handler `index.handler`, detrás de la API existente `poseidon-api-prod` con el autorizador JWT
de Cognito. **Autocontenida**. No publica en SQS.

## Endpoints
| Método y ruta | Rol | Notas |
|---|---|---|
| `GET /v1/clientes` | consulta | `pageSize` y `pageNumber` obligatorios; filtros `q` (nombre o documento del tercero) y `activo`; incluye el resumen del tercero |
| `POST /v1/clientes` | despachador | exige `Idempotency-Key`; el tercero debe existir y estar activo; un tercero = un cliente |
| `GET /v1/clientes/{id}` | consulta | |
| `PUT /v1/clientes/{id}` | despachador | `condiciones` **reemplaza** el objeto completo; no cambia el tercero |
| `DELETE /v1/clientes/{id}` | admin | baja lógica; 409 si tiene viajes abiertos |

Contrato completo en `swagger.yaml` (OpenAPI 3.0.3).

## Reglas a tener en cuenta
- `condiciones` debe ser un **objeto** JSON (no texto, número ni arreglo). No tiene un esquema fijo.
- A diferencia de conductores y terceros, crear o editar un cliente **no** deja nada pendiente de sincronizar con el
  RNDC: el cliente es un dato comercial interno.
- Un tercero activo es requisito para crear el cliente: primero se crea el tercero (`POST /v1/terceros`).

## Estructura
```
clientes/
├── template.yaml        SAM: función, rol, logs, integración y 5 rutas en la API EXISTENTE
├── samconfig.toml       parámetros de despliegue
├── swagger.yaml         CONTRATO OpenAPI (mantener al día)
├── package.json  tsconfig.json
├── postman/             colección y environment de pruebas
└── src/
    ├── handler/         index.ts (entrada) y controller.ts (RUTAS: aquí se agregan endpoints)
    ├── core/            clientes/service.ts (reglas), vehiculos/service.ts (estados de viaje abierto), shared/
    ├── db/  aws/  api/shared/
```

## Despliegue
Requisitos: Node >= 20, **SAM CLI >= 1.175** (`nodejs22.x`), permisos de CloudFormation, Lambda, IAM, API Gateway,
Logs y S3.
```bash
cd lambdas-fuentes/clientes
npm install
sam validate --lint
sam build          # compila src/ con esbuild en cada despliegue
sam deploy         # muestra el changeset y pide confirmación
```

## Agregar un endpoint
1. Regla en `src/core/clientes/service.ts` (validaciones con zod).
2. Ruta en `routes` de `src/handler/controller.ts` (`{ method, path, rol, idempotent?, handle }`).
3. **Agregar la ruta en `template.yaml`** (recurso `AWS::ApiGatewayV2::Route`, explícita por método; no usar `ANY`:
   una ruta `ANY` con JWT atrapa el `OPTIONS` del preflight CORS y responde 401).
4. **Actualizar `swagger.yaml`**.
5. `npm run build`, luego `sam build && sam deploy`.

## Probar con Postman
Importar `postman/poseidon-clientes.postman_collection.json` y `postman/poseidon.postman_environment.json`. El token
(ID token de Cognito) se obtiene con <https://github.com/fernandoaguilar852/toool-token-poseidon>
(`node token.mjs <email> --refresh`); pegar el *refresh token* en `refreshToken`. Guardar en `terceroId` el id de un
tercero activo y, tras crear un cliente, su id en `clienteId`. **Los tokens son credenciales: no compartirlos ni
subirlos al repositorio.**

## Notas
- **Código recuperado** del source map del bundle entregado. El bundle compilado desde `src/` responde igual que el
  original (21 casos contra la BD real, sin escrituras). No venían los archivos de **tipos** (`model.ts`, `schema.ts`):
  `src/db/schema.ts` es un reemplazo mínimo y no hay chequeo con `tsc`.
- Cada lambda lleva su copia de `api/ core/ db/ aws/`; considerar un paquete compartido más adelante.
