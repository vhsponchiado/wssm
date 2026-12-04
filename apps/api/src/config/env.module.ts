import { Global, Module } from "@nestjs/common";

import { ENV, loadEnvironment } from "./env.js";

@Global()
@Module({
  providers: [{ provide: ENV, useFactory: loadEnvironment }],
  exports: [ENV],
})
export class EnvModule {}
