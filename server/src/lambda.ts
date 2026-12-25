import serverlessHttp from "serverless-http";
import { buildApp } from "./app";

/** AWS Lambda entrypoint (API Gateway HTTP API). Deployed via infra/ (SST). */
export const handler = serverlessHttp(buildApp());
