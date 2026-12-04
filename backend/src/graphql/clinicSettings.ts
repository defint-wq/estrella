import { GraphQLError } from "graphql";
import mongoose from "mongoose";
import type { IContext } from "../../connectionResolver.js";
import { requireRoles } from "../auth/session.js";

const validateService = (name: string, price: number) => {
  if (!name.trim() || !Number.isFinite(price) || price < 0) {
    throw new GraphQLError("Үйлчилгээний нэр болон үнэ зөв оруулна уу.", {
      extensions: { code: "BAD_USER_INPUT" },
    });
  }
};

export const clinicSettingsQueries = {
  services: async (
    _parent: unknown,
    args: { activeOnly?: boolean },
    context: IContext,
  ) => {
    requireRoles(context.authUser, "ADMIN", "RECEPTION");
    return context.models.Services.find(
      args.activeOnly ? { isActive: true } : {},
    )
      .sort({ name: 1 })
      .lean();
  },

  bankSettings: async (
    _parent: unknown,
    _args: unknown,
    context: IContext,
  ) => {
    requireRoles(context.authUser, "ADMIN", "RECEPTION");
    return context.models.BankSettings.findOne({ key: "clinic" }).lean();
  },
};

export const clinicSettingsMutations = {
  serviceAdd: async (
    _parent: unknown,
    args: { name: string; price: number },
    context: IContext,
  ) => {
    requireRoles(context.authUser, "ADMIN");
    validateService(args.name, args.price);
    return context.models.Services.create({
      name: args.name.trim(),
      price: args.price,
      isActive: true,
    });
  },

  serviceUpdate: async (
    _parent: unknown,
    args: { _id: string; name: string; price: number; isActive: boolean },
    context: IContext,
  ) => {
    requireRoles(context.authUser, "ADMIN");
    if (!mongoose.Types.ObjectId.isValid(args._id)) {
      throw new GraphQLError("Үйлчилгээний ID буруу байна.", {
        extensions: { code: "BAD_USER_INPUT" },
      });
    }
    validateService(args.name, args.price);
    const service = await context.models.Services.findByIdAndUpdate(
      args._id,
      {
        $set: {
          name: args.name.trim(),
          price: args.price,
          isActive: args.isActive,
        },
      },
      { new: true, runValidators: true },
    );
    if (!service) {
      throw new GraphQLError("Үйлчилгээ олдсонгүй.", {
        extensions: { code: "NOT_FOUND" },
      });
    }
    return service;
  },

  serviceRemove: async (
    _parent: unknown,
    args: { _id: string },
    context: IContext,
  ) => {
    requireRoles(context.authUser, "ADMIN");
    if (!mongoose.Types.ObjectId.isValid(args._id)) {
      throw new GraphQLError("Үйлчилгээний ID буруу байна.", {
        extensions: { code: "BAD_USER_INPUT" },
      });
    }
    const result = await context.models.Services.deleteOne({ _id: args._id });
    if (result.deletedCount !== 1) {
      throw new GraphQLError("Үйлчилгээ олдсонгүй.", {
        extensions: { code: "NOT_FOUND" },
      });
    }
    return "Үйлчилгээ устгагдлаа.";
  },

  bankSettingsUpdate: async (
    _parent: unknown,
    args: {
      bankName: string;
      accountNumber: string;
      accountHolderName: string;
    },
    context: IContext,
  ) => {
    requireRoles(context.authUser, "ADMIN");
    const bankName = args.bankName.trim();
    const accountNumber = args.accountNumber.trim();
    const accountHolderName = args.accountHolderName.trim();
    if (!bankName || !accountNumber || !accountHolderName) {
      throw new GraphQLError("Дансны бүх мэдээллийг бөглөнө үү.", {
        extensions: { code: "BAD_USER_INPUT" },
      });
    }
    return context.models.BankSettings.findOneAndUpdate(
      { key: "clinic" },
      {
        $set: { bankName, accountNumber, accountHolderName },
        $setOnInsert: { key: "clinic" },
      },
      { new: true, upsert: true, runValidators: true },
    );
  },
};
