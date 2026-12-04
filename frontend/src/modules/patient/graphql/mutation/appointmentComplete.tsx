import { gql } from "@apollo/client";

export const APPOINTMENT_COMPLETE = gql`
  mutation CompleteAppointment(
    $appointmentId: ID!
    $diagnosis: String!
    $diagnosisCode: String
    $diagnosisName: String
    $examinationNotes: String
    $symptoms: String
    $treatment: String
  ) {
    appointmentComplete(
      appointmentId: $appointmentId
      diagnosis: $diagnosis
      diagnosisCode: $diagnosisCode
      diagnosisName: $diagnosisName
      examinationNotes: $examinationNotes
      symptoms: $symptoms
      treatment: $treatment
    ) {
      _id
      status
      diagnosis
      diagnosisCode
      diagnosisName
      examinationNotes
      symptoms
      treatment
    }
  }
`;