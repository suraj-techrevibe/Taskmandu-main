import { Employee, Roster, Attendance, OnboardingProfile, OffboardingProfile, Task, SystemNotification, LeaveRequest, JobApplication, UpcomingInterview } from '../types';

export const DEFAULT_EMPLOYEES: Employee[] = [
  {
    id: 'emp-101',
    firstName: 'Alex',
    lastName: 'Rivera',
    email: 'alex.rivera@company.com',
    phone: '+1 (555) 123-4567',
    dob: '1993-04-12',
    gender: 'Male',
    address: '456 Pine Ave, San Francisco, CA',
    emergencyContact: {
      name: 'Maria Rivera',
      relationship: 'Spouse',
      phone: '+1 (555) 987-6543'
    },
    employeeId: 'EMP-101',
    department: 'Engineering',
    designation: 'Senior Software Engineer',
    employmentType: 'Full-Time',
    joiningDate: '2022-03-15',
    reportingManagerId: 'emp-103', // David Vance
    salary: 115000,
    status: 'Active'
  },
  {
    id: 'emp-102',
    firstName: 'Sarah',
    lastName: 'Jenkins',
    email: 'sarah.jenkins@company.com',
    phone: '+1 (555) 234-5678',
    dob: '1987-11-23',
    gender: 'Female',
    address: '789 Oak Dr, San Jose, CA',
    emergencyContact: {
      name: 'Robert Jenkins',
      relationship: 'Spouse',
      phone: '+1 (555) 876-5432'
    },
    employeeId: 'EMP-102',
    department: 'Operations',
    designation: 'Operations Director',
    employmentType: 'Full-Time',
    joiningDate: '2019-06-01',
    reportingManagerId: 'admin',
    salary: 145000,
    status: 'Active'
  },
  {
    id: 'emp-103',
    firstName: 'David',
    lastName: 'Vance',
    email: 'david.vance@company.com',
    phone: '+1 (555) 345-6789',
    dob: '1982-08-15',
    gender: 'Male',
    address: '101 Maple Way, Oakland, CA',
    emergencyContact: {
      name: 'Helen Vance',
      relationship: 'Mother',
      phone: '+1 (555) 765-4321'
    },
    employeeId: 'EMP-103',
    department: 'Engineering',
    designation: 'Engineering Manager',
    employmentType: 'Full-Time',
    joiningDate: '2018-10-10',
    reportingManagerId: 'admin',
    salary: 160000,
    status: 'Active'
  },
  {
    id: 'emp-104',
    firstName: 'Jessica',
    lastName: 'Carter',
    email: 'jessica.carter@company.com',
    phone: '+1 (555) 456-7890',
    dob: '1990-01-30',
    gender: 'Female',
    address: '222 Birch Ln, San Francisco, CA',
    emergencyContact: {
      name: 'William Carter',
      relationship: 'Father',
      phone: '+1 (555) 654-3210'
    },
    employeeId: 'EMP-104',
    department: 'HR',
    designation: 'HR Lead',
    employmentType: 'Full-Time',
    joiningDate: '2020-02-15',
    reportingManagerId: 'admin',
    salary: 95000,
    status: 'Active'
  },
  {
    id: 'emp-105',
    firstName: 'Michael',
    lastName: 'Chang',
    email: 'michael.chang@company.com',
    phone: '+1 (555) 567-8901',
    dob: '1994-07-19',
    gender: 'Male',
    address: '333 Elm St, Redwood City, CA',
    emergencyContact: {
      name: 'Judy Chang',
      relationship: 'Sister',
      phone: '+1 (555) 543-2109'
    },
    employeeId: 'EMP-105',
    department: 'Engineering',
    designation: 'QA Lead / Team Lead',
    employmentType: 'Full-Time',
    joiningDate: '2021-08-01',
    reportingManagerId: 'emp-103',
    salary: 105000,
    status: 'Active'
  },
  {
    id: 'emp-106',
    firstName: 'Liam',
    lastName: 'O\'Connor',
    email: 'liam.oconnor@company.com',
    phone: '+1 (555) 678-9012',
    dob: '1996-12-05',
    gender: 'Male',
    address: '12 Forest Hill Rd, San Francisco, CA',
    emergencyContact: {
      name: 'Patricia O\'Connor',
      relationship: 'Mother',
      phone: '+1 (555) 432-1098'
    },
    employeeId: 'EMP-106',
    department: 'Marketing',
    designation: 'Marketing Associate',
    employmentType: 'Full-Time',
    joiningDate: '2023-01-10',
    reportingManagerId: 'emp-102',
    salary: 75000,
    status: 'Active'
  },
  {
    id: 'emp-107',
    firstName: 'Sophia',
    lastName: 'Patel',
    email: 'sophia.patel@company.com',
    phone: '+1 (555) 789-0123',
    dob: '1995-09-14',
    gender: 'Female',
    address: '888 View Dr, Daly City, CA',
    emergencyContact: {
      name: 'Rajesh Patel',
      relationship: 'Father',
      phone: '+1 (555) 321-0987'
    },
    employeeId: 'EMP-107',
    department: 'Engineering',
    designation: 'QA Analyst',
    employmentType: 'Full-Time',
    joiningDate: '2023-05-18',
    reportingManagerId: 'emp-105',
    salary: 82000,
    status: 'Active'
  },
  {
    id: 'emp-108',
    firstName: 'Emily',
    lastName: 'Sanders',
    email: 'emily.sanders@company.com',
    phone: '+1 (555) 890-1234',
    dob: '1991-05-22',
    gender: 'Female',
    address: '555 Summit Rd, San Mateo, CA',
    emergencyContact: {
      name: 'John Sanders',
      relationship: 'Brother',
      phone: '+1 (555) 210-9876'
    },
    employeeId: 'EMP-108',
    department: 'Marketing',
    designation: 'Marketing Manager',
    employmentType: 'Full-Time',
    joiningDate: '2020-09-01',
    reportingManagerId: 'emp-102',
    salary: 105000,
    status: 'Active'
  },
  {
    id: 'emp-109',
    firstName: 'James',
    lastName: 'Wilson',
    email: 'james.wilson@company.com',
    phone: '+1 (555) 901-2345',
    dob: '1992-10-02',
    gender: 'Male',
    address: '142 Marina Blvd, San Francisco, CA',
    emergencyContact: {
      name: 'Clara Wilson',
      relationship: 'Mother',
      phone: '+1 (555) 109-8765'
    },
    employeeId: 'EMP-109',
    department: 'Operations',
    designation: 'Operations Specialist',
    employmentType: 'Full-Time',
    joiningDate: '2022-07-15',
    reportingManagerId: 'emp-102',
    salary: 80000,
    status: 'Active'
  },
  {
    id: 'emp-110',
    firstName: 'Daniel',
    lastName: 'Craig',
    email: 'daniel.craig@company.com',
    phone: '+1 (555) 012-3456',
    dob: '1985-03-02',
    gender: 'Male',
    address: '246 Sky Way, Richmond, CA',
    emergencyContact: {
      name: 'Rachel Craig',
      relationship: 'Sister',
      phone: '+1 (555) 098-7654'
    },
    employeeId: 'EMP-110',
    department: 'Engineering',
    designation: 'Systems Architect',
    employmentType: 'Contract',
    joiningDate: '2024-01-15',
    reportingManagerId: 'emp-103',
    salary: 130000,
    status: 'Active'
  }
];

