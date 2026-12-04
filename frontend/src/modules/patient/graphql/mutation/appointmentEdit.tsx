import { gql } from "@apollo/client";

export const APPOINTMENT_EDIT = gql`
  mutation AppointmentEdit(
    $_id: ID!
    $patientId: ID!
    $doctorId: ID!
    $startTime: DateTime!
    $endTime: DateTime!
    $diagnosis: String
  ) {
    appointmentEdit(
      _id: $_id
      patientId: $patientId
      doctorId: $doctorId
      startTime: $startTime
      endTime: $endTime
      diagnosis: $diagnosis
    ) {
      _id
      doctorId
      doctorName
      startTime
      endTime
      status
      diagnosis
    }
  }
`;
