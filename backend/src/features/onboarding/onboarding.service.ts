import type { FilterQuery } from 'mongoose';
import { Onboarding, type Onboarding as OnboardingDoc } from './onboarding.model';
import { Employee } from '../employee/employee.model';
import { ApiError } from '../../utils/ApiError';
import { parsePagination, type PaginatedResult } from '../../types/pagination';
import type { Lean } from '../../types/lean';
import { User } from '../auth/auth.model';

export interface ListOnboardingsOptions {
  page: number;
  limit: number;
  sortBy: string;
  sortOrder: 1 | -1;
  isCompleted?: boolean;
  department?: string;
  search?: string;
}

function buildFilter(options: ListOnboardingsOptions): FilterQuery<OnboardingDoc> {
  const filter: FilterQuery<OnboardingDoc> = {};

  if (options.isCompleted !== undefined) {
    filter.isCompleted = options.isCompleted;
  }
  if (options.department) {
    filter['employmentInfo.department'] = options.department;
  }
  if (options.search) {
    filter.$or = [
      { 'personalDetails.firstName': { $regex: options.search, $options: 'i' } },
      { 'personalDetails.lastName': { $regex: options.search, $options: 'i' } },
      { 'personalDetails.email': { $regex: options.search, $options: 'i' } },
      { 'employmentInfo.employeeId': { $regex: options.search, $options: 'i' } },
    ];
  }

  return filter;
}

export async function listOnboardings(
  options: ListOnboardingsOptions,
): Promise<PaginatedResult<Lean<Onboarding>>> {
  const filter = buildFilter(options);

  const [items, totalItems] = await Promise.all([
    Onboarding.find(filter)
      .sort({ [options.sortBy]: options.sortOrder })
      .skip((options.page - 1) * options.limit)
      .limit(options.limit)
      .lean(),
    Onboarding.countDocuments(filter),
  ]);

  return {
    items,
    totalItems,
    totalPages: Math.ceil(totalItems / options.limit),
    currentPage: options.page,
    limit: options.limit,
  };
}

export async function getOnboardingById(id: string): Promise<Lean<Onboarding>> {
  const onboarding = await Onboarding.findById(id).lean();
  if (!onboarding) {
    throw ApiError.notFound('Onboarding profile not found');
  }
  return onboarding;
}

export async function createOnboarding(
  data: Record<string, unknown>,
): Promise<Lean<Onboarding>> {
  const employeeId = (data.employmentInfo as { employeeId?: string })?.employeeId;
  if (employeeId) {
    const exists = await Onboarding.exists({ 'employmentInfo.employeeId': employeeId });
    if (exists) {
      throw ApiError.conflict(`An onboarding profile already exists for employee id ${employeeId}`);
    }
  }

  const onboarding = await Onboarding.create(data);
  return onboarding.toObject();
}

export async function updateOnboarding(
  id: string,
  data: Record<string, unknown>,
): Promise<Lean<Onboarding>> {
  const onboarding = await Onboarding.findByIdAndUpdate(id, data, {
    new: true,
    runValidators: true,
  }).lean();

  if (!onboarding) {
    throw ApiError.notFound('Onboarding profile not found');
  }

  // Auto-complete once all 4 checklist items are done and step 4 is reached
  if (
    !onboarding.isCompleted &&
    onboarding.currentStep >= 4 &&
    onboarding.checklist?.trainingCompleted &&
    onboarding.checklist?.emailCreated &&
    onboarding.checklist?.payrollAdded &&
    onboarding.checklist?.systemAccessGranted
  ) {
    await Onboarding.updateOne({ _id: id }, { isCompleted: true });
    onboarding.isCompleted = true;
  }

  return onboarding;
}

export async function advanceOnboardingStep(id: string, step: number): Promise<Lean<Onboarding>> {
  const onboarding = await Onboarding.findById(id);
  if (!onboarding) {
    throw ApiError.notFound('Onboarding profile not found');
  }

  onboarding.currentStep = step;
  if (step >= 4) {
    onboarding.isCompleted = true;
  }
  await onboarding.save();

  return onboarding.toObject();
}

export async function activateOnboarding(id: string): Promise<{ employee: Lean<Employee> }> {
  const onboarding = await Onboarding.findById(id);
  if (!onboarding) {
    throw ApiError.notFound('Onboarding profile not found');
  }

  const { personalDetails, employmentInfo } = onboarding;

  const existing = await Employee.findOne({ email: personalDetails.email });
  if (existing) {
    throw ApiError.conflict('An employee with this email already exists');
  }

  const employee = await Employee.create({
    firstName: personalDetails.firstName,
    lastName: personalDetails.lastName,
    email: personalDetails.email,
    phone: personalDetails.phone,
    dob: personalDetails.dob,
    gender: personalDetails.gender,
    address: personalDetails.address,
    emergencyContact: {
      name: personalDetails.emergencyContact.split('(')[0]?.trim() ?? '',
      relationship: 'Emergency Contact',
      phone: personalDetails.emergencyContact.split(')-')[1]?.trim() ?? '',
    },
    employeeId: employmentInfo.employeeId,
    department: employmentInfo.department,
    designation: employmentInfo.designation,
    employmentType: employmentInfo.employmentType,
    joiningDate: employmentInfo.joiningDate,
    reportingManagerId: employmentInfo.reportingManagerId,
    salary: employmentInfo.salary,
    status: 'Active',
  });

  // Link any existing user account with the same email to this employee
  await User.updateOne(
    { email: personalDetails.email },
    { employeeId: employee._id.toString() },
  );

  await Onboarding.updateOne({ _id: id }, { isCompleted: true });
  onboarding.isCompleted = true;
  await onboarding.save();

  return { employee: employee.toObject() };
}

export async function deleteOnboarding(id: string): Promise<void> {
  const result = await Onboarding.findByIdAndDelete(id);
  if (!result) {
    throw ApiError.notFound('Onboarding profile not found');
  }
}

export function buildListOptions(query: Record<string, unknown>): ListOnboardingsOptions {
  const pagination = parsePagination(query as Record<string, string>);
  return {
    ...pagination,
    isCompleted:
      query.isCompleted === 'true' ? true : query.isCompleted === 'false' ? false : undefined,
    department: query.department as string | undefined,
    search: query.search as string | undefined,
  };
}
