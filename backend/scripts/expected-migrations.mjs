// Keep the verification contract independent of TypeORM discovery so an omitted migration fails CI.
export const expectedMigrations = Object.freeze([
  "PublicCatalog1795435200000",
  "CustomerAccounts1795478400000",
  "CustomerInquiries1795521600000",
  "StaffInquiryWorkflow1795525200000",
  "ContentWorkspace1795532400000",
  "StaffSecurity1795608000000",
  "OperationalLimits1795611600000",
  "EmailCodes1795942800000",
  "StoreLocator1796983200000",
  "GermanEditorialLabels1797069600000",
]);