// Generate rosters for past 3 days and next 3 days
// Let's use hardcoded dates centered around July 8, 2026 (local time in metadata is July 8, 2026)
export const DEFAULT_ROSTERS: Roster[] = [
  {
    id: 'rost-001',
    employeeIds: ['emp-101', 'emp-105', 'emp-107'],
    department: 'Engineering',
    shiftType: 'Morning',
    startTime: '08:00',
    endTime: '17:00',
    location: 'San Francisco Office',
    date: '2026-07-06',
    recurring: true
  },
  {
    id: 'rost-002',
    employeeIds: ['emp-106', 'emp-108'],
    department: 'Marketing',
    shiftType: 'Flexible',
    startTime: '09:00',
    endTime: '18:00',
    location: 'Remote',
    date: '2026-07-06',
    recurring: false
  },
  {
    id: 'rost-003',
    employeeIds: ['emp-102', 'emp-109'],
    department: 'Operations',
    shiftType: 'Evening',
    startTime: '14:00',
    endTime: '23:00',
    location: 'San Jose Logistics Hub',
    date: '2026-07-06',
    recurring: true
  },
  // July 7, 2026
  {
    id: 'rost-004',
    employeeIds: ['emp-101', 'emp-105', 'emp-107'],
    department: 'Engineering',
    shiftType: 'Morning',
    startTime: '08:00',
    endTime: '17:00',
    location: 'San Francisco Office',
    date: '2026-07-07',
    recurring: true
  },
  {
    id: 'rost-005',
    employeeIds: ['emp-106', 'emp-108'],
    department: 'Marketing',
    shiftType: 'Flexible',
    startTime: '09:00',
    endTime: '18:00',
    location: 'Remote',
    date: '2026-07-07',
    recurring: false
  },
  {
    id: 'rost-006',
    employeeIds: ['emp-102', 'emp-109'],
    department: 'Operations',
    shiftType: 'Evening',
    startTime: '14:00',
    endTime: '23:00',
    location: 'San Jose Logistics Hub',
    date: '2026-07-07',
    recurring: true
  },
  // July 8, 2026 (Today)
  {
    id: 'rost-007',
    employeeIds: ['emp-101', 'emp-105', 'emp-107', 'emp-110'],
    department: 'Engineering',
    shiftType: 'Morning',
    startTime: '08:00',
    endTime: '17:00',
    location: 'San Francisco Office',
    date: '2026-07-08',
    recurring: true
  },
  {
    id: 'rost-008',
    employeeIds: ['emp-106', 'emp-108'],
    department: 'Marketing',
    shiftType: 'Flexible',
    startTime: '09:00',
    endTime: '18:00',
    location: 'Remote',
    date: '2026-07-08',
    recurring: false
  },
  {
    id: 'rost-009',
    employeeIds: ['emp-102', 'emp-109'],
    department: 'Operations',
    shiftType: 'Evening',
    startTime: '14:00',
    endTime: '23:00',
    location: 'San Jose Logistics Hub',
    date: '2026-07-08',
    recurring: true
  },
  // July 9, 2026 (Tomorrow)
  {
    id: 'rost-010',
    employeeIds: ['emp-101', 'emp-105', 'emp-107'],
    department: 'Engineering',
    shiftType: 'Morning',
    startTime: '08:00',
    endTime: '17:00',
    location: 'San Francisco Office',
    date: '2026-07-09',
    recurring: true
  },
  {
    id: 'rost-011',
    employeeIds: ['emp-106', 'emp-108'],
    department: 'Marketing',
    shiftType: 'Flexible',
    startTime: '09:00',
    endTime: '18:00',
    location: 'Remote',
    date: '2026-07-09',
    recurring: false
  }
];

