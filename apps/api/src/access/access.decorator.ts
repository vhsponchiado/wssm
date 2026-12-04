import { SetMetadata } from "@nestjs/common";

import type { AccessLevel } from "./access.types.js";

export const ACCESS_KEY = "access";
/** Nível mínimo da rota. Sem o decorator, a rota exige administrador. */
export const Access = (level: AccessLevel) => SetMetadata(ACCESS_KEY, level);
