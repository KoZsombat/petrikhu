import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "@petrikhu/contracts/zod";

extendZodWithOpenApi(z);
