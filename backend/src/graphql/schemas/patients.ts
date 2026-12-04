export const types = () => `
    scalar DateTime

    enum SexStatus {
        MALE
        FEMALE
    }

    enum AppointmentStatus {
        SCHEDULED
        COMPLETED
        CANCELLED
    }

    enum PaymentStatus {
        PAID
        UNPAID
        PENDING
    }

    enum EmployeeRole {
        ADMIN
        RECEPTION
        DOCTOR
    }

    type AppointmentServiceLine {
        serviceId: ID!
        name: String!
        price: Float!
    }

    type Service {
        _id: ID!
        name: String!
        price: Float!
        isActive: Boolean!
    }

    type BankSettings {
        bankName: String!
        accountNumber: String!
        accountHolderName: String!
    }

    type Appointment {
        _id: ID!
        doctorId: ID
        startTime: DateTime!
        endTime: DateTime!
        doctorName: String!  
        status: AppointmentStatus
        diagnosis: String
        diagnosisCode: String
        diagnosisName: String
        examinationNotes: String
        symptoms: String
        treatment: String
        services: [AppointmentServiceLine!]
        totalAmount: Float
        paymentStatus: PaymentStatus
    }

    type Patient {
        _id: ID!
        registrationNumber: String!
        firstName: String!
        lastName: String!
        age: Int!
        sex: SexStatus
        appointments: [Appointment]
    }

    type PageInfo {
        totalPages: Int
        currentPage: Int
        hasNextPage: Boolean
        hasPreviousPage: Boolean
    }

    type PatientsListResponse {
        list: [Patient]
        pageInfo: PageInfo
        totalCount: Int
    }

    type AppointmentSearchResult {
        _id: ID!
        doctorId: ID
        startTime: DateTime!
        endTime: DateTime!
        doctorName: String!
        status: AppointmentStatus
        diagnosis: String
        diagnosisCode: String
        diagnosisName: String
        examinationNotes: String
        symptoms: String
        treatment: String
        services: [AppointmentServiceLine!]
        totalAmount: Float
        paymentStatus: PaymentStatus
        patientName: String!
        registrationNumber: String!
        patientAge: Int
        patientGender: SexStatus
    }

    type AppointmentListResponse {
        list: [AppointmentSearchResult]
        pageInfo: PageInfo
        totalCount: Int
    }

    type Diagnosis {
        code: String!
        name: String!
        label: String!
    }

    type DiagnosisSearchResponse {
        list: [Diagnosis!]!
        pageInfo: PageInfo!
        totalCount: Int!
    }

    type FinancialReportAppointment {
        _id: ID!
        startTime: DateTime!
        endTime: DateTime!
        patientName: String!
        doctorName: String!
        services: [AppointmentServiceLine!]!
        totalAmount: Float!
        paymentStatus: PaymentStatus
    }

    type Employee {
        _id: ID!
        name: String!
        firstName: String!
        lastName: String!
        age: Int!
        gender: SexStatus!
        dateOfBirth: DateTime
        avatar: String
        phone: String!
        email: String
        registerNumber: String!
        username: String!
        role: EmployeeRole!
    }
`;

const patientParams = `
    registrationNumber: String!
    firstName: String!
    lastName: String!
    age: Int!
    sex: String
`;

const appointmentParams = `
    patientId: ID!
    doctorId: ID!
    startTime: DateTime!  
    endTime: DateTime!
    diagnosis: String
`;

const employeeCreateParams = `
    firstName: String!
    lastName: String!
    phone: String!
    email: String
    registerNumber: String!
    username: String!
    password: String!
    role: EmployeeRole!
`;

const employeeUpdateParams = `
    firstName: String
    lastName: String
    phone: String
    email: String
    username: String
    registerNumber: String
    avatar: String
    role: EmployeeRole
`;

const profileUpdateParams = `
    firstName: String
    lastName: String
    phone: String
    password: String
    avatar: String
`;

export const queries = `
    patients(page: Int, perPage: Int, search: String): PatientsListResponse!
    appointments(page: Int, perPage: Int, search: String, status: AppointmentStatus): AppointmentListResponse!
    financialReport(startDate: DateTime, endDate: DateTime, paymentStatus: PaymentStatus, search: String): [FinancialReportAppointment!]!
    diagnoses(search: String, page: Int, perPage: Int): DiagnosisSearchResponse!
    employees(role: EmployeeRole): [Employee!]!
    me: Employee!
    services(activeOnly: Boolean): [Service!]!
    bankSettings: BankSettings
`;

export const mutations = `
    patientAdd(${patientParams}): Patient
    patientEdit(_id: ID!, ${patientParams}): Patient
    patientRemove(ids: [ID!]!): String!

    appointmentAdd(
        ${appointmentParams}
        serviceIds: [ID!]
        totalAmount: Float
        paymentStatus: PaymentStatus
    ): Appointment
    appointmentPaymentStatusUpdate(
        appointmentId: ID!
        paymentStatus: PaymentStatus!
    ): Appointment!
    appointmentEdit(_id: ID!, ${appointmentParams}): Appointment
    appointmentRemove(_id: ID!): String

    appointmentComplete(
        appointmentId: ID!
        diagnosis: String!
        diagnosisCode: String
        diagnosisName: String
        examinationNotes: String
        symptoms: String
        treatment: String
    ): Appointment
    appointmentCancel(appointmentId: ID!): Appointment

    serviceAdd(name: String!, price: Float!): Service!
    serviceUpdate(_id: ID!, name: String!, price: Float!, isActive: Boolean!): Service!
    serviceRemove(_id: ID!): String!
    bankSettingsUpdate(
        bankName: String!
        accountNumber: String!
        accountHolderName: String!
    ): BankSettings!

    createEmployee(${employeeCreateParams}): Employee
    employeeAdd(${employeeCreateParams}): Employee
    updateEmployee(_id: ID!, ${employeeUpdateParams}): Employee!
    deleteEmployee(_id: ID!): String!
    updateMyProfile(${profileUpdateParams}): Employee!
    employeeProfileUpdate(${profileUpdateParams}): Employee!
`;