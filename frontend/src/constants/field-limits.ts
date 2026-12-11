export const FIELD_LIMITS = {
  issueTitle: { min: 3, max: 120 },
  description: 2000,
  comment: 1000,
  name: { min: 1, max: 80 },
  email: 254,
  password: { min: 8, max: 128 },
  projectName: { min: 1, max: 500 },
  projectDescription: 500,
  search: 120,
  invitationLink: 512,
} as const;
