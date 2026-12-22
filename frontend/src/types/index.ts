export type Role = string;

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  phone?: string | null;
  employeeId: string | null;
  avatar?: string | null;
  isActive: boolean;
  lastLoginAt?: string | null;
  createdAt?: string;
  permissions: string[];
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface ManagedUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  phone?: string | null;
  employeeId: string | null;
  avatar?: string | null;
  isActive: boolean;
  lastLoginAt?: string | null;
  createdAt?: string;
  permissions: string[];
}

export interface RoleDef {
  _id: string;
  name: string;
  description: string;
  permissions: string[];
  isSystem: boolean;
  userCount: number;
  createdAt?: string;
}

export interface PermissionDef {
  id: string;
  label: string;
  module: string;
}

export type InvitationStatus = 'Pending' | 'Accepted' | 'Rejected' | 'Cancelled' | 'Expired';

export interface Invitation {
  _id: string;
  name: string;
  email: string;
  role: Role;
  employeeId?: string;
  status: InvitationStatus;
  expiresAt: string;
  invitedByName: string;
  invitedBy?: string;
  acceptedAt?: string | null;
  rejectedAt?: string | null;
  createdAt?: string;
}

export interface Employee {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  dob: string;
  gender: 'Male' | 'Female' | 'Other';
  address: string;
  emergencyContact: {
    name: string;
    relationship: string;
    phone: string;
  };
  employeeId: string;
  department: string;
  designation: string;
  employmentType: 'Full-Time' | 'Part-Time' | 'Contract' | 'Intern';
  joiningDate: string;
  reportingManagerId: string;
  salary: number;
  status: 'Active' | 'Onboarding' | 'Offboarding' | 'Archived';
}

export type ShiftType = 'Morning' | 'Evening' | 'Night' | 'Flexible' | 'Custom';

export interface Roster {
  id: string;
  employeeIds: string[];
  department: string;
  shiftType: ShiftType;
  startTime: string;
  endTime: string;
  location: string;
  date: string; // YYYY-MM-DD
  recurring: boolean;
}

export interface Attendance {
  id: string;
  employeeId: string;
  checkInTime: string; // ISO string
  locationType: 'Onsite' | 'WFH';
  checkOutTime?: string; // ISO string
  date: string; // YYYY-MM-DD
  status: 'Present' | 'Late' | 'Half Day' | 'Absent' | 'Leave' | 'Holiday';
  workingHours?: number;
}

export interface OnboardingProfile {
  id: string;
  personalDetails: {
    firstName: string;
    lastName: string;
    dob: string;
    gender: 'Male' | 'Female' | 'Other';
    phone: string;
    email: string;
    address: string;
    emergencyContact: string;
  };
  employmentInfo: {
    employeeId: string;
    department: string;
    designation: string;
    employmentType: string;
    joiningDate: string;
    reportingManagerId: string;
    salary: number;
  };
  documents: {
    citizenshipVerified: boolean;
    passportVerified: boolean;
    contractSigned: boolean;
    bankDetailsSubmitted: boolean;
  };
  assetsAllocated: {
    laptop: boolean;
    idCard: boolean;
    simCard: boolean;
    accessCard: boolean;
  };
  checklist: {
    emailCreated: boolean;
    payrollAdded: boolean;
    systemAccessGranted: boolean;
    trainingCompleted: boolean;
  };
  currentStep: number; // 0: Details, 1: Documents, 2: Assets, 3: Checklist, 4: Activate
  isCompleted: boolean;
  linkedEmployeeId?: string;
  activationStatus?: 'Pending' | 'Accepted' | 'Expired';
}

export interface OnboardingDecision {
  id: string;
  name: string;
  email: string;
  designation: string;
  status: 'Pending' | 'Accepted' | 'Expired';
  expiresAt: string;
}

export interface OffboardingProfile {
  id: string;
  employeeId: string;
  lastWorkingDay: string;
  reason: string;
  noticePeriod: number; // days
  feedback: string;
  clearanceStatus: {
    hr: 'Pending' | 'Approved' | 'Rejected';
    finance: 'Pending' | 'Approved' | 'Rejected';
    it: 'Pending' | 'Approved' | 'Rejected';
    operations: 'Pending' | 'Approved' | 'Rejected';
  };
  assetsReturned: {
    laptop: boolean;
    monitor: boolean;
    accessCard: boolean;
    simCard: boolean;
  };
  exitInterview: {
    companyFeedback: string;
    suggestions: string;
    rehireEligibility: 'Yes' | 'No' | 'Conditional';
  };
  currentStep: number; // 0: Request, 1: Clearance, 2: Assets, 3: Interview, 4: Archive
  isCompleted: boolean;
}

