import type { Document, Types } from "mongoose";

export interface IService {
  name: string;
  price: number;
  isActive: boolean;
}

export interface IServiceDocument extends IService, Document {
  _id: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}