export const DEFAULT_ATTENDANCE: Attendance[] = [
  // July 6
  {
    id: 'att-001',
    employeeId: 'emp-101',
    checkInTime: '2026-07-06T08:02:11Z',
    checkInGps: { lat: 37.7749, lng: -122.4194, address: 'San Francisco Office HQ, 1st Floor' },
    checkInNotes: 'In early for planning session.',
    checkOutTime: '2026-07-06T17:05:44Z',
    checkOutGps: { lat: 37.7749, lng: -122.4194, address: 'San Francisco Office HQ, Main Lobby' },
    checkOutNotes: 'Daily tasks complete.',
    date: '2026-07-06',
    status: 'Present',
    workingHours: 9.05
  },
  {
    id: 'att-002',
    employeeId: 'emp-105',
    checkInTime: '2026-07-06T07:58:34Z',
    checkInGps: { lat: 37.7749, lng: -122.4194, address: 'San Francisco Office HQ' },
    checkOutTime: '2026-07-06T17:01:10Z',
    checkOutGps: { lat: 37.7749, lng: -122.4194, address: 'San Francisco Office HQ' },
    date: '2026-07-06',
    status: 'Present',
    workingHours: 9.04
  },
  {
    id: 'att-003',
    employeeId: 'emp-107',
    checkInTime: '2026-07-06T08:15:22Z', // Late (> 8:15 grace period)
    checkInGps: { lat: 37.7749, lng: -122.4194, address: 'San Francisco Office HQ' },
    checkInNotes: 'Heavy traffic on Bay Bridge.',
    checkOutTime: '2026-07-06T17:00:15Z',
    date: '2026-07-06',
    status: 'Late',
    workingHours: 8.75
  },
  {
    id: 'att-004',
    employeeId: 'emp-109',
    checkInTime: '2026-07-06T14:02:44Z',
    checkInGps: { lat: 37.3382, lng: -121.8863, address: 'San Jose Logistics Hub' },
    checkOutTime: '2026-07-06T23:01:05Z',
    date: '2026-07-06',
    status: 'Present',
    workingHours: 8.97
  },
  // July 7
  {
    id: 'att-005',
    employeeId: 'emp-101',
    checkInTime: '2026-07-07T08:01:05Z',
    checkInGps: { lat: 37.7749, lng: -122.4194, address: 'San Francisco Office HQ' },
    checkOutTime: '2026-07-07T17:10:12Z',
    checkOutGps: { lat: 37.7749, lng: -122.4194, address: 'San Francisco Office HQ' },
    date: '2026-07-07',
    status: 'Present',
    workingHours: 9.15
  },
  {
    id: 'att-006',
    employeeId: 'emp-105',
    checkInTime: '2026-07-07T08:00:22Z',
    checkInGps: { lat: 37.7749, lng: -122.4194, address: 'San Francisco Office HQ' },
    checkOutTime: '2026-07-07T17:00:55Z',
    date: '2026-07-07',
    status: 'Present',
    workingHours: 9.01
  },
  {
    id: 'att-007',
    employeeId: 'emp-107',
    checkInTime: '2026-07-07T08:05:11Z',
    checkInGps: { lat: 37.7749, lng: -122.4194, address: 'San Francisco Office HQ' },
    checkOutTime: '2026-07-07T17:01:03Z',
    date: '2026-07-07',
    status: 'Present',
    workingHours: 8.93
  },
  {
    id: 'att-008',
    employeeId: 'emp-109',
    checkInTime: '2026-07-07T14:18:10Z', // Late
    checkInGps: { lat: 37.3382, lng: -121.8863, address: 'San Jose Logistics Hub' },
    checkInNotes: 'Public transport delayed.',
    checkOutTime: '2026-07-07T23:00:22Z',
    date: '2026-07-07',
    status: 'Late',
    workingHours: 8.70
  },
  // July 8 (Today) - Check-in for team except emp-101 who is simulating checking in now
  {
    id: 'att-009',
    employeeId: 'emp-105',
    checkInTime: '2026-07-08T07:55:12Z',
    checkInGps: { lat: 37.7749, lng: -122.4194, address: 'San Francisco Office HQ' },
    date: '2026-07-08',
    status: 'Present'
  },
  {
    id: 'att-010',
    employeeId: 'emp-107',
    checkInTime: '2026-07-08T08:04:19Z',
    checkInGps: { lat: 37.7749, lng: -122.4194, address: 'San Francisco Office HQ' },
    date: '2026-07-08',
    status: 'Present'
  }
];