export interface SubTask {
  id: string;
  title: string;
  assignedToId: string[];
  assignedByName: string;
  status: 'Assigned' | 'Pending' | 'In Progress' | 'Awaiting Review' | 'Blocked' | 'Completed' | 'Cancelled';
  attachments: TaskAttachment[];
  createdAt?: string; // ISO string
  completedAt?: string | null;
  comments: TaskComment[];
}

export interface TaskAttachment {
  name: string;
  size: string;
  url: string;
}

export interface TaskComment {
  id: string;
  authorName: string;
  authorRole: string;
  text: string;
  createdAt: string;
  attachments: TaskAttachment[];
}

export interface Task {
  id: string;
  title: string;
  description: string;
  assignedToId: string[];
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  dueDate: string; // YYYY-MM-DD
  estimatedHours: number;
  status: 'Assigned' | 'Pending' | 'In Progress' | 'Awaiting Review' | 'Blocked' | 'Completed' | 'Cancelled';
  reviewStatus?: 'NONE' | 'PENDING' | 'APPROVED' | 'CHANGES_REQUESTED';
  completionSubmittedAt?: string | null;
  completionSubmittedBy?: string;
  reviewFeedback?: string;
  reviewedAt?: string | null;
  reviewedBy?: string;
  reviewHistory?: Array<{
    id: string;
    action: 'SUBMITTED' | 'QA_PASS' | 'QA_FAIL';
    actorId: string;
    actorName: string;
    feedback: string;
    createdAt: string;
  }>;
  attachments: TaskAttachment[];
  tags: string[];
  createdAt?: string; // ISO string
  completedAt?: string | null; // ISO string
  comments: TaskComment[];
  subTasks: SubTask[];
}

export interface ProjectMember {
  id: string;
  userId: string;
  name: string;
  email: string;
  role: 'owner' | 'admin' | 'member' | 'viewer';
  joinedAt: string;
}

export interface StageApproval {
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'SKIPPED';
  actionedAt?: string | null;
  actionedById?: string | null;
  actionedByName?: string | null;
  notes?: string;
}

export interface LeaveRequest {
  id: string;
  employeeId: string;
  employeeName: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  leaveType: 'Sick Leave' | 'Casual Leave' | 'Annual Leave' | 'Maternity/Paternity Leave' | 'Unpaid Leave';
  reason: string;
  status: 'Pending' | 'Pending Manager Approval' | 'Pending HR Approval' | 'Approved' | 'Rejected' | 'Cancelled';
  stage?: 'STAGE_1_MANAGER' | 'STAGE_2_HR' | 'COMPLETED';
  reportingManagerId?: string | null;
  managerApproval?: StageApproval;
  hrApproval?: StageApproval;
  createdAt: string; // ISO String
  actionedAt?: string; // ISO String
  managerNotes?: string;
  requestedDays?: number;
  netDeductibleDays?: number;
  excludedDays?: Array<{ adDate: string; reason: 'WEEKLY_OFF' | 'HOLIDAY'; holidayId?: string }>;
  correctionStatus?: 'NONE' | 'PENDING' | 'APPROVED' | 'REJECTED';
  correctionReason?: string;
  correctionRequestedAt?: string;
  correctionNotes?: string;
}

