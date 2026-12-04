import { gql } from "@apollo/client";

export type PaymentStatus = "PAID" | "UNPAID" | "PENDING";

export interface ClinicService {
  _id: string;
  name: string;
  price: number;
  isActive: boolean;
}

export interface BankSettings {
  bankName: string;
  accountNumber: string;
  accountHolderName: string;
}

export const GET_CLINIC_SERVICES = gql`
  query GetClinicServices($activeOnly: Boolean) {
    services(activeOnly: $activeOnly) {
      _id
      name
      price
      isActive
    }
  }
`;

export const GET_BANK_SETTINGS = gql`
  query GetBankSettings {
    bankSettings {
      bankName
      accountNumber
      accountHolderName
    }
  }
`;

export const ADD_CLINIC_SERVICE = gql`
  mutation AddClinicService($name: String!, $price: Float!) {
    serviceAdd(name: $name, price: $price) {
      _id
      name
      price
      isActive
    }
  }
`;

export const UPDATE_CLINIC_SERVICE = gql`
  mutation UpdateClinicService(
    $_id: ID!
    $name: String!
    $price: Float!
    $isActive: Boolean!
  ) {
    serviceUpdate(
      _id: $_id
      name: $name
      price: $price
      isActive: $isActive
    ) {
      _id
      name
      price
      isActive
    }
  }
`;

export const REMOVE_CLINIC_SERVICE = gql`
  mutation RemoveClinicService($_id: ID!) {
    serviceRemove(_id: $_id)
  }
`;

export const UPDATE_BANK_SETTINGS = gql`
  mutation UpdateBankSettings(
    $bankName: String!
    $accountNumber: String!
    $accountHolderName: String!
  ) {
    bankSettingsUpdate(
      bankName: $bankName
      accountNumber: $accountNumber
      accountHolderName: $accountHolderName
    ) {
      bankName
      accountNumber
      accountHolderName
    }
  }
`;