export const DEFAULT_ONBOARDINGS: OnboardingProfile[] = [
  {
    id: 'onb-201',
    personalDetails: {
      firstName: 'Clarissa',
      lastName: 'Zhao',
      dob: '1997-08-25',
      gender: 'Female',
      phone: '+1 (555) 345-0987',
      email: 'clarissa.zhao@candidate.com',
      address: '77 Ocean Ave, San Francisco, CA',
      emergencyContact: 'Timothy Zhao (Father) - +1 (555) 765-0987'
    },
    employmentInfo: {
      employeeId: 'EMP-111',
      department: 'Engineering',
      designation: 'Frontend Engineer',
      employmentType: 'Full-Time',
      joiningDate: '2026-07-15',
      reportingManagerId: 'emp-103', // David Vance
      salary: 102000
    },
    documents: {
      citizenshipVerified: true,
      passportVerified: true,
      contractSigned: true,
      bankDetailsSubmitted: true
    },
    assetsAllocated: {
      laptop: true,
      idCard: true,
      simCard: false,
      accessCard: true
    },
    checklist: {
      emailCreated: true,
      payrollAdded: true,
      systemAccessGranted: true,
      trainingCompleted: false
    },
    currentStep: 3, // Checklist
    isCompleted: false
  },
  {
    id: 'onb-202',
    personalDetails: {
      firstName: 'Marcus',
      lastName: 'Brody',
      dob: '1992-02-14',
      gender: 'Male',
      phone: '+1 (555) 678-3214',
      email: 'marcus.brody@candidate.com',
      address: '109 Hills Dr, Sunnyvale, CA',
      emergencyContact: 'Sarah Brody (Spouse) - +1 (555) 234-5671'
    },
    employmentInfo: {
      employeeId: 'EMP-112',
      department: 'Marketing',
      designation: 'Content Creator',
      employmentType: 'Full-Time',
      joiningDate: '2026-07-20',
      reportingManagerId: 'emp-102',
      salary: 68000
    },
    documents: {
      citizenshipVerified: true,
      passportVerified: false,
      contractSigned: false,
      bankDetailsSubmitted: false
    },
    assetsAllocated: {
      laptop: false,
      idCard: false,
      simCard: false,
      accessCard: false
    },
    checklist: {
      emailCreated: false,
      payrollAdded: false,
      systemAccessGranted: false,
      trainingCompleted: false
    },
    currentStep: 1, // Documents
    isCompleted: false
  }
];