export interface Department {
  id: string;
  name: string;
  description: string;
  headEmployeeId: string | null;
  isActive: boolean;
  employeeCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface SystemNotification {
  id: string;
  title: string;
  message: string;
  type: 'attendance' | 'shift' | 'task' | 'hr' | 'leave';
  createdAt: string; // ISO string
  read: boolean;
  link?: string | null;
}

export interface Job {
  id: string;
  title: string;
  department: string;
  location: string;
  employmentType: 'Full-Time' | 'Part-Time' | 'Contract' | 'Intern';
  openings: number;
  salaryMin?: number;
  salaryMax?: number;
  description?: string;
  requirements?: string;
  status: 'Open' | 'On Hold' | 'Closed' | 'Filled';
}

export interface JobApplication {
  id: string;
  jobId?: string;
  candidateName: string;
  email: string;
  phone: string;
  roleApplied: string;
  stage: 'Applied' | 'Screening' | 'Technical Round' | 'Manager Round' | 'HR Round' | 'Offer Extended' | 'Hired' | 'Rejected';
  experienceYears: number;
  resumeUrl?: string;
  appliedDate: string; // YYYY-MM-DD
  rating: number; // 1-5
  source: string; // LinkedIn, Referral, etc.
  notes?: string;
}

export interface UpcomingInterview {
  id: string;
  applicationId: string;
  jobId?: string;
  candidateName: string;
  roleApplied: string;
  interviewDate: string; // YYYY-MM-DD
  interviewTime: string; // HH:MM
  interviewType: 'Screening' | 'Technical Coding' | 'System Design' | 'Cultural Fit' | 'HR Round' | 'Executive Loop';
  interviewers: string[];
  meetingLink?: string;
  status: 'Scheduled' | 'Completed' | 'Cancelled' | 'No Show';
  notes?: string;
}

export type InventoryCategory =
  | 'Laptop'
  | 'Desktop'
  | 'Monitor'
  | 'Keyboard'
  | 'Mouse'
  | 'Audio'
  | 'Networking'
  | 'Storage & Drives'
  | 'Accessories & Cables'
  | 'Other';

export type ItemCondition = 'New' | 'Good' | 'Used' | 'Damaged' | 'Under Maintenance';

export type AvailabilityStatus = 'Available' | 'Unavailable' | 'Out of Stock';

export interface InventoryItem {
  id: string;
  name: string;
  sku: string;
  serialNumber?: string;
  category: InventoryCategory;
  brand: string;
  model: string;
  quantity: number;
  minStockAlert?: number;
  condition: ItemCondition;
  availability: AvailabilityStatus;
  unitPrice?: number;
  purchaseDate?: string | null;
  image?: string;
  location?: string;
  notes?: string;
  createdBy?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface InventoryStats {
  totalProducts: number;
  totalStockQuantity: number;
  totalEstimatedValue: number;
  availableItems: number;
  availableQuantity: number;
  unavailableItems: number;
  unavailableQuantity: number;
  outOfStockItems: number;
  damagedItems: number;
  underMaintenanceItems: number;
  newItems: number;
  goodItems: number;
  usedItems: number;
  lowStockItems: number;
  byCategory: Array<{
    category: InventoryCategory;
    count: number;
    totalQuantity: number;
    totalValue?: number;
  }>;
  byCondition: Array<{
    condition: ItemCondition;
    count: number;
    totalQuantity: number;
  }>;
}

export type SubscriptionCategory =
  | 'SaaS'
  | 'Cloud Infrastructure'
  | 'Design & Creative'
  | 'Productivity'
  | 'Developer Tools'
  | 'Security & Compliance'
  | 'Communication'
  | 'Domain & SSL'
  | 'Other';

export type BillingCycle = 'Monthly' | 'Quarterly' | 'Yearly' | 'One-Time';

export type SubscriptionStatus = 'Active' | 'Trial' | 'Paused' | 'Cancelled';

export type SubscriptionCurrency = 'NPR' | 'USD';

export type RenewalAlertState = 'healthy' | 'expiring_soon' | 'expired' | 'inactive';

export interface SubscriptionItem {
  id: string;
  name: string;
  vendor: string;
  plan: string;
  category: SubscriptionCategory;
  cost: number;
  currency: SubscriptionCurrency;
  billingCycle: BillingCycle;
  seats: number;
  startDate?: string | null;
  renewalDate?: string | null;
  expiryDate?: string | null;
  effectiveRenewalDate?: string | null;
  renewalAlertDays: number;
  autoRenew: boolean;
  status: SubscriptionStatus;
  assignedTo?: string;
  billingEmail?: string;
  notes?: string;
  daysUntilRenewal?: number | null;
  renewalAlertState?: RenewalAlertState;
  createdBy?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface SubscriptionAlertPreview {
  id: string;
  name: string;
  vendor: string;
  plan: string;
  effectiveRenewalDate: string | null;
  daysUntilRenewal: number | null;
  renewalAlertState: RenewalAlertState;
  autoRenew: boolean;
}

export interface SubscriptionStats {
  totalSubscriptions: number;
  activeCount: number;
  trialCount: number;
  pausedCount: number;
  cancelledCount: number;
  expiringSoonCount: number;
  expiredCount: number;
  attentionCount: number;
  totalSeats: number;
  monthlySpendByCurrency: Record<SubscriptionCurrency, number>;
  upcomingAlerts: SubscriptionAlertPreview[];
}

