import { SetMetadata } from "@nestjs/common";
import { ROUTE_METADATA } from "../../modules/auth/constants/route-metadata.js";
export const PublicRoute = () => SetMetadata(ROUTE_METADATA.public, true);