export const DEFAULT_OFFBOARDINGS: OffboardingProfile[] = [
  {
    id: 'off-301',
    employeeId: 'emp-110', // Daniel Craig (Contractor leaving)
    lastWorkingDay: '2026-07-18',
    reason: 'Contract end & pursuing full-time opportunity elsewhere.',
    noticePeriod: 14,
    feedback: 'Had a great experience working with the engineering team. Systems are solid.',
    clearanceStatus: {
      hr: 'Approved',
      finance: 'Pending',
      it: 'Approved',
      operations: 'Pending'
    },
    assetsReturned: {
      laptop: true,
      monitor: false,
      accessCard: true,
      simCard: false
    },
    exitInterview: {
      companyFeedback: 'Excellent engineering leadership and flexible hours.',
      suggestions: 'Better cross-department tooling would prevent silos.',
      rehireEligibility: 'Yes'
    },
    currentStep: 1, // Clearance
    isCompleted: false
  }
];

export const DEFAULT_TASKS: Task[] = [
  {
    id: 'task-401',
    title: 'Migrate DB indexes for query speedup',
    description: 'Create composites on employeeId + date in attendance log to optimize roster reports loading speeds.',
    assignedToId: 'emp-101', // Alex Rivera
    priority: 'High',
    dueDate: '2026-07-08',
    estimatedHours: 4,
    status: 'In Progress',
    attachments: [
      { name: 'db_schema_v2.png', size: '245 KB', url: '#' }
    ],
    tags: ['Database', 'Refactor'],
    comments: [
      {
        id: 'c-001',
        authorName: 'David Vance',
        authorRole: 'Engineering Manager',
        text: 'Alex, make sure to test with a dry run on staging first to verify lock times.',
        createdAt: '2026-07-07T16:44:00Z'
      }
    ]
  },
  {
    id: 'task-402',
    title: 'Review Clarissa Onboarding Docs',
    description: 'Double check verified PAN/Passport details and activate SSO email.',
    assignedToId: 'emp-104', // Jessica Carter
    priority: 'Medium',
    dueDate: '2026-07-09',
    estimatedHours: 2,
    status: 'Assigned',
    attachments: [],
    tags: ['HR', 'Onboarding'],
    comments: []
  },
  {
    id: 'task-403',
    title: 'Execute Logistics Audit in San Jose Hub',
    description: 'Count physical access cards, check camera coverage, and cross-reference active evening shift attendance.',
    assignedToId: 'emp-109', // James Wilson
    priority: 'Critical',
    dueDate: '2026-07-08',
    estimatedHours: 6,
    status: 'Pending',
    attachments: [
      { name: 'audit_instructions.pdf', size: '1.2 MB', url: '#' }
    ],
    tags: ['Ops', 'Compliance'],
    comments: [
      {
        id: 'c-002',
        authorName: 'Sarah Jenkins',
        authorRole: 'Operations Director',
        text: 'James, upload the access card checklist immediately after completing the count.',
        createdAt: '2026-07-08T06:00:00Z'
      }
    ]
  },
  {
    id: 'task-404',
    title: 'Write Q3 Marketing Outreach Draft',
    description: 'Complete initial draft outlining social postings, newsletter blasts, and ad copy targets.',
    assignedToId: 'emp-106', // Liam O\'Connor
    priority: 'Low',
    dueDate: '2026-07-12',
    estimatedHours: 8,
    status: 'Completed',
    attachments: [],
    tags: ['Marketing', 'Copywriting'],
    comments: []
  }
];

