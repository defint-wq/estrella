import mongoose, { type Model } from "mongoose";
import type { IServiceDocument } from "../../../@types/Service.js";
import { serviceSchema } from "../definition/service.js";

export const loadServiceModel = () =>
  mongoose.model<IServiceDocument, Model<IServiceDocument>>(
    "Service",
    serviceSchema,
    "services",
  );