export const DEFAULT_NOTIFICATIONS: SystemNotification[] = [
  {
    id: 'not-501',
    title: 'New Task Assigned',
    message: 'David Vance assigned you: "Migrate DB indexes for query speedup"',
    type: 'task',
    createdAt: '2026-07-07T14:00:00Z',
    read: false
  },
  {
    id: 'not-502',
    title: 'Shift Released',
    message: 'Your morning shift roster for Wednesday, July 8 is active.',
    type: 'shift',
    createdAt: '2026-07-07T18:00:00Z',
    read: true
  },
  {
    id: 'not-503',
    title: 'Pending Onboarding Check',
    message: 'Clarissa Zhao completed document uploads. Awaiting HR Verification.',
    type: 'hr',
    createdAt: '2026-07-08T05:22:00Z',
    read: false
  }
];

export const DEFAULT_LEAVE_REQUESTS: LeaveRequest[] = [
  {
    id: 'leave-1',
    employeeId: 'emp-101',
    employeeName: 'Alex Rivera',
    startDate: '2026-07-10',
    endDate: '2026-07-12',
    leaveType: 'Annual Leave',
    reason: 'Family trip to Hawaii',
    status: 'Pending',
    createdAt: '2026-07-06T10:00:00Z'
  },
  {
    id: 'leave-2',
    employeeId: 'emp-105',
    employeeName: 'Michael Chang',
    startDate: '2026-07-08',
    endDate: '2026-07-08',
    leaveType: 'Sick Leave',
    reason: 'Dental procedure appointment',
    status: 'Approved',
    createdAt: '2026-07-07T08:30:00Z',
    actionedAt: '2026-07-07T09:15:00Z',
    managerNotes: 'Approved. Take care.'
  },
  {
    id: 'leave-3',
    employeeId: 'emp-108',
    employeeName: 'Elena Rodriguez',
    startDate: '2026-07-15',
    endDate: '2026-07-16',
    leaveType: 'Casual Leave',
    reason: 'Personal matters',
    status: 'Rejected',
    createdAt: '2026-07-05T14:20:00Z',
    actionedAt: '2026-07-06T11:00:00Z',
    managerNotes: 'Sorry Elena, we have crucial server patching operations on those days.'
  }
];

export const DEFAULT_JOB_APPLICATIONS: JobApplication[] = [
  {
    id: 'app-001',
    candidateName: 'Dianne Russell',
    email: 'dianne.russell@example.com',
    phone: '+1 (555) 019-2834',
    roleApplied: 'Senior UI/UX Designer',
    stage: 'Hired',
    experienceYears: 6,
    appliedDate: '2026-06-15',
    rating: 5,
    source: 'LinkedIn',
    notes: 'Outstanding portfolio. Strong feedback from design leads. Offered and accepted!'
  },
  {
    id: 'app-002',
    candidateName: 'Guy Hawkins',
    email: 'guy.hawkins@example.com',
    phone: '+1 (555) 014-9384',
    roleApplied: 'Frontend Engineer',
    stage: 'Technical Round',
    experienceYears: 4,
    appliedDate: '2026-07-01',
    rating: 4,
    source: 'Indeed',
    notes: 'Excellent Javascript fundamentals. Progressing to system design review.'
  },
  {
    id: 'app-003',
    candidateName: 'Kristin Watson',
    email: 'kristin.watson@example.com',
    phone: '+1 (555) 017-4829',
    roleApplied: 'Backend Developer',
    stage: 'Screening',
    experienceYears: 3,
    appliedDate: '2026-07-08',
    rating: 3,
    source: 'Referral',
    notes: 'Referred by Sophia Patel. Good knowledge of Python and FastAPI.'
  },
  {
    id: 'app-004',
    candidateName: 'Eleanor Pena',
    email: 'eleanor.pena@example.com',
    phone: '+1 (555) 012-4821',
    roleApplied: 'Product Designer',
    stage: 'Manager Round',
    experienceYears: 5,
    appliedDate: '2026-06-28',
    rating: 5,
    source: 'LinkedIn',
    notes: 'Exceptional visual design sense. High culture-fit potential.'
  },
  {
    id: 'app-005',
    candidateName: 'Devon Lane',
    email: 'devon.lane@example.com',
    phone: '+1 (555) 018-3829',
    roleApplied: 'DevOps Architect',
    stage: 'Offer Extended',
    experienceYears: 8,
    appliedDate: '2026-06-10',
    rating: 5,
    source: 'Direct Sourcing',
    notes: 'Commanding knowledge of Kubernetes, Terraform, and cloud run routing structures.'
  },
  {
    id: 'app-006',
    candidateName: 'Courtney Henry',
    email: 'courtney.henry@example.com',
    phone: '+1 (555) 013-8472',
    roleApplied: 'Fullstack developer',
    stage: 'Hired',
    experienceYears: 5,
    appliedDate: '2026-06-20',
    rating: 4,
    source: 'Indeed',
    notes: 'Solid Node.js + React capability. Joined operations engineering team.'
  },
  {
    id: 'app-007',
    candidateName: 'Bessie Cooper',
    email: 'bessie.cooper@example.com',
    phone: '+1 (555) 016-9284',
    roleApplied: 'QA Lead',
    stage: 'Rejected',
    experienceYears: 6,
    appliedDate: '2026-06-12',
    rating: 2,
    source: 'LinkedIn',
    notes: 'Lacked hands-on automation experience with modern frameworks like Playwright.'
  }
];

export const DEFAULT_UPCOMING_INTERVIEWS: UpcomingInterview[] = [
  {
    id: 'int-001',
    applicationId: 'app-002',
    candidateName: 'Guy Hawkins',
    roleApplied: 'Frontend Engineer',
    interviewDate: '2026-07-17', // Next Friday morning relative to current date (July 10, 2026)
    interviewTime: '09:00',
    interviewType: 'Technical Coding',
    interviewers: ['Alex Rivera', 'Michael Chang'],
    meetingLink: 'https://meet.google.com/abc-defg-hij',
    status: 'Scheduled',
    notes: 'Vite & Tailwind styling deep-dive.'
  },
  {
    id: 'int-002',
    applicationId: 'app-003',
    candidateName: 'Kristin Watson',
    roleApplied: 'Backend Developer',
    interviewDate: '2026-07-17',
    interviewTime: '10:00',
    interviewType: 'Screening',
    interviewers: ['Jessica Carter'],
    meetingLink: 'https://meet.google.com/qwe-rtyu-iop',
    status: 'Scheduled',
    notes: 'Initial HR screen and core values alignment.'
  },
  {
    id: 'int-003',
    applicationId: 'app-004',
    candidateName: 'Eleanor Pena',
    roleApplied: 'Product Designer',
    interviewDate: '2026-07-17',
    interviewTime: '11:00',
    interviewType: 'System Design',
    interviewers: ['Conny Rany', 'Rainer Brown'],
    meetingLink: 'https://meet.google.com/zxc-vbnm-asd',
    status: 'Scheduled',
    notes: 'Collaborative Figma workspace live design audit.'
  },
  {
    id: 'int-004',
    applicationId: 'app-005',
    candidateName: 'Devon Lane',
    roleApplied: 'DevOps Architect',
    interviewDate: '2026-07-17',
    interviewTime: '11:30',
    interviewType: 'Executive Loop',
    interviewers: ['David Vance', 'Alex Rivera'],
    meetingLink: 'https://meet.google.com/ghj-klmn-opq',
    status: 'Scheduled',
    notes: 'High-availability infrastructure scaling conversation.'
  }
];
