import React, { useState, useEffect, useMemo, createContext, useContext } from 'react';
import {
  Search,
  Plus,
  Bell,
  Users,
  CheckCircle2,
  XCircle,
  Clock,
  ArrowRight,
  ChevronRight,
  ChevronLeft,
  Menu,
  X,
  LogOut,
  User,
  Briefcase,
  LayoutDashboard,
  Compass,
  FolderKanban,
  Sparkles,
  Target,
  AlertCircle,
  Edit3,
  Trash2,
  Calendar,
  RefreshCw,
  Database,
  Layers,
  Check,
  Lock,
  Unlock,
  ListTodo,
  Flag,
  Activity,
  UserPlus,
  Info,
} from 'lucide-react';

// ============================================================================
// 1. TYPES & INTERFACES
// ============================================================================

export type ExperienceLevel = 'Beginner' | 'Intermediate' | 'Advanced';
export type CollaborationMode = 'Remote' | 'Hybrid' | 'On-Campus';
export type ProjectStatus = 'Open' | 'Closed';
export type ApplicationStatus = 'Pending' | 'Accepted' | 'Rejected';
export type TaskStatus = 'To Do' | 'In Progress' | 'Completed';
export type TaskPriority = 'Low' | 'Medium' | 'High';

export interface StudentProfile {
  id: string;
  email: string;
  name: string;
  avatarInitials: string;
  college: string;
  degree: string;
  academicYear: string;
  technicalSkills: string[];
  nonTechnicalSkills: string[];
  interests: string[];
  experienceLevel: ExperienceLevel;
  preferredDomains: string[];
  preferredRoles: string[];
  weeklyHours: number;
  schedules: string[]; // e.g., 'Weekdays', 'Weekends', 'Evenings'
  githubUrl: string;
  linkedinUrl: string;
  bio: string;
  onboardingCompleted: boolean;
}

export interface ProjectMember {
  studentId: string;
  role: string;
  joinedAt: string;
  isOwner?: boolean;
}

export interface Project {
  id: string;
  title: string;
  description: string;
  problemStatement: string;
  domain: string;
  requiredTechSkills: string[];
  requiredNonTechSkills: string[];
  experienceLevel: ExperienceLevel;
  teamSize: number;
  weeklyCommitment: number;
  availabilityRequirements: string[];
  deadline: string;
  collaborationMode: CollaborationMode;
  requiredRoles: string[];
  ownerId: string;
  members: ProjectMember[];
  status: ProjectStatus;
  createdAt: string;
}

export interface Application {
  id: string;
  projectId: string;
  studentId: string;
  role: string;
  pitch: string;
  status: ApplicationStatus;
  createdAt: string;
}

export interface Task {
  id: string;
  projectId: string;
  title: string;
  description: string;
  assigneeId: string;
  status: TaskStatus;
  priority: TaskPriority;
  deadline: string;
  createdAt: string;
}

export interface Milestone {
  id: string;
  projectId: string;
  title: string;
  targetDate: string;
  completed: boolean;
}

export interface ActivityItem {
  id: string;
  projectId: string;
  actorId: string;
  message: string;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  type: 'application' | 'accepted' | 'rejected' | 'member' | 'task' | 'project';
  title: string;
  message: string;
  linkRoute?: RouteState;
  read: boolean;
  createdAt: string;
}

export interface SkillGapAnalysis {
  allRequiredSkills: string[];
  coveredSkills: string[];
  missingSkills: string[];
  coveragePercent: number;
  skillOwners: Record<string, string[]>; // skill -> studentIds
}

export interface MatchResult {
  score: number;
  breakdown: {
    requiredOverlap: number; // max 40
    complementaryCoverage: number; // max 25
    availabilityMatch: number; // max 20
    interestAlignment: number; // max 10
    experienceMatch: number; // max 5
  };
  matchedSkills: string[];
  missingSkills: string[];
  complementarySkills: string[];
  projectedCoveragePercent: number;
  coverageGainPercent: number;
  explanation: string;
}

export type RouteName =
  | 'landing'
  | 'login'
  | 'register'
  | 'onboarding'
  | 'dashboard'
  | 'discover'
  | 'project-detail'
  | 'create-project'
  | 'edit-project'
  | 'workspace'
  | 'profile'
  | 'notifications';

export interface RouteState {
  name: RouteName;
  projectId?: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface AppData {
  students: StudentProfile[];
  projects: Project[];
  applications: Application[];
  tasks: Task[];
  milestones: Milestone[];
  activities: ActivityItem[];
  notifications: NotificationItem[];
  currentUserId: string | null;
}

// ============================================================================
// 2. CONSTANTS & REFERENCE OPTIONS
// ============================================================================

const STORAGE_KEY = 'crewcove_demo_v1';

const DOMAINS = [
  'Artificial Intelligence',
  'Web Development',
  'Healthcare Technology',
  'FinTech',
  'Sustainability',
  'Education',
  'Developer Tools',
];

const TECH_SKILLS_LIST = [
  'React',
  'TypeScript',
  'JavaScript',
  'Python',
  'Machine Learning',
  'PyTorch',
  'TensorFlow',
  'Node.js',
  'FastAPI',
  'Database',
  'SQL',
  'PostgreSQL',
  'UI/UX',
  'Figma',
  'Tailwind CSS',
  'Next.js',
  'Docker',
  'AWS',
  'GraphQL',
  'Data Science',
  'NLP',
  'Computer Vision',
  'Flutter',
  'Solidity',
  'Cybersecurity',
  'Go',
  'Rust',
  'IoT',
];

const NON_TECH_SKILLS_LIST = [
  'Product Management',
  'Technical Writing',
  'Pitching & Presentation',
  'User Research',
  'Project Coordination',
  'Business Strategy',
  'Marketing',
  'Domain Research',
  'QA & Testing',
];

const SCHEDULES_LIST = ['Weekdays', 'Weekends', 'Evenings', 'Flexible'];
const EXPERIENCE_LEVELS: ExperienceLevel[] = ['Beginner', 'Intermediate', 'Advanced'];
const COLLAB_MODES: CollaborationMode[] = ['Remote', 'Hybrid', 'On-Campus'];

// ============================================================================
// 3. REALISTIC SEEDED DATA (16 STUDENTS, 10 PROJECTS, APPLICATIONS, TASKS)
// ============================================================================

const SEED_STUDENTS: StudentProfile[] = [
  {
    id: 'stu-1',
    email: 'aarav.sharma@demo.crewcove.edu',
    name: 'Aarav Sharma',
    avatarInitials: 'AS',
    college: 'IIT Delhi',
    degree: 'B.Tech Computer Science',
    academicYear: '3rd Year',
    technicalSkills: ['React', 'UI/UX', 'TypeScript', 'Tailwind CSS', 'Figma'],
    nonTechnicalSkills: ['Product Management', 'Pitching & Presentation'],
    interests: ['Healthcare Technology', 'Artificial Intelligence', 'Design Systems'],
    experienceLevel: 'Advanced',
    preferredDomains: ['Healthcare Technology', 'Web Development', 'Developer Tools'],
    preferredRoles: ['Frontend Lead', 'Product Designer'],
    weeklyHours: 14,
    schedules: ['Weekdays', 'Evenings'],
    githubUrl: 'https://github.com/aarav-sharma-demo',
    linkedinUrl: 'https://linkedin.com/in/aarav-sharma-demo',
    bio: 'Frontend engineer and product designer focused on accessible clinical interfaces and developer tooling.',
    onboardingCompleted: true,
  },
  {
    id: 'stu-2',
    email: 'rohan.verma@demo.crewcove.edu',
    name: 'Rohan Verma',
    avatarInitials: 'RV',
    college: 'IIT Delhi',
    degree: 'B.Tech Computer Science',
    academicYear: '3rd Year',
    technicalSkills: ['Python', 'Database', 'SQL', 'FastAPI', 'PostgreSQL', 'Docker'],
    nonTechnicalSkills: ['Project Coordination', 'QA & Testing'],
    interests: ['Healthcare Technology', 'Backend Architecture', 'FinTech'],
    experienceLevel: 'Advanced',
    preferredDomains: ['Healthcare Technology', 'FinTech', 'Developer Tools'],
    preferredRoles: ['Backend Engineer', 'Database Architect'],
    weeklyHours: 15,
    schedules: ['Weekdays', 'Evenings', 'Weekends'],
    githubUrl: 'https://github.com/rohan-verma-demo',
    linkedinUrl: 'https://linkedin.com/in/rohan-verma-demo',
    bio: 'Backend systems enthusiast building resilient APIs and relational schemas for data-heavy student projects.',
    onboardingCompleted: true,
  },
  {
    id: 'stu-3',
    email: 'meera.nair@demo.crewcove.edu',
    name: 'Meera Nair',
    avatarInitials: 'MN',
    college: 'IIIT Hyderabad',
    degree: 'B.Tech Artificial Intelligence',
    academicYear: '4th Year',
    technicalSkills: ['Machine Learning', 'Python', 'PyTorch', 'Data Science', 'NLP'],
    nonTechnicalSkills: ['Domain Research', 'Technical Writing'],
    interests: ['Healthcare Technology', 'Artificial Intelligence', 'Clinical NLP'],
    experienceLevel: 'Advanced',
    preferredDomains: ['Healthcare Technology', 'Artificial Intelligence', 'Education'],
    preferredRoles: ['ML Engineer', 'Data Scientist'],
    weeklyHours: 16,
    schedules: ['Weekdays', 'Evenings', 'Weekends'],
    githubUrl: 'https://github.com/meera-nair-demo',
    linkedinUrl: 'https://linkedin.com/in/meera-nair-demo',
    bio: 'Applied ML researcher specializing in medical triage models, transformer fine-tuning, and interpretable diagnostics.',
    onboardingCompleted: true,
  },
  {
    id: 'stu-4',
    email: 'priya.patel@demo.crewcove.edu',
    name: 'Priya Patel',
    avatarInitials: 'PP',
    college: 'BITS Pilani',
    degree: 'B.E. Computer Science',
    academicYear: '3rd Year',
    technicalSkills: ['React', 'Node.js', 'TypeScript', 'PostgreSQL', 'Next.js', 'Tailwind CSS'],
    nonTechnicalSkills: ['Product Management', 'User Research'],
    interests: ['Web Development', 'FinTech', 'Education'],
    experienceLevel: 'Intermediate',
    preferredDomains: ['Web Development', 'FinTech', 'Education'],
    preferredRoles: ['Full-Stack Developer', 'Frontend Engineer'],
    weeklyHours: 12,
    schedules: ['Weekends', 'Evenings'],
    githubUrl: 'https://github.com/priya-patel-demo',
    linkedinUrl: 'https://linkedin.com/in/priya-patel-demo',
    bio: 'Full-stack TypeScript developer who enjoys shipping clean web apps for student finance and learning communities.',
    onboardingCompleted: true,
  },
  {
    id: 'stu-5',
    email: 'kabir.singh@demo.crewcove.edu',
    name: 'Kabir Singh',
    avatarInitials: 'KS',
    college: 'NIT Trichy',
    degree: 'B.Tech Electronics & Comm.',
    academicYear: '3rd Year',
    technicalSkills: ['IoT', 'Python', 'AWS', 'Docker', 'Database'],
    nonTechnicalSkills: ['Project Coordination', 'Pitching & Presentation'],
    interests: ['Sustainability', 'Smart Campus', 'Clean Energy'],
    experienceLevel: 'Intermediate',
    preferredDomains: ['Sustainability', 'Healthcare Technology'],
    preferredRoles: ['IoT Engineer', 'Cloud Architect'],
    weeklyHours: 12,
    schedules: ['Weekdays', 'Weekends'],
    githubUrl: 'https://github.com/kabir-singh-demo',
    linkedinUrl: 'https://linkedin.com/in/kabir-singh-demo',
    bio: 'Hardware-to-cloud builder working on low-power campus sensors and carbon telemetry dashboards.',
    onboardingCompleted: true,
  },
  {
    id: 'stu-6',
    email: 'ananya.iyer@demo.crewcove.edu',
    name: 'Ananya Iyer',
    avatarInitials: 'AI',
    college: 'IIT Bombay',
    degree: 'B.Des Interaction Design',
    academicYear: '4th Year',
    technicalSkills: ['UI/UX', 'Figma', 'React', 'Tailwind CSS'],
    nonTechnicalSkills: ['User Research', 'Product Management', 'Pitching & Presentation'],
    interests: ['Education', 'Sustainability', 'Accessibility'],
    experienceLevel: 'Advanced',
    preferredDomains: ['Education', 'Sustainability', 'Web Development'],
    preferredRoles: ['UI/UX Designer', 'Design Lead'],
    weeklyHours: 10,
    schedules: ['Evenings', 'Weekends'],
    githubUrl: 'https://github.com/ananya-iyer-demo',
    linkedinUrl: 'https://linkedin.com/in/ananya-iyer-demo',
    bio: 'Interaction designer focused on human-centered research, prototyping, and accessible design systems.',
    onboardingCompleted: true,
  },
  {
    id: 'stu-7',
    email: 'dev.malhotra@demo.crewcove.edu',
    name: 'Dev Malhotra',
    avatarInitials: 'DM',
    college: 'DTU Delhi',
    degree: 'B.Tech Software Engineering',
    academicYear: '2nd Year',
    technicalSkills: ['Go', 'Rust', 'Docker', 'PostgreSQL', 'Cybersecurity'],
    nonTechnicalSkills: ['Technical Writing', 'QA & Testing'],
    interests: ['Developer Tools', 'Systems Programming', 'FinTech'],
    experienceLevel: 'Intermediate',
    preferredDomains: ['Developer Tools', 'FinTech'],
    preferredRoles: ['Systems Engineer', 'Backend Engineer'],
    weeklyHours: 15,
    schedules: ['Weekdays', 'Evenings'],
    githubUrl: 'https://github.com/dev-malhotra-demo',
    linkedinUrl: 'https://linkedin.com/in/dev-malhotra-demo',
    bio: 'CLI and infrastructure tinkerer obsessed with fast developer workflows and zero-config tooling.',
    onboardingCompleted: true,
  },
  {
    id: 'stu-8',
    email: 'sneha.kulkarni@demo.crewcove.edu',
    name: 'Sneha Kulkarni',
    avatarInitials: 'SK',
    college: 'COEP Pune',
    degree: 'B.Tech Data Science',
    academicYear: '3rd Year',
    technicalSkills: ['Data Science', 'Python', 'SQL', 'Machine Learning', 'TensorFlow'],
    nonTechnicalSkills: ['Business Strategy', 'Domain Research'],
    interests: ['FinTech', 'Sustainability', 'Artificial Intelligence'],
    experienceLevel: 'Intermediate',
    preferredDomains: ['FinTech', 'Sustainability', 'Artificial Intelligence'],
    preferredRoles: ['Data Scientist', 'ML Engineer'],
    weeklyHours: 12,
    schedules: ['Weekdays', 'Weekends'],
    githubUrl: 'https://github.com/sneha-kulkarni-demo',
    linkedinUrl: 'https://linkedin.com/in/sneha-kulkarni-demo',
    bio: 'Data science student applying time-series forecasting to student budgeting and green energy grids.',
    onboardingCompleted: true,
  },
  {
    id: 'stu-9',
    email: 'arjun.rao@demo.crewcove.edu',
    name: 'Arjun Rao',
    avatarInitials: 'AR',
    college: 'IIT Madras',
    degree: 'B.Tech Computer Science',
    academicYear: '4th Year',
    technicalSkills: ['Computer Vision', 'PyTorch', 'Python', 'Machine Learning', 'FastAPI'],
    nonTechnicalSkills: ['Technical Writing', 'Domain Research'],
    interests: ['Artificial Intelligence', 'Sustainability', 'Healthcare Technology'],
    experienceLevel: 'Advanced',
    preferredDomains: ['Artificial Intelligence', 'Sustainability', 'Healthcare Technology'],
    preferredRoles: ['CV Engineer', 'ML Engineer'],
    weeklyHours: 14,
    schedules: ['Weekdays', 'Evenings'],
    githubUrl: 'https://github.com/arjun-rao-demo',
    linkedinUrl: 'https://linkedin.com/in/arjun-rao-demo',
    bio: 'Computer vision engineer building lightweight edge models for waste sorting and medical imaging.',
    onboardingCompleted: true,
  },
  {
    id: 'stu-10',
    email: 'zara.khan@demo.crewcove.edu',
    name: 'Zara Khan',
    avatarInitials: 'ZK',
    college: 'VIT Vellore',
    degree: 'B.Tech Information Tech',
    academicYear: '2nd Year',
    technicalSkills: ['Flutter', 'JavaScript', 'React', 'Figma'],
    nonTechnicalSkills: ['Marketing', 'User Research'],
    interests: ['Education', 'Web Development', 'Mobile Apps'],
    experienceLevel: 'Beginner',
    preferredDomains: ['Education', 'Web Development'],
    preferredRoles: ['Mobile Developer', 'Frontend Developer'],
    weeklyHours: 10,
    schedules: ['Weekends', 'Evenings'],
    githubUrl: 'https://github.com/zara-khan-demo',
    linkedinUrl: 'https://linkedin.com/in/zara-khan-demo',
    bio: 'Mobile developer passionate about peer-to-peer study apps and intuitive onboarding flows.',
    onboardingCompleted: true,
  },
  {
    id: 'stu-11',
    email: 'vikram.joshi@demo.crewcove.edu',
    name: 'Vikram Joshi',
    avatarInitials: 'VJ',
    college: 'IIIT Bangalore',
    degree: 'Integrated M.Tech CS',
    academicYear: '4th Year',
    technicalSkills: ['Node.js', 'GraphQL', 'TypeScript', 'AWS', 'PostgreSQL', 'Database'],
    nonTechnicalSkills: ['Project Coordination', 'Business Strategy'],
    interests: ['FinTech', 'Developer Tools', 'Web Development'],
    experienceLevel: 'Advanced',
    preferredDomains: ['FinTech', 'Developer Tools', 'Web Development'],
    preferredRoles: ['Backend Lead', 'Cloud Engineer'],
    weeklyHours: 16,
    schedules: ['Weekdays', 'Evenings', 'Weekends'],
    githubUrl: 'https://github.com/vikram-joshi-demo',
    linkedinUrl: 'https://linkedin.com/in/vikram-joshi-demo',
    bio: 'Distributed systems student experienced with GraphQL APIs, serverless pipelines, and fintech compliance.',
    onboardingCompleted: true,
  },
  {
    id: 'stu-12',
    email: 'nisha.gupta@demo.crewcove.edu',
    name: 'Nisha Gupta',
    avatarInitials: 'NG',
    college: 'SRCC / Delhi University',
    degree: 'B.A. Economics & Analytics',
    academicYear: '3rd Year',
    technicalSkills: ['SQL', 'Python', 'Data Science'],
    nonTechnicalSkills: ['Business Strategy', 'Pitching & Presentation', 'Product Management', 'Marketing'],
    interests: ['FinTech', 'Sustainability', 'Education'],
    experienceLevel: 'Intermediate',
    preferredDomains: ['FinTech', 'Sustainability', 'Education'],
    preferredRoles: ['Product Manager', 'Business Analyst'],
    weeklyHours: 10,
    schedules: ['Weekdays', 'Weekends'],
    githubUrl: 'https://github.com/nisha-gupta-demo',
    linkedinUrl: 'https://linkedin.com/in/nisha-gupta-demo',
    bio: 'Bridging product strategy, user interviews, and quantitative market analysis for student startups.',
    onboardingCompleted: true,
  },
  {
    id: 'stu-13',
    email: 'siddharth.roy@demo.crewcove.edu',
    name: 'Siddharth Roy',
    avatarInitials: 'SR',
    college: 'Jadavpur University',
    degree: 'B.E. Computer Science',
    academicYear: '3rd Year',
    technicalSkills: ['React', 'Next.js', 'TypeScript', 'Node.js', 'Database'],
    nonTechnicalSkills: ['QA & Testing', 'Technical Writing'],
    interests: ['Developer Tools', 'Web Development', 'Open Source'],
    experienceLevel: 'Intermediate',
    preferredDomains: ['Developer Tools', 'Web Development'],
    preferredRoles: ['Full-Stack Developer', 'Frontend Engineer'],
    weeklyHours: 14,
    schedules: ['Weekdays', 'Evenings'],
    githubUrl: 'https://github.com/siddharth-roy-demo',
    linkedinUrl: 'https://linkedin.com/in/siddharth-roy-demo',
    bio: 'Open-source contributor building fast web dashboards and documentation portals.',
    onboardingCompleted: true,
  },
  {
    id: 'stu-14',
    email: 'tanvi.deshmukh@demo.crewcove.edu',
    name: 'Tanvi Deshmukh',
    avatarInitials: 'TD',
    college: 'IIT Roorkee',
    degree: 'B.Tech Chemical Eng.',
    academicYear: '3rd Year',
    technicalSkills: ['Python', 'Data Science', 'UI/UX', 'Figma'],
    nonTechnicalSkills: ['Domain Research', 'Pitching & Presentation', 'User Research'],
    interests: ['Sustainability', 'Healthcare Technology', 'Climate Tech'],
    experienceLevel: 'Intermediate',
    preferredDomains: ['Sustainability', 'Healthcare Technology'],
    preferredRoles: ['Domain Specialist', 'Product Designer'],
    weeklyHours: 12,
    schedules: ['Weekends', 'Evenings'],
    githubUrl: 'https://github.com/tanvi-deshmukh-demo',
    linkedinUrl: 'https://linkedin.com/in/tanvi-deshmukh-demo',
    bio: 'Sustainability researcher translating lifecycle carbon metrics into clear visual experiences.',
    onboardingCompleted: true,
  },
  {
    id: 'stu-15',
    email: 'ishaan.mehta@demo.crewcove.edu',
    name: 'Ishaan Mehta',
    avatarInitials: 'IM',
    college: 'NSUT Delhi',
    degree: 'B.Tech Computer Science',
    academicYear: '2nd Year',
    technicalSkills: ['JavaScript', 'React', 'Tailwind CSS', 'Node.js'],
    nonTechnicalSkills: ['Project Coordination', 'QA & Testing'],
    interests: ['Web Development', 'Education', 'Developer Tools'],
    experienceLevel: 'Beginner',
    preferredDomains: ['Web Development', 'Education'],
    preferredRoles: ['Frontend Developer', 'QA Engineer'],
    weeklyHours: 12,
    schedules: ['Weekdays', 'Weekends'],
    githubUrl: 'https://github.com/ishaan-mehta-demo',
    linkedinUrl: 'https://linkedin.com/in/ishaan-mehta-demo',
    bio: 'Eager sophomore looking to contribute to real-world React codebases and learn agile workflows.',
    onboardingCompleted: true,
  },
  {
    id: 'stu-16',
    email: 'riya.sen@demo.crewcove.edu',
    name: 'Riya Sen',
    avatarInitials: 'RS',
    college: 'IIIT Delhi',
    degree: 'B.Tech CS & Design',
    academicYear: '3rd Year',
    technicalSkills: ['NLP', 'Python', 'Machine Learning', 'React', 'UI/UX'],
    nonTechnicalSkills: ['User Research', 'Technical Writing'],
    interests: ['Education', 'Artificial Intelligence', 'Language Learning'],
    experienceLevel: 'Intermediate',
    preferredDomains: ['Education', 'Artificial Intelligence'],
    preferredRoles: ['AI Engineer', 'UX Engineer'],
    weeklyHours: 14,
    schedules: ['Weekdays', 'Evenings'],
    githubUrl: 'https://github.com/riya-sen-demo',
    linkedinUrl: 'https://linkedin.com/in/riya-sen-demo',
    bio: 'Exploring intelligent tutoring systems and conversational interfaces for college students.',
    onboardingCompleted: true,
  },
];

const SEED_PROJECTS: Project[] = [
  {
    id: 'proj-1',
    title: 'AI Healthcare Assistant',
    description:
      'A clinical triage and symptom-structuring assistant for campus health centers that summarizes patient history and flags urgent risk factors for doctors.',
    problemStatement:
      'University clinics face long wait times and unstructured intake notes. Students struggle to communicate symptoms clearly while doctors spend 40% of consultations on manual data entry.',
    domain: 'Healthcare Technology',
    requiredTechSkills: ['React', 'Python', 'Machine Learning', 'UI/UX', 'Database'],
    requiredNonTechSkills: ['Domain Research'],
    experienceLevel: 'Advanced',
    teamSize: 4,
    weeklyCommitment: 12,
    availabilityRequirements: ['Weekdays', 'Evenings'],
    deadline: '2026-12-28',
    collaborationMode: 'Hybrid',
    requiredRoles: ['Frontend Lead', 'Backend Engineer', 'ML Engineer', 'Domain Researcher'],
    ownerId: 'stu-1',
    members: [
      { studentId: 'stu-1', role: 'Frontend Lead', joinedAt: '2026-11-20', isOwner: true },
      { studentId: 'stu-2', role: 'Backend Engineer', joinedAt: '2026-11-22' },
    ],
    status: 'Open',
    createdAt: '2026-11-20',
  },
  {
    id: 'proj-2',
    title: 'CampusCarbon Telemetry',
    description:
      'Real-time energy and waste monitoring platform for university hostels using low-cost IoT sensors and actionable sustainability scorecards.',
    problemStatement:
      'Campuses lack granular visibility into hostel electricity and water spikes, making student-led sustainability drives hard to measure.',
    domain: 'Sustainability',
    requiredTechSkills: ['IoT', 'Python', 'React', 'UI/UX', 'AWS'],
    requiredNonTechSkills: ['Domain Research'],
    experienceLevel: 'Intermediate',
    teamSize: 4,
    weeklyCommitment: 10,
    availabilityRequirements: ['Weekdays', 'Weekends'],
    deadline: '2027-01-15',
    collaborationMode: 'On-Campus',
    requiredRoles: ['IoT Engineer', 'Frontend Developer', 'UI/UX Designer', 'Sustainability Analyst'],
    ownerId: 'stu-5',
    members: [
      { studentId: 'stu-5', role: 'IoT Engineer', joinedAt: '2026-11-25', isOwner: true },
      { studentId: 'stu-14', role: 'Sustainability Analyst', joinedAt: '2026-11-27' },
    ],
    status: 'Open',
    createdAt: '2026-11-25',
  },
  {
    id: 'proj-3',
    title: 'FinSight Student Ledger',
    description:
      'Automated expense splitting, scholarship tracking, and cash-flow forecasting built specifically for college students and club treasurers.',
    problemStatement:
      'Students manage shared hostel expenses and club budgets across messy spreadsheets and chat threads, leading to missed reimbursements and overdrafts.',
    domain: 'FinTech',
    requiredTechSkills: ['React', 'Node.js', 'PostgreSQL', 'Data Science', 'TypeScript'],
    requiredNonTechSkills: ['Business Strategy'],
    experienceLevel: 'Intermediate',
    teamSize: 4,
    weeklyCommitment: 12,
    availabilityRequirements: ['Weekends', 'Evenings'],
    deadline: '2027-01-10',
    collaborationMode: 'Remote',
    requiredRoles: ['Full-Stack Developer', 'Backend Lead', 'Data Scientist', 'Product Manager'],
    ownerId: 'stu-4',
    members: [
      { studentId: 'stu-4', role: 'Full-Stack Developer', joinedAt: '2026-11-18', isOwner: true },
      { studentId: 'stu-12', role: 'Product Manager', joinedAt: '2026-11-19' },
    ],
    status: 'Open',
    createdAt: '2026-11-18',
  },
  {
    id: 'proj-4',
    title: 'CodePulse PR Reviewer',
    description:
      'A lightweight CLI and web dashboard that detects architectural drift, missing tests, and security anti-patterns in student hackathon repositories.',
    problemStatement:
      'Fast-moving student teams push broken PRs right before demos because enterprise static analysis tools are too complex to configure.',
    domain: 'Developer Tools',
    requiredTechSkills: ['Go', 'TypeScript', 'React', 'Docker', 'Cybersecurity'],
    requiredNonTechSkills: ['Technical Writing'],
    experienceLevel: 'Advanced',
    teamSize: 3,
    weeklyCommitment: 14,
    availabilityRequirements: ['Weekdays', 'Evenings'],
    deadline: '2027-01-05',
    collaborationMode: 'Remote',
    requiredRoles: ['Systems Engineer', 'Frontend Engineer', 'DevSecOps Engineer'],
    ownerId: 'stu-7',
    members: [
      { studentId: 'stu-7', role: 'Systems Engineer', joinedAt: '2026-11-28', isOwner: true },
    ],
    status: 'Open',
    createdAt: '2026-11-28',
  },
  {
    id: 'proj-5',
    title: 'StudyGraph Adaptive Tutor',
    description:
      'Interactive concept-graph learning platform that maps prerequisite gaps from lecture notes and generates targeted practice quizzes.',
    problemStatement:
      'Students cramming for exams cannot tell which foundational concepts they are missing, resulting in inefficient passive re-reading.',
    domain: 'Education',
    requiredTechSkills: ['NLP', 'Python', 'React', 'UI/UX', 'PostgreSQL'],
    requiredNonTechSkills: ['User Research'],
    experienceLevel: 'Intermediate',
    teamSize: 4,
    weeklyCommitment: 12,
    availabilityRequirements: ['Weekdays', 'Evenings'],
    deadline: '2027-01-20',
    collaborationMode: 'Hybrid',
    requiredRoles: ['AI Engineer', 'UI/UX Designer', 'Backend Developer', 'Frontend Developer'],
    ownerId: 'stu-16',
    members: [
      { studentId: 'stu-16', role: 'AI Engineer', joinedAt: '2026-11-21', isOwner: true },
      { studentId: 'stu-6', role: 'UI/UX Designer', joinedAt: '2026-11-23' },
    ],
    status: 'Open',
    createdAt: '2026-11-21',
  },
  {
    id: 'proj-6',
    title: 'EcoSort Vision Bin',
    description:
      'Edge computer vision system that classifies campus cafeteria waste in real time and displays contamination analytics to facilities teams.',
    problemStatement:
      'Over 60% of recyclable campus waste ends up in landfills due to improper sorting at high-traffic dining halls.',
    domain: 'Artificial Intelligence',
    requiredTechSkills: ['Computer Vision', 'PyTorch', 'Python', 'IoT', 'React'],
    requiredNonTechSkills: ['Pitching & Presentation'],
    experienceLevel: 'Advanced',
    teamSize: 4,
    weeklyCommitment: 14,
    availabilityRequirements: ['Weekdays', 'Evenings'],
    deadline: '2027-01-25',
    collaborationMode: 'On-Campus',
    requiredRoles: ['CV Engineer', 'IoT Engineer', 'Frontend Engineer', 'Product Lead'],
    ownerId: 'stu-9',
    members: [
      { studentId: 'stu-9', role: 'CV Engineer', joinedAt: '2026-11-29', isOwner: true },
    ],
    status: 'Open',
    createdAt: '2026-11-29',
  },
  {
    id: 'proj-7',
    title: 'OpenLab Research Hub',
    description:
      'A modern web portal for undergraduate labs to publish reproducible datasets, recruit research assistants, and track paper milestones.',
    problemStatement:
      'Undergraduates rarely know which faculty labs have open project roles, and lab websites are often outdated static pages.',
    domain: 'Web Development',
    requiredTechSkills: ['Next.js', 'TypeScript', 'PostgreSQL', 'Tailwind CSS', 'Figma'],
    requiredNonTechSkills: ['Technical Writing'],
    experienceLevel: 'Beginner',
    teamSize: 4,
    weeklyCommitment: 10,
    availabilityRequirements: ['Weekends', 'Evenings'],
    deadline: '2027-02-01',
    collaborationMode: 'Remote',
    requiredRoles: ['Full-Stack Developer', 'Frontend Developer', 'UI Designer', 'QA Engineer'],
    ownerId: 'stu-13',
    members: [
      { studentId: 'stu-13', role: 'Full-Stack Developer', joinedAt: '2026-12-01', isOwner: true },
      { studentId: 'stu-15', role: 'Frontend Developer', joinedAt: '2026-12-02' },
    ],
    status: 'Open',
    createdAt: '2026-12-01',
  },
  {
    id: 'proj-8',
    title: 'MicroGrant Treasury',
    description:
      'Transparent milestone-based grant disbursement platform for university innovation cells and student hackathon prizes.',
    problemStatement:
      'Student teams wait months for prototype reimbursements because manual approval chains lack milestone verification.',
    domain: 'FinTech',
    requiredTechSkills: ['Node.js', 'GraphQL', 'TypeScript', 'React', 'AWS'],
    requiredNonTechSkills: ['Business Strategy'],
    experienceLevel: 'Advanced',
    teamSize: 3,
    weeklyCommitment: 15,
    availabilityRequirements: ['Weekdays', 'Evenings'],
    deadline: '2027-01-18',
    collaborationMode: 'Remote',
    requiredRoles: ['Backend Lead', 'Frontend Lead', 'Product Manager'],
    ownerId: 'stu-11',
    members: [
      { studentId: 'stu-11', role: 'Backend Lead', joinedAt: '2026-11-26', isOwner: true },
    ],
    status: 'Open',
    createdAt: '2026-11-26',
  },
  {
    id: 'proj-9',
    title: 'PeerNotes Mobile',
    description:
      'Cross-platform mobile app for collaborative lecture annotation, spaced-repetition flashcards, and study group scheduling.',
    problemStatement:
      'Class notes are scattered across PDFs and messaging apps, making collaborative exam prep fragmented on mobile devices.',
    domain: 'Education',
    requiredTechSkills: ['Flutter', 'Node.js', 'Database', 'UI/UX'],
    requiredNonTechSkills: ['Marketing'],
    experienceLevel: 'Beginner',
    teamSize: 3,
    weeklyCommitment: 8,
    availabilityRequirements: ['Weekends', 'Evenings'],
    deadline: '2027-02-10',
    collaborationMode: 'Remote',
    requiredRoles: ['Mobile Developer', 'Backend Developer', 'UI/UX Designer'],
    ownerId: 'stu-10',
    members: [
      { studentId: 'stu-10', role: 'Mobile Developer', joinedAt: '2026-12-03', isOwner: true },
    ],
    status: 'Open',
    createdAt: '2026-12-03',
  },
  {
    id: 'proj-10',
    title: 'MedScan Triage API',
    description:
      'Open-source diagnostic imaging pipeline for rural clinic screening with automated confidence intervals and doctor handoff.',
    problemStatement:
      'Rural health workers lack rapid preliminary screening tools for common chest X-ray anomalies.',
    domain: 'Healthcare Technology',
    requiredTechSkills: ['Machine Learning', 'Python', 'FastAPI', 'Docker'],
    requiredNonTechSkills: ['Domain Research'],
    experienceLevel: 'Advanced',
    teamSize: 2,
    weeklyCommitment: 14,
    availabilityRequirements: ['Weekdays', 'Weekends'],
    deadline: '2026-12-30',
    collaborationMode: 'Remote',
    requiredRoles: ['ML Engineer', 'Backend Engineer'],
    ownerId: 'stu-3',
    members: [
      { studentId: 'stu-3', role: 'ML Engineer', joinedAt: '2026-11-15', isOwner: true },
      { studentId: 'stu-2', role: 'Backend Engineer', joinedAt: '2026-11-16' },
    ],
    status: 'Closed',
    createdAt: '2026-11-15',
  },
];

const SEED_APPLICATIONS: Application[] = [
  {
    id: 'app-1',
    projectId: 'proj-1',
    studentId: 'stu-3',
    role: 'ML Engineer',
    pitch:
      'I have built clinical NLP triage models using PyTorch and Python. I can own the symptom-classification pipeline and integrate directly with Rohan’s FastAPI backend.',
    status: 'Pending',
    createdAt: '2026-12-10',
  },
  {
    id: 'app-2',
    projectId: 'proj-1',
    studentId: 'stu-8',
    role: 'ML Engineer',
    pitch:
      'Experienced with Python, SQL, and TensorFlow. Excited to help with data preprocessing and model evaluation metrics.',
    status: 'Pending',
    createdAt: '2026-12-11',
  },
  {
    id: 'app-3',
    projectId: 'proj-3',
    studentId: 'stu-11',
    role: 'Backend Lead',
    pitch:
      'I can architect the PostgreSQL ledger schema and Node.js APIs with proper transaction safety.',
    status: 'Pending',
    createdAt: '2026-12-09',
  },
  {
    id: 'app-4',
    projectId: 'proj-4',
    studentId: 'stu-1',
    role: 'Frontend Engineer',
    pitch:
      'Would love to build the PR diff visualization and rule configuration dashboard in React + TypeScript.',
    status: 'Pending',
    createdAt: '2026-12-11',
  },
];

const SEED_TASKS: Task[] = [
  {
    id: 'task-1',
    projectId: 'proj-1',
    title: 'Design patient intake & symptom card UI',
    description: 'Create responsive React components for multi-step symptom intake and doctor summary view.',
    assigneeId: 'stu-1',
    status: 'Completed',
    priority: 'High',
    deadline: '2026-12-14',
    createdAt: '2026-11-24',
  },
  {
    id: 'task-2',
    projectId: 'proj-1',
    title: 'Implement FastAPI intake endpoints & PostgreSQL schema',
    description: 'Set up patient session tables, REST endpoints, and input validation with Pydantic.',
    assigneeId: 'stu-2',
    status: 'In Progress',
    priority: 'High',
    deadline: '2026-12-18',
    createdAt: '2026-11-26',
  },
  {
    id: 'task-3',
    projectId: 'proj-1',
    title: 'Integrate ML triage risk-scoring microservice',
    description: 'Connect symptom payload to ML inference endpoint and render confidence badges.',
    assigneeId: 'stu-1',
    status: 'To Do',
    priority: 'High',
    deadline: '2026-12-22',
    createdAt: '2026-12-05',
  },
  {
    id: 'task-4',
    projectId: 'proj-3',
    title: 'Build split-expense ledger table',
    description: 'Allow students to add shared receipts and compute minimal settlement transfers.',
    assigneeId: 'stu-4',
    status: 'In Progress',
    priority: 'Medium',
    deadline: '2026-12-20',
    createdAt: '2026-12-01',
  },
];

const SEED_MILESTONES: Milestone[] = [
  {
    id: 'ms-1',
    projectId: 'proj-1',
    title: 'Clinical intake wireframes & database schema',
    targetDate: '2026-12-10',
    completed: true,
  },
  {
    id: 'ms-2',
    projectId: 'proj-1',
    title: 'End-to-end API + ML triage integration',
    targetDate: '2026-12-21',
    completed: false,
  },
  {
    id: 'ms-3',
    projectId: 'proj-1',
    title: 'Hackathon demo & campus clinic pilot',
    targetDate: '2026-12-28',
    completed: false,
  },
  {
    id: 'ms-4',
    projectId: 'proj-3',
    title: 'MVP Expense Splitting & Auth',
    targetDate: '2026-12-22',
    completed: false,
  },
];

const SEED_ACTIVITIES: ActivityItem[] = [
  {
    id: 'act-1',
    projectId: 'proj-1',
    actorId: 'stu-1',
    message: 'Created project "AI Healthcare Assistant" and published required skills.',
    createdAt: '2026-11-20',
  },
  {
    id: 'act-2',
    projectId: 'proj-1',
    actorId: 'stu-2',
    message: 'Joined the team as Backend Engineer (Python, Database). Skill coverage rose to 67%.',
    createdAt: '2026-11-22',
  },
  {
    id: 'act-3',
    projectId: 'proj-1',
    actorId: 'stu-1',
    message: 'Completed task "Design patient intake & symptom card UI".',
    createdAt: '2026-12-08',
  },
];

const SEED_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif-1',
    userId: 'stu-1',
    type: 'application',
    title: 'New High-Match Application (80%)',
    message: 'Meera Nair applied to "AI Healthcare Assistant" as ML Engineer. Covers missing skills: Machine Learning, Domain Research.',
    linkRoute: { name: 'project-detail', projectId: 'proj-1' },
    read: false,
    createdAt: '2026-12-10',
  },
  {
    id: 'notif-2',
    userId: 'stu-1',
    type: 'application',
    title: 'New Application Received',
    message: 'Sneha Kulkarni applied to "AI Healthcare Assistant" as ML Engineer.',
    linkRoute: { name: 'project-detail', projectId: 'proj-1' },
    read: false,
    createdAt: '2026-12-11',
  },
  {
    id: 'notif-3',
    userId: 'stu-3',
    type: 'project',
    title: 'Top Project Match Found',
    message: 'Your Machine Learning & Domain Research skills are an 80% match for "AI Healthcare Assistant".',
    linkRoute: { name: 'project-detail', projectId: 'proj-1' },
    read: false,
    createdAt: '2026-12-10',
  },
];

const INITIAL_DATA: AppData = {
  students: SEED_STUDENTS,
  projects: SEED_PROJECTS,
  applications: SEED_APPLICATIONS,
  tasks: SEED_TASKS,
  milestones: SEED_MILESTONES,
  activities: SEED_ACTIVITIES,
  notifications: SEED_NOTIFICATIONS,
  currentUserId: null,
};

// ============================================================================
// 4. DETERMINISTIC MATCHING ENGINE & SKILL-GAP ANALYSIS (PURE LOGIC)
// ============================================================================

/** Canonical form used for every skill/interest comparison. */
export function normalizeSkill(skill: string): string {
  return (skill ?? '').toString().trim().replace(/\s+/g, ' ').toLowerCase();
}

/** De-duplicates case/whitespace variants, keeping the first display spelling. */
export function uniqueSkills(skills: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of skills ?? []) {
    const key = normalizeSkill(raw);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(raw.trim().replace(/\s+/g, ' '));
  }
  return out;
}

function studentSkillSet(student: StudentProfile): Set<string> {
  return new Set(
    [...(student.technicalSkills ?? []), ...(student.nonTechnicalSkills ?? [])]
      .map(normalizeSkill)
      .filter(Boolean)
  );
}

function projectRequiredSkills(project: Project): string[] {
  return uniqueSkills([...(project.requiredTechSkills ?? []), ...(project.requiredNonTechSkills ?? [])]);
}

/** Whole-word/phrase match so interest "Go" does not match "good" or "algorithm". */
function containsPhrase(haystack: string, phrase: string): boolean {
  const needle = normalizeSkill(phrase);
  if (!needle) return false;
  const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[^a-z0-9])${escaped}($|[^a-z0-9])`, 'i').test(haystack.toLowerCase());
}

/**
 * Computes live Skill-Gap Analysis for a project based on its current team members.
 * Required skills = technical + non-technical, de-duplicated case-insensitively.
 */
export function analyzeSkillGap(project: Project, students: StudentProfile[]): SkillGapAnalysis {
  const allRequiredSkills = projectRequiredSkills(project);
  const teamStudents = (project.members ?? [])
    .map((m) => students.find((s) => s.id === m.studentId))
    .filter((s): s is StudentProfile => Boolean(s));
  const teamSkillSets = teamStudents.map((s) => ({ id: s.id, skills: studentSkillSet(s) }));

  const skillOwners: Record<string, string[]> = {};
  allRequiredSkills.forEach((skill) => {
    const key = normalizeSkill(skill);
    const owners = teamSkillSets.filter((t) => t.skills.has(key)).map((t) => t.id);
    if (owners.length > 0) skillOwners[skill] = owners;
  });

  const coveredSkills = allRequiredSkills.filter((skill) => Boolean(skillOwners[skill]?.length));
  const missingSkills = allRequiredSkills.filter((skill) => !skillOwners[skill]?.length);
  const coveragePercent =
    allRequiredSkills.length === 0
      ? 100
      : Math.round((coveredSkills.length / allRequiredSkills.length) * 100);

  return { allRequiredSkills, coveredSkills, missingSkills, coveragePercent, skillOwners };
}

const clamp01 = (n: number) => (Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0);

/**
 * Deterministic, explainable Project-to-Student Compatibility Engine.
 * Weights (sum = 100):
 *  - Required Skill Overlap: 40   (share of ALL required skills the student has;
 *                                  no requirements listed => neutral 50%)
 *  - Complementary Coverage: 25   (share of the team's CURRENT gaps the student fills;
 *                                  no gaps => student's own overlap ratio, since they add depth)
 *  - Availability: 20             (12 weekly hours + 8 schedule overlap; unknown schedule => neutral)
 *  - Shared Interests: 10         (preferred domain + interest / description phrase match)
 *  - Experience: 5
 */
export function calculateMatch(
  project: Project,
  student: StudentProfile,
  allStudents: StudentProfile[]
): MatchResult {
  const gap = analyzeSkillGap(project, allStudents);
  const studentSkillsLower = studentSkillSet(student);
  const has = (sk: string) => studentSkillsLower.has(normalizeSkill(sk));

  // 1. Required Skill Overlap (40 pts)
  const required = gap.allRequiredSkills;
  const matchedSkills = required.filter(has);
  const missingSkills = required.filter((sk) => !has(sk));
  const requiredOverlapRatio = required.length > 0 ? matchedSkills.length / required.length : 0.5;
  const requiredOverlap = Math.round(requiredOverlapRatio * 40);

  // 2. Complementary Skill Coverage (25 pts)
  const complementarySkills = gap.missingSkills.filter(has);
  const complementaryRatio =
    gap.missingSkills.length > 0
      ? complementarySkills.length / gap.missingSkills.length
      : required.length > 0
        ? requiredOverlapRatio
        : 0.5;
  const complementaryCoverage = Math.round(complementaryRatio * 25);

  // Projected coverage if student joins
  const newCoveredCount = gap.coveredSkills.length + complementarySkills.length;
  const projectedCoveragePercent =
    required.length === 0 ? 100 : Math.round((newCoveredCount / required.length) * 100);
  const coverageGainPercent = Math.max(0, projectedCoveragePercent - gap.coveragePercent);

  // 3. Availability Compatibility (20 pts: 12 weekly hours + 8 schedule overlap)
  const hoursRatio =
    project.weeklyCommitment > 0 ? clamp01((student.weeklyHours ?? 0) / project.weeklyCommitment) : 1;
  const projSched = (project.availabilityRequirements ?? []).map(normalizeSkill).filter(Boolean);
  const stuSched = (student.schedules ?? []).map(normalizeSkill).filter(Boolean);
  let schedRatio = 0.5;
  if (projSched.length > 0 && stuSched.length > 0) {
    if (stuSched.includes('flexible') || projSched.includes('flexible')) {
      schedRatio = 1;
    } else {
      schedRatio = projSched.filter((s) => stuSched.includes(s)).length / projSched.length;
    }
  }
  const availabilityMatch = Math.round(hoursRatio * 12 + schedRatio * 8);

  // 4. Shared Interests / Domain Alignment (10 pts)
  const domainKey = normalizeSkill(project.domain);
  const prefersDomain =
    domainKey !== '' && (student.preferredDomains ?? []).some((d) => normalizeSkill(d) === domainKey);
  const projectText = `${project.title ?? ''} ${project.description ?? ''} ${project.domain ?? ''}`;
  const hasInterest = (student.interests ?? []).some(
    (i) => normalizeSkill(i) !== '' && (normalizeSkill(i) === domainKey || containsPhrase(projectText, i))
  );
  const interestAlignment = prefersDomain && hasInterest ? 10 : prefersDomain || hasInterest ? 7 : 2;

  // 5. Experience Compatibility (5 pts)
  const levelMap: Record<ExperienceLevel, number> = { Beginner: 1, Intermediate: 2, Advanced: 3 };
  const diff = (levelMap[student.experienceLevel] ?? 2) - (levelMap[project.experienceLevel] ?? 2);
  const experienceMatch = diff >= 0 ? 5 : diff === -1 ? 3 : 1;

  const score = Math.min(
    100,
    Math.max(0, requiredOverlap + complementaryCoverage + availabilityMatch + interestAlignment + experienceMatch)
  );

  const reasons: string[] = [];
  if (complementarySkills.length > 0) {
    reasons.push(
      `Covers missing team ${complementarySkills.length === 1 ? 'skill' : 'skills'}: ${complementarySkills.join(', ')} (+${coverageGainPercent}% coverage)`
    );
  } else if (matchedSkills.length > 0) {
    reasons.push(`Matches ${matchedSkills.length} required ${matchedSkills.length === 1 ? 'skill' : 'skills'} (${matchedSkills.slice(0, 3).join(', ')})`);
  }
  if (availabilityMatch >= 16) reasons.push(`Strong schedule & ${student.weeklyHours}h/wk availability fit`);
  if (prefersDomain) reasons.push(`Aligned with ${project.domain}`);

  return {
    score,
    breakdown: { requiredOverlap, complementaryCoverage, availabilityMatch, interestAlignment, experienceMatch },
    matchedSkills,
    missingSkills,
    complementarySkills,
    projectedCoveragePercent,
    coverageGainPercent,
    explanation: reasons.length > 0 ? reasons.join(' • ') : 'Partial alignment with project requirements.',
  };
}

export function calculateProfileCompletion(student: StudentProfile): number {
  const checks = [
    Boolean(student.name.trim()),
    Boolean(student.college.trim()),
    Boolean(student.degree.trim()),
    Boolean(student.academicYear.trim()),
    student.technicalSkills.length > 0,
    student.nonTechnicalSkills.length > 0,
    student.preferredDomains.length > 0,
    student.preferredRoles.length > 0,
    student.weeklyHours > 0,
    Boolean(student.bio.trim()),
    Boolean(student.githubUrl.trim() || student.linkedinUrl.trim()),
  ];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}

// ============================================================================
// 5. STATE CONTEXT & PERSISTENCE
// ============================================================================

interface AppContextValue {
  data: AppData;
  currentUser: StudentProfile | null;
  route: RouteState;
  navigate: (next: RouteState) => void;
  toasts: ToastMessage[];
  addToast: (type: ToastMessage['type'], message: string) => void;
  dismissToast: (id: string) => void;
  login: (email: string) => { ok: boolean; error?: string };
  register: (name: string, email: string) => { ok: boolean; error?: string };
  enterDemoMode: (personaId?: string) => void;
  switchPersona: (studentId: string) => void;
  logout: () => void;
  resetDemoData: () => void;
  updateProfile: (updates: Partial<StudentProfile>) => void;
  createProject: (project: Omit<Project, 'id' | 'ownerId' | 'members' | 'status' | 'createdAt'>) => string;
  updateProject: (projectId: string, updates: Partial<Project>) => void;
  toggleProjectStatus: (projectId: string) => void;
  applyToProject: (projectId: string, role: string, pitch: string) => { ok: boolean; error?: string };
  withdrawApplication: (applicationId: string) => void;
  acceptApplication: (applicationId: string) => { ok: boolean; error?: string };
  rejectApplication: (applicationId: string) => void;
  removeMember: (projectId: string, studentId: string) => void;
  createTask: (task: Omit<Task, 'id' | 'createdAt'>) => void;
  updateTask: (taskId: string, updates: Partial<Task>) => void;
  deleteTask: (taskId: string) => void;
  createMilestone: (projectId: string, title: string, targetDate: string) => void;
  toggleMilestone: (milestoneId: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

function loadInitialData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppData>;
      if (parsed && Array.isArray(parsed.students) && Array.isArray(parsed.projects)) {
        // Tolerate older/partial saves and strip any legacy password fields from localStorage.
        const sanitizedStudents: StudentProfile[] = parsed.students.map((st) => {
          const clean = { ...(st as StudentProfile & { password?: string; passwordHash?: string }) };
          delete clean.password;
          delete clean.passwordHash;
          return clean;
        });
        return {
          students: sanitizedStudents,
          projects: parsed.projects,
          applications: Array.isArray(parsed.applications) ? parsed.applications : [],
          tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
          milestones: Array.isArray(parsed.milestones) ? parsed.milestones : [],
          activities: Array.isArray(parsed.activities) ? parsed.activities : [],
          notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
          currentUserId:
            typeof parsed.currentUserId === 'string' &&
            parsed.students.some((st) => st.id === parsed.currentUserId)
              ? parsed.currentUserId
              : null,
        };
      }
    }
  } catch {
    // Fallback to seed data
  }
  return INITIAL_DATA;
}

let uidCounter = 0;
/** Collision-safe id (Date.now() alone collides when two records are created in the same ms). */
export function uid(prefix: string): string {
  uidCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${uidCounter}-${Math.random().toString(36).slice(2, 7)}`;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function todayISO(): string {
  return new Date().toISOString().split('T')[0];
}

/** Date `days` from today as YYYY-MM-DD (used for form defaults instead of hardcoded calendar dates). */
function daysFromTodayISO(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

// ============================================================================
// 6. REUSABLE DESIGN SYSTEM COMPONENTS
// ============================================================================

const CrewCoveLogo: React.FC<{ size?: 'sm' | 'md' | 'lg' }> = ({ size = 'md' }) => {
  const iconDim = size === 'sm' ? 24 : size === 'lg' ? 36 : 28;
  const textClass =
    size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg';
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={iconDim}
        height={iconDim}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
      >
        <rect width="36" height="36" rx="9" fill="#0F172A" />
        <path
          d="M23.5 12.5C21.8 10.9 19.5 10 17 10C12.0294 10 8 14.0294 8 19C8 23.9706 12.0294 28 17 28C19.5 28 21.8 27.1 23.5 25.5"
          stroke="#FFFFFF"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <circle cx="24.5" cy="14" r="3" fill="#6366F1" />
        <circle cx="24.5" cy="24" r="3" fill="#8B5CF6" />
        <circle cx="17" cy="19" r="2.6" fill="#FFFFFF" />
        <path d="M19.2 17.6L22.2 15.6" stroke="#818CF8" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M19.2 20.4L22.2 22.4" stroke="#A78BFA" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
      <span className={`font-semibold tracking-tight text-[#171717] ${textClass}`}>
        Crew<span className="text-indigo-600">Cove</span>
      </span>
    </div>
  );
};

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';
  size?: 'sm' | 'md' | 'lg';
}

const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}) => {
  const base =
    'inline-flex items-center justify-center gap-2 font-medium rounded-[10px] transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-600/25 disabled:opacity-50 disabled:cursor-not-allowed';
  const variants = {
    primary: 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-[0_1px_2px_rgba(0,0,0,0.05)]',
    secondary: 'bg-[#171717] text-white hover:bg-neutral-800 shadow-[0_1px_2px_rgba(0,0,0,0.05)]',
    outline: 'bg-white text-[#171717] border border-[#EAEAEA] hover:bg-[#FAFAFA] hover:border-neutral-300',
    ghost: 'bg-transparent text-neutral-600 hover:bg-neutral-100 hover:text-[#171717]',
    danger: 'bg-rose-600 text-white hover:bg-rose-700 shadow-[0_1px_2px_rgba(0,0,0,0.05)]',
  };
  const sizes = {
    sm: 'text-xs px-3 py-1.5',
    md: 'text-sm px-4 py-2',
    lg: 'text-sm px-5 py-2.5',
  };
  return (
    <button className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} {...props}>
      {children}
    </button>
  );
};

const Badge: React.FC<{
  children: React.ReactNode;
  variant?: 'neutral' | 'indigo' | 'emerald' | 'amber' | 'rose' | 'violet';
  className?: string;
}> = ({ children, variant = 'neutral', className = '' }) => {
  const styles = {
    neutral: 'bg-[#F5F5F5] text-neutral-700 border-[#EAEAEA]',
    indigo: 'bg-indigo-50/70 text-indigo-700 border-indigo-200/80',
    violet: 'bg-indigo-50/50 text-indigo-700 border-indigo-200/70',
    emerald: 'bg-emerald-50/70 text-emerald-700 border-emerald-200/80',
    amber: 'bg-amber-50/70 text-amber-800 border-amber-200/80',
    rose: 'bg-rose-50/70 text-rose-700 border-rose-200/80',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border ${styles[variant]} ${className}`}
    >
      {children}
    </span>
  );
};

const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: string;
}> = ({ open, onClose, title, subtitle, children, maxWidth = 'max-w-lg' }) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className={`w-full ${maxWidth} bg-white rounded-[14px] border border-[#EAEAEA] shadow-[0_12px_32px_rgba(0,0,0,0.08)] overflow-hidden max-h-[90vh] flex flex-col`}
      >
        <div className="flex items-start justify-between px-6 py-4 border-b border-[#EAEAEA]">
          <div>
            <h3 className="text-base font-semibold text-[#171717]">{title}</h3>
            {subtitle && <p className="text-xs text-neutral-500 mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-[#171717] hover:bg-neutral-100 transition-colors"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
};

const ConfirmDialog: React.FC<{
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({ open, title, message, confirmLabel = 'Confirm', danger = false, onConfirm, onCancel }) => (
  <Modal open={open} onClose={onCancel} title={title} maxWidth="max-w-md">
    <p className="text-sm text-neutral-600 mb-6">{message}</p>
    <div className="flex justify-end gap-2">
      <Button variant="outline" onClick={onCancel}>
        Cancel
      </Button>
      <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm}>
        {confirmLabel}
      </Button>
    </div>
  </Modal>
);

const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useApp();
  if (toasts.length === 0) return null;
  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-auto flex items-center justify-between gap-3 px-4 py-3 rounded-[12px] border shadow-[0_4px_16px_rgba(0,0,0,0.06)] text-sm font-medium bg-white ${
            t.type === 'success'
              ? 'border-emerald-200 text-[#171717]'
              : t.type === 'error'
              ? 'border-rose-200 text-rose-900'
              : 'border-[#EAEAEA] text-[#171717]'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {t.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
            {t.type === 'error' && <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />}
            {t.type === 'info' && <Info className="w-4 h-4 text-indigo-600 shrink-0" />}
            <span>{t.message}</span>
          </div>
          <button
            onClick={() => dismissToast(t.id)}
            className="text-neutral-400 hover:text-[#171717] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
};

const SupabaseStatusModal: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => (
  <Modal
    open={open}
    onClose={onClose}
    title="Backend & Data Persistence Status"
    subtitle="Demo Mode vs. Production Supabase Architecture"
    maxWidth="max-w-xl"
  >
    <div className="space-y-4 text-sm text-slate-600">
      <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3">
        <Database className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold text-amber-900">Active Mode: Demo Mode (Local Persistence)</p>
          <p className="text-xs text-amber-800 mt-1">
            Running without external credentials. All 16 demo student profiles, 10 projects, applications, tasks, and
            notifications persist in your browser&apos;s <code className="font-mono">localStorage</code> under{' '}
            <code className="font-mono">crewcove_demo_v1</code>. Demo data is local to this browser.
          </p>
        </div>
      </div>

      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
        <p className="font-semibold text-slate-900">Production Supabase Mode (Ready for Configuration)</p>
        <p className="text-xs text-slate-600">
          To connect CrewCove to a live PostgreSQL backend, configure{' '}
          <code className="font-mono bg-white px-1.5 py-0.5 rounded border border-slate-200">VITE_SUPABASE_URL</code>{' '}
          and{' '}
          <code className="font-mono bg-white px-1.5 py-0.5 rounded border border-slate-200">
            VITE_SUPABASE_ANON_KEY
          </code>{' '}
          and execute the relational schema with Row Level Security (RLS) policies for:
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
          {[
            'profiles',
            'projects',
            'project_skills',
            'applications',
            'project_members',
            'tasks',
            'milestones',
            'notifications',
          ].map((tbl) => (
            <div
              key={tbl}
              className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-mono text-slate-700 text-center"
            >
              {tbl}
            </div>
          ))}
        </div>
      </div>

      <div className="text-xs text-slate-500">
        Security guarantees enforced in RLS: Users edit only their own profiles; only project owners manage
        applications; users cannot accept their own applications; workspaces &amp; tasks are restricted to verified
        team members.
      </div>
    </div>
  </Modal>
);

// ============================================================================
// 7. PUBLIC LANDING PAGE
// ============================================================================

const LandingPage: React.FC<{ onOpenBackendModal: () => void }> = ({ onOpenBackendModal }) => {
  const { data, navigate, enterDemoMode } = useApp();
  const flagship = data.projects.find((p) => p.id === 'proj-1') || data.projects[0];
  const flagshipGap = analyzeSkillGap(flagship, data.students);
  const topCandidate = data.students.find((s) => s.id === 'stu-3') || data.students[2];
  const topMatch = calculateMatch(flagship, topCandidate, data.students);
  const openProjectsCount = data.projects.filter(
    (p) => p.status === 'Open' && p.members.length < p.teamSize
  ).length;

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#171717]">
      {/* Sticky Navbar */}
      <header className="sticky top-0 z-40 bg-white border-b border-[#EAEAEA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <button onClick={() => navigate({ name: 'landing' })} className="focus:outline-none">
            <CrewCoveLogo />
          </button>
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-neutral-600">
            <a href="#how-it-works" className="hover:text-[#171717] transition-colors">
              How It Works
            </a>
            <a href="#matching-engine" className="hover:text-[#171717] transition-colors">
              Matching Engine
            </a>
            <a href="#skill-gap" className="hover:text-[#171717] transition-colors">
              Skill-Gap
            </a>
            <a href="#projects" className="hover:text-[#171717] transition-colors">
              Projects
            </a>
          </nav>
          <div className="flex items-center gap-2.5">
            <Button variant="ghost" size="sm" onClick={() => navigate({ name: 'login' })}>
              Log In
            </Button>
            <Button size="sm" onClick={() => enterDemoMode('stu-1')}>
              Find Your Team
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="bg-[#FAFAFA] border-b border-[#EAEAEA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="grid lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-[#EAEAEA] text-indigo-600 text-xs font-medium shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
                <Sparkles className="w-3.5 h-3.5" />
                Project-First Student Collaboration
              </div>
              <h1 className="text-3xl sm:text-[42px] font-semibold tracking-tight text-[#171717] leading-[1.14]">
                Find Your People. <span className="text-indigo-600">Build Something Real.</span>
              </h1>
              <p className="text-base sm:text-lg text-neutral-600 leading-relaxed max-w-xl">
                Stop searching chaotic group chats for teammates. CrewCove starts with your project,
                pinpoints missing team skills, and matches you with compatible student builders using
                transparent scoring.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button size="lg" onClick={() => enterDemoMode('stu-1')}>
                  Find Your Team
                  <ArrowRight className="w-4 h-4" />
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  onClick={() => {
                    enterDemoMode('stu-1');
                    navigate({ name: 'discover' });
                  }}
                >
                  Explore Projects
                </Button>
              </div>
              <div className="flex flex-wrap items-center gap-6 pt-2 text-xs text-neutral-500">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  100% Explainable Matching
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Live Skill-Gap Detection
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Instant Demo Mode
                </span>
              </div>
            </div>

            {/* Interactive Live Product Preview Card */}
            <div className="lg:col-span-6">
              <div className="bg-white rounded-[14px] border border-[#EAEAEA] shadow-[0_4px_16px_rgba(0,0,0,0.04)] p-6 space-y-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <Badge variant="indigo">{flagship.domain}</Badge>
                      <Badge variant="neutral">Live Demo Preview</Badge>
                    </div>
                    <h3 className="text-lg font-semibold text-[#171717]">{flagship.title}</h3>
                    <p className="text-xs text-neutral-500 mt-0.5">
                      Team: {flagship.members.length}/{flagship.teamSize} members • {flagship.collaborationMode}
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-semibold tabular-nums text-indigo-600">{flagshipGap.coveragePercent}%</div>
                    <div className="text-[11px] font-medium text-neutral-500 uppercase tracking-wider">
                      Skill Coverage
                    </div>
                  </div>
                </div>

                {/* Progress Bar */}
                <div>
                  <div className="h-2 w-full bg-neutral-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-indigo-600 rounded-full transition-all duration-300"
                      style={{ width: `${flagshipGap.coveragePercent}%` }}
                    />
                  </div>
                </div>

                {/* Covered vs Missing */}
                <div className="grid sm:grid-cols-2 gap-4 pt-1">
                  <div className="p-3.5 rounded-[10px] bg-[#FAFAFA] border border-[#EAEAEA]">
                    <div className="text-xs font-semibold text-[#171717] mb-2 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      Covered Skills ({flagshipGap.coveredSkills.length})
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {flagshipGap.coveredSkills.map((sk) => (
                        <span
                          key={sk}
                          className="px-2 py-0.5 rounded-md bg-white border border-[#EAEAEA] text-xs font-medium text-neutral-700"
                        >
                          {sk}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-[10px] bg-[#FAFAFA] border border-[#EAEAEA]">
                    <div className="text-xs font-semibold text-[#171717] mb-2 flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                      Missing Skills ({flagshipGap.missingSkills.length})
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {flagshipGap.missingSkills.length > 0 ? (
                        flagshipGap.missingSkills.map((sk) => (
                          <span
                            key={sk}
                            className="px-2 py-0.5 rounded-md bg-white border border-amber-200 text-xs font-medium text-amber-800"
                          >
                            {sk}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-emerald-700 font-medium">All required skills covered</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Top Suggested Collaborator */}
                <div className="p-4 rounded-[10px] bg-[#FAFAFA] border border-[#EAEAEA] flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-indigo-600 text-white font-semibold text-sm flex items-center justify-center shrink-0">
                      {topCandidate.avatarInitials}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-[#171717]">{topCandidate.name}</span>
                        <Badge variant="indigo">{topMatch.score}% Match</Badge>
                      </div>
                      <p className="text-xs text-neutral-600 mt-0.5">
                        {topMatch.complementarySkills.length > 0
                          ? `Fills ${topMatch.complementarySkills.join(', ')} (+${topMatch.coverageGainPercent}% team coverage)`
                          : topMatch.explanation}
                      </p>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      enterDemoMode('stu-1');
                      navigate({ name: 'project-detail', projectId: flagship.id });
                    }}
                  >
                    Inspect
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Problem vs Solution */}
      <section className="py-16 lg:py-20 bg-white border-b border-[#EAEAEA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#171717]">
              Why student teams stall before writing a line of code
            </h2>
            <p className="text-neutral-600 mt-3 text-sm sm:text-base">
              Traditional campus networking starts with unstructured chat messages. CrewCove starts with
              the project&apos;s exact skill requirements.
            </p>
          </div>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="p-6 rounded-[14px] border border-[#EAEAEA] bg-[#FAFAFA] space-y-4">
              <Badge variant="rose">The Old Way</Badge>
              <h3 className="text-lg font-semibold text-[#171717]">Unstructured Group Chats</h3>
              <ul className="space-y-3 text-sm text-neutral-600">
                <li className="flex items-start gap-2.5">
                  <XCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  &ldquo;Anyone know ML for a hackathon?&rdquo; buried under 200 messages.
                </li>
                <li className="flex items-start gap-2.5">
                  <XCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  Teams end up with 3 frontend devs and zero backend or ML coverage.
                </li>
                <li className="flex items-start gap-2.5">
                  <XCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  Mismatched weekly availability discovered days before the deadline.
                </li>
              </ul>
            </div>
            <div className="p-6 rounded-[14px] border border-[#EAEAEA] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)] space-y-4">
              <Badge variant="indigo">The CrewCove Way</Badge>
              <h3 className="text-lg font-semibold text-[#171717]">Project-First Skill Matching</h3>
              <ul className="space-y-3 text-sm text-neutral-700">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                  Every project declares required skills, roles, and weekly commitment upfront.
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                  Live Skill-Gap Analysis highlights missing capabilities and who can fill them.
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                  Accepted teammates move directly into a shared Kanban &amp; milestone workspace.
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-16 lg:py-20 bg-[#FAFAFA] border-b border-[#EAEAEA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#171717]">How CrewCove Works</h2>
            <p className="text-neutral-600 mt-2 text-sm sm:text-base">From idea to a balanced, shipping team in three structured steps.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                step: '01',
                icon: Layers,
                title: 'Define Project & Skill Needs',
                desc: 'Publish your problem statement, required technical skills, team capacity, and weekly availability.',
              },
              {
                step: '02',
                icon: Target,
                title: 'Detect Gaps & Match Builders',
                desc: 'CrewCove calculates live team skill coverage and ranks compatible students who fill your missing skills.',
              },
              {
                step: '03',
                icon: FolderKanban,
                title: 'Form Team & Ship Together',
                desc: 'Review structured applications, accept teammates to update coverage, and execute tasks in your workspace.',
              },
            ].map((item) => (
              <div key={item.step} className="bg-white p-6 rounded-[14px] border border-[#EAEAEA] shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 rounded-[10px] bg-indigo-50 text-indigo-600 flex items-center justify-center">
                    <item.icon className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-semibold tabular-nums text-neutral-400 tracking-widest">{item.step}</span>
                </div>
                <h3 className="text-base font-semibold text-[#171717] mb-2">{item.title}</h3>
                <p className="text-sm text-neutral-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Deterministic Matching Engine Showcase */}
      <section id="matching-engine" className="py-16 lg:py-20 bg-white border-b border-[#EAEAEA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 space-y-4">
            <Badge variant="indigo">Transparent Algorithm</Badge>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#171717]">
              Deterministic, Explainable Compatibility Scoring
            </h2>
            <p className="text-neutral-600 text-sm leading-relaxed">
              No black-box scores or random recommendations. Every compatibility percentage is computed
              deterministically across five weighted dimensions so students know exactly why a team fits.
            </p>
          </div>
          <div className="lg:col-span-7 bg-[#FAFAFA] rounded-[14px] border border-[#EAEAEA] p-6 space-y-4">
            {[
              { label: 'Technical Skills', weight: '40%', width: '40%', color: 'bg-indigo-600', desc: 'Direct match between student technical skills and project requirements.' },
              { label: 'Non-Technical Skills', weight: '25%', width: '25%', color: 'bg-indigo-500', desc: 'Product, research, and coordination skills needed by the team.' },
              { label: 'Shared Interests & Domain', weight: '20%', width: '20%', color: 'bg-emerald-600', desc: 'Overlap with project domain and student focus areas.' },
              { label: 'Availability Compatibility', weight: '10%', width: '10%', color: 'bg-neutral-700', desc: 'Alignment of weekly hours and preferred working schedules.' },
              { label: 'Experience Compatibility', weight: '5%', width: '5%', color: 'bg-neutral-500', desc: 'Match between project difficulty and student experience.' },
            ].map((row) => (
              <div key={row.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-[#171717]">{row.label}</span>
                  <span className="font-semibold tabular-nums text-indigo-600">{row.weight}</span>
                </div>
                <div className="h-1.5 bg-neutral-200 rounded-full overflow-hidden">
                  <div className={`h-full ${row.color} rounded-full`} style={{ width: row.width }} />
                </div>
                <p className="text-xs text-neutral-500">{row.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Skill-Gap & Workspace Showcase */}
      <section id="skill-gap" className="py-16 bg-[#FAFAFA] border-b border-[#EAEAEA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid md:grid-cols-2 gap-6">
          <div className="bg-white p-7 rounded-[14px] border border-[#EAEAEA] shadow-[0_1px_2px_rgba(0,0,0,0.03)] space-y-4">
            <div className="w-10 h-10 rounded-[10px] bg-amber-50 text-amber-700 flex items-center justify-center">
              <Target className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-semibold text-[#171717]">Real-Time Skill-Gap Detection</h3>
            <p className="text-sm text-neutral-600 leading-relaxed">
              As teammates join, CrewCove dynamically recalculates the union of your team&apos;s skills
              against project requirements—showing exact coverage gains before you even accept an applicant.
            </p>
            <div className="p-3.5 rounded-[10px] bg-[#FAFAFA] border border-[#EAEAEA] text-xs font-medium text-neutral-700">
              Accepting <span className="text-indigo-600 font-semibold">{topCandidate.name}</span> increases{' '}
              <span className="font-semibold text-[#171717]">{flagship.title}</span> coverage from{' '}
              <span className="text-amber-700 font-semibold tabular-nums">{flagshipGap.coveragePercent}%</span> to{' '}
              <span className="text-emerald-700 font-semibold tabular-nums">{topMatch.projectedCoveragePercent}%</span>.
            </div>
          </div>

          <div className="bg-white p-7 rounded-[14px] border border-[#EAEAEA] shadow-[0_1px_2px_rgba(0,0,0,0.03)] space-y-4">
            <div className="w-10 h-10 rounded-[10px] bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <FolderKanban className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-semibold text-[#171717]">Dedicated Team Workspaces</h3>
            <p className="text-sm text-neutral-600 leading-relaxed">
              Every formed team unlocks a private collaboration workspace with a Kanban task board,
              milestone tracking, skill coverage overview, and chronological activity feed.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <Badge variant="neutral">To Do / In Progress / Done</Badge>
              <Badge variant="neutral">Milestone Progress</Badge>
              <Badge variant="neutral">Member-Only Access</Badge>
            </div>
          </div>
        </div>
      </section>

      {/* Live Example Projects */}
      <section id="projects" className="py-16 lg:py-20 bg-white border-b border-[#EAEAEA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#171717]">Active Student Projects</h2>
              <p className="text-neutral-600 mt-1 text-sm">
                Explore live demo projects currently recruiting teammates across 7 domains.
              </p>
            </div>
            <Button
              variant="outline"
              onClick={() => {
                enterDemoMode('stu-1');
                navigate({ name: 'discover' });
              }}
            >
              Browse All {openProjectsCount} Open Projects
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {data.projects.slice(0, 3).map((proj) => {
              const gap = analyzeSkillGap(proj, data.students);
              return (
                <div
                  key={proj.id}
                  onClick={() => {
                    enterDemoMode('stu-1');
                    navigate({ name: 'project-detail', projectId: proj.id });
                  }}
                  className="cursor-pointer group bg-white rounded-[12px] border border-[#EAEAEA] p-6 shadow-[0_1px_2px_rgba(0,0,0,0.03)] hover:border-neutral-300 hover:shadow-[0_4px_12px_rgba(0,0,0,0.04)] transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <Badge variant="indigo">{proj.domain}</Badge>
                      <span className="text-xs font-medium tabular-nums text-neutral-500">
                        {proj.members.length}/{proj.teamSize} members
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-[#171717] group-hover:text-indigo-600 transition-colors">
                      {proj.title}
                    </h3>
                    <p className="text-xs text-neutral-600 mt-2 line-clamp-2 leading-relaxed">{proj.description}</p>
                  </div>
                  <div className="mt-5 pt-4 border-t border-[#EAEAEA] space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-neutral-500">Skill Coverage</span>
                      <span className="font-semibold tabular-nums text-[#171717]">{gap.coveragePercent}%</span>
                    </div>
                    <div className="h-1.5 bg-neutral-100 rounded-full overflow-hidden">
                      <div className="h-full bg-indigo-600 rounded-full" style={{ width: `${gap.coveragePercent}%` }} />
                    </div>
                    {gap.missingSkills.length > 0 && (
                      <p className="text-[11px] text-amber-700 font-medium">
                        Needs: {gap.missingSkills.slice(0, 3).join(', ')}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Testimonials (Clearly Labeled Fictional Demo Profiles) */}
      <section className="py-16 bg-[#FAFAFA] border-b border-[#EAEAEA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-2xl font-semibold text-[#171717]">Built for Campus Builders</h2>
            <p className="text-xs text-neutral-500 mt-1">
              Illustrative student stories using clearly labeled fictional demo profiles.
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                name: 'Aarav Sharma',
                meta: 'IIT Delhi • Fictional Demo Profile',
                quote:
                  'Skill-gap analysis immediately showed we were missing Machine Learning. We matched with Meera in minutes instead of spamming five group chats.',
              },
              {
                name: 'Meera Nair',
                meta: 'IIIT Hyderabad • Fictional Demo Profile',
                quote:
                  'Instead of guessing which hackathon teams needed ML, CrewCove surfaced projects where my PyTorch background boosted coverage to 100%.',
              },
              {
                name: 'Priya Patel',
                meta: 'BITS Pilani • Fictional Demo Profile',
                quote:
                  'Having availability compatibility and a Kanban workspace in the same platform kept our remote FinTech team aligned all semester.',
              },
            ].map((t) => (
              <div key={t.name} className="bg-white p-6 rounded-[12px] border border-[#EAEAEA] shadow-[0_1px_2px_rgba(0,0,0,0.03)] space-y-3">
                <p className="text-sm text-neutral-600 leading-relaxed">&ldquo;{t.quote}&rdquo;</p>
                <div className="pt-3 border-t border-[#EAEAEA]">
                  <div className="text-sm font-semibold text-[#171717]">{t.name}</div>
                  <div className="text-xs text-neutral-500">{t.meta}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA & Footer */}
      <section className="bg-white py-16 border-b border-[#EAEAEA]">
        <div className="max-w-3xl mx-auto px-4 text-center space-y-5">
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#171717]">Ready to build your next project team?</h2>
          <p className="text-neutral-600 text-sm max-w-xl mx-auto leading-relaxed">
            Launch straight into Demo Mode with 16 realistic student profiles and 10 active projects, or
            create your own student profile.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Button size="lg" onClick={() => enterDemoMode('stu-1')}>
              Launch Demo Workspace
              <ArrowRight className="w-4 h-4" />
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => navigate({ name: 'register' })}
            >
              Create Student Account
            </Button>
          </div>
        </div>
      </section>

      <footer className="bg-[#FAFAFA] py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-500">
          <CrewCoveLogo size="sm" />
          <div className="flex items-center gap-5">
            <button onClick={onOpenBackendModal} className="hover:text-[#171717] font-medium transition-colors">
              Backend / Supabase Status
            </button>
            <span>Demo Mode • Local Persistence</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

// ============================================================================
// 8. AUTHENTICATION (LOGIN / REGISTER)
// ============================================================================

const AuthPage: React.FC<{ mode: 'login' | 'register' }> = ({ mode }) => {
  const { login, register, enterDemoMode, navigate } = useApp();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');

  const demoAccounts = [
    { id: 'stu-1', name: 'Aarav Sharma', role: 'Project Owner • Frontend & UI/UX', email: 'aarav.sharma@demo.crewcove.edu' },
    { id: 'stu-3', name: 'Meera Nair', role: 'ML Specialist • Clinical NLP', email: 'meera.nair@demo.crewcove.edu' },
    { id: 'stu-4', name: 'Priya Patel', role: 'Full-Stack Dev • FinTech Lead', email: 'priya.patel@demo.crewcove.edu' },
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!EMAIL_RE.test(email.trim())) {
      setError('Please enter a valid student email address.');
      return;
    }
    if (mode === 'register') {
      if (name.trim().length < 2) {
        setError('Please enter your full name.');
        return;
      }
      const res = register(name.trim(), email.trim());
      if (!res.ok) setError(res.error || 'Could not create demo profile.');
    } else {
      const res = login(email.trim());
      if (!res.ok) setError(res.error || 'No demo profile found for that email.');
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center mb-6">
        <button type="button" onClick={() => navigate({ name: 'landing' })} className="inline-block">
          <CrewCoveLogo size="lg" />
        </button>
        <h2 className="mt-4 text-2xl font-semibold tracking-tight text-[#171717]">
          {mode === 'login' ? 'Sign in to CrewCove Demo' : 'Create a local demo profile'}
        </h2>
        <p className="mt-1 text-sm text-neutral-600">
          {mode === 'login'
            ? 'Choose a seeded demo student or enter an existing demo email.'
            : 'Set up a local student profile to test matching and team workflows.'}
        </p>
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md bg-white py-8 px-6 sm:px-8 rounded-[14px] border border-[#EAEAEA] shadow-[0_4px_16px_rgba(0,0,0,0.04)] space-y-5">
        <div className="p-3.5 rounded-[10px] bg-[#FAFAFA] border border-[#EAEAEA] text-xs text-neutral-700 flex items-start gap-2.5">
          <Database className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span>
            <strong className="text-[#171717]">Demo Mode Only:</strong> No passwords are collected or stored. Profiles are saved locally in this
            browser&apos;s <code className="font-mono text-[#171717]">localStorage</code> and are not production authentication.
          </span>
        </div>

        {error && (
          <div className="p-3 rounded-[10px] bg-rose-50/80 border border-rose-200 text-xs font-medium text-rose-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1.5">Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Maya Krishnan"
                className="w-full px-3.5 py-2.5 text-sm rounded-[10px] border border-[#EAEAEA] bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600 transition-colors"
                required
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1.5">Demo Student Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="aarav.sharma@demo.crewcove.edu"
              className="w-full px-3.5 py-2.5 text-sm rounded-[10px] border border-[#EAEAEA] bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600 transition-colors"
              required
            />
          </div>

          <Button type="submit" className="w-full" size="lg">
            {mode === 'login' ? 'Enter Demo Account' : 'Create Local Demo Profile'}
          </Button>
        </form>

        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-[#EAEAEA]" />
          </div>
          <div className="relative flex justify-center text-xs">
            <span className="px-2.5 bg-white text-neutral-500">or launch a seeded demo persona</span>
          </div>
        </div>

        <div className="space-y-2">
          {demoAccounts.map((acct) => (
            <button
              key={acct.id}
              type="button"
              onClick={() => enterDemoMode(acct.id)}
              className="w-full text-left px-3.5 py-2.5 rounded-[10px] border border-[#EAEAEA] bg-white hover:border-neutral-300 hover:bg-[#FAFAFA] transition-colors flex items-center justify-between gap-3"
            >
              <div>
                <div className="text-xs font-semibold text-[#171717]">{acct.name}</div>
                <div className="text-[11px] text-neutral-500">{acct.role}</div>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
            </button>
          ))}
        </div>

        <p className="text-center text-xs text-neutral-600 pt-1">
          {mode === 'login' ? (
            <>
              Want to test onboarding?{' '}
              <button
                type="button"
                onClick={() => navigate({ name: 'register' })}
                className="font-semibold text-indigo-600 hover:text-indigo-700"
              >
                Create a local demo profile
              </button>
            </>
          ) : (
            <>
              Already have a demo profile?{' '}
              <button
                type="button"
                onClick={() => navigate({ name: 'login' })}
                className="font-semibold text-indigo-600 hover:text-indigo-700"
              >
                Sign in
              </button>
            </>
          )}
        </p>
      </div>
    </div>
  );
};

// ============================================================================
// 9. ONBOARDING & PROFILE EDITOR
// ============================================================================

const OnboardingProfilePage: React.FC<{ isOnboarding?: boolean }> = ({ isOnboarding = false }) => {
  const { currentUser, updateProfile, navigate, addToast } = useApp();
  const [step, setStep] = useState(1);

  const [name, setName] = useState(currentUser?.name || '');
  const [college, setCollege] = useState(currentUser?.college || '');
  const [degree, setDegree] = useState(currentUser?.degree || '');
  const [academicYear, setAcademicYear] = useState(currentUser?.academicYear || '3rd Year');
  const [bio, setBio] = useState(currentUser?.bio || '');

  const [technicalSkills, setTechnicalSkills] = useState<string[]>(currentUser?.technicalSkills || []);
  const [customSkill, setCustomSkill] = useState('');
  const [nonTechnicalSkills, setNonTechnicalSkills] = useState<string[]>(currentUser?.nonTechnicalSkills || []);
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>(
    currentUser?.experienceLevel || 'Intermediate'
  );

  const [preferredDomains, setPreferredDomains] = useState<string[]>(currentUser?.preferredDomains || []);
  const [preferredRoles, setPreferredRoles] = useState<string>(
    (currentUser?.preferredRoles || []).join(', ')
  );
  const [interests, setInterests] = useState<string>((currentUser?.interests || []).join(', '));
  const [weeklyHours, setWeeklyHours] = useState<number>(currentUser?.weeklyHours || 10);
  const [schedules, setSchedules] = useState<string[]>(currentUser?.schedules || ['Weekdays', 'Evenings']);
  const [githubUrl, setGithubUrl] = useState(currentUser?.githubUrl || '');
  const [linkedinUrl, setLinkedinUrl] = useState(currentUser?.linkedinUrl || '');

  const toggleItem = (setList: React.Dispatch<React.SetStateAction<string[]>>, item: string) => {
    setList((prev) => (prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]));
  };

  const addCustomSkill = () => {
    const trimmed = customSkill.trim();
    if (trimmed && !technicalSkills.some((s) => normalizeSkill(s) === normalizeSkill(trimmed))) {
      setTechnicalSkills((prev) => [...prev, trimmed]);
      setCustomSkill('');
    }
  };

  const handleSave = () => {
    if (!name.trim() || !college.trim()) {
      addToast('error', 'Name and College are required.');
      return;
    }
    updateProfile({
      name: name.trim(),
      avatarInitials: getInitials(name.trim()),
      college: college.trim(),
      degree: degree.trim(),
      academicYear,
      bio: bio.trim(),
      technicalSkills,
      nonTechnicalSkills,
      experienceLevel,
      preferredDomains,
      preferredRoles: preferredRoles
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      interests: interests
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      weeklyHours: Math.max(1, Math.min(40, weeklyHours)),
      schedules,
      githubUrl: githubUrl.trim(),
      linkedinUrl: linkedinUrl.trim(),
      onboardingCompleted: true,
    });
    addToast('success', isOnboarding ? 'Profile completed! Welcome to CrewCove.' : 'Profile updated successfully.');
    navigate({ name: 'dashboard' });
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#171717]">
            {isOnboarding ? 'Complete Your Student Profile' : 'Edit Student Profile'}
          </h1>
          <p className="text-sm text-neutral-600 mt-0.5">
            Your skills, availability, and domains power CrewCove&apos;s deterministic matching engine.
          </p>
        </div>
        {isOnboarding && (
          <Badge variant="indigo">Step {step} of 3</Badge>
        )}
      </div>

      {/* Stepper Tabs */}
      <div className="grid grid-cols-3 gap-2 bg-[#F5F5F5] border border-[#EAEAEA] p-1 rounded-[12px]">
        {[
          { num: 1, label: '1. Academics & Bio' },
          { num: 2, label: '2. Skills & Level' },
          { num: 3, label: '3. Availability & Links' },
        ].map((s) => (
          <button
            key={s.num}
            onClick={() => setStep(s.num)}
            className={`py-2 px-3 rounded-[9px] text-xs font-semibold transition-all ${
              step === s.num
                ? 'bg-white text-[#171717] shadow-[0_1px_2px_rgba(0,0,0,0.04)]'
                : 'text-neutral-600 hover:text-[#171717]'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-[14px] border border-[#EAEAEA] shadow-[0_1px_2px_rgba(0,0,0,0.03)] p-6 space-y-5">
        {step === 1 && (
          <div className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Full Name *</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">College / University *</label>
                <input
                  value={college}
                  onChange={(e) => setCollege(e.target.value)}
                  placeholder="e.g., IIT Delhi"
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Degree & Major</label>
                <input
                  value={degree}
                  onChange={(e) => setDegree(e.target.value)}
                  placeholder="e.g., B.Tech Computer Science"
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Academic Year</label>
                <select
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                >
                  {['1st Year', '2nd Year', '3rd Year', '4th Year', 'Graduate'].map((yr) => (
                    <option key={yr} value={yr}>
                      {yr}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Short Introduction</label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Tell teammates what you love building..."
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                Technical Skills ({technicalSkills.length} selected)
              </label>
              <div className="flex flex-wrap gap-2 mb-3">
                {TECH_SKILLS_LIST.map((skill) => {
                  const active = technicalSkills.includes(skill);
                  return (
                    <button
                      key={skill}
                      type="button"
                      onClick={() => toggleItem(setTechnicalSkills, skill)}
                      className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                        active
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300'
                      }`}
                    >
                      {skill}
                    </button>
                  );
                })}
              </div>
              <div className="flex gap-2">
                <input
                  value={customSkill}
                  onChange={(e) => setCustomSkill(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addCustomSkill())}
                  placeholder="Add custom skill (e.g., Kubernetes)"
                  className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-slate-200"
                />
                <Button type="button" size="sm" variant="outline" onClick={addCustomSkill}>
                  Add
                </Button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-2">Non-Technical Skills</label>
              <div className="flex flex-wrap gap-2">
                {NON_TECH_SKILLS_LIST.map((skill) => {
                  const active = nonTechnicalSkills.includes(skill);
                  return (
                    <button
                      key={skill}
                      type="button"
                      onClick={() => toggleItem(setNonTechnicalSkills, skill)}
                      className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                        active
                          ? 'bg-[#171717] text-white border-[#171717]'
                          : 'bg-white text-neutral-700 border-[#EAEAEA] hover:border-neutral-300'
                      }`}
                    >
                      {skill}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-2">Experience Level</label>
              <div className="grid grid-cols-3 gap-3">
                {EXPERIENCE_LEVELS.map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setExperienceLevel(lvl)}
                    className={`py-2.5 rounded-[10px] border text-xs font-semibold transition-colors ${
                      experienceLevel === lvl
                        ? 'bg-indigo-50/70 border-indigo-600 text-indigo-700'
                        : 'bg-white border-[#EAEAEA] text-neutral-600 hover:bg-[#FAFAFA]'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">Preferred Project Domains</label>
              <div className="flex flex-wrap gap-2">
                {DOMAINS.map((dom) => {
                  const active = preferredDomains.includes(dom);
                  return (
                    <button
                      key={dom}
                      type="button"
                      onClick={() => toggleItem(setPreferredDomains, dom)}
                      className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                        active
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300'
                      }`}
                    >
                      {dom}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Preferred Roles (comma separated)
                </label>
                <input
                  value={preferredRoles}
                  onChange={(e) => setPreferredRoles(e.target.value)}
                  placeholder="Frontend Lead, ML Engineer"
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Interests (comma separated)
                </label>
                <input
                  value={interests}
                  onChange={(e) => setInterests(e.target.value)}
                  placeholder="Climate Tech, NLP, Design Systems"
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Weekly Availability: <span className="text-indigo-600">{weeklyHours} hrs/week</span>
                </label>
                <input
                  type="range"
                  min={2}
                  max={30}
                  value={weeklyHours}
                  onChange={(e) => setWeeklyHours(Number(e.target.value))}
                  className="w-full accent-indigo-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Preferred Schedule</label>
                <div className="flex flex-wrap gap-2">
                  {SCHEDULES_LIST.map((sch) => (
                    <button
                      key={sch}
                      type="button"
                      onClick={() => toggleItem(setSchedules, sch)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium border ${
                        schedules.includes(sch)
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-600 border-slate-200'
                      }`}
                    >
                      {sch}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">GitHub URL</label>
                <input
                  value={githubUrl}
                  onChange={(e) => setGithubUrl(e.target.value)}
                  placeholder="https://github.com/username"
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">LinkedIn URL</label>
                <input
                  value={linkedinUrl}
                  onChange={(e) => setLinkedinUrl(e.target.value)}
                  placeholder="https://linkedin.com/in/username"
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200"
                />
              </div>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between pt-4 border-t border-slate-100">
          <Button
            variant="outline"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
          >
            <ChevronLeft className="w-4 h-4" />
            Previous
          </Button>
          <div className="flex gap-2">
            {step < 3 ? (
              <Button onClick={() => setStep((s) => Math.min(3, s + 1))}>
                Next
                <ChevronRight className="w-4 h-4" />
              </Button>
            ) : (
              <Button onClick={handleSave}>
                <Check className="w-4 h-4" />
                Save Profile
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 10. PERSONALIZED STUDENT DASHBOARD
// ============================================================================

const DashboardPage: React.FC = () => {
  const { data, currentUser, navigate, withdrawApplication } = useApp();

  const ownedProjects = useMemo(
    () => (currentUser ? data.projects.filter((p) => p.ownerId === currentUser.id) : []),
    [data.projects, currentUser]
  );

  // Recommended Projects (excludes own, joined, closed, full)
  const recommendedProjects = useMemo(() => {
    if (!currentUser) return [];
    return data.projects
      .filter(
        (p) =>
          p.status === 'Open' &&
          p.members.length < p.teamSize &&
          !p.members.some((m) => m.studentId === currentUser.id)
      )
      .map((p) => ({
        project: p,
        match: calculateMatch(p, currentUser, data.students),
      }))
      .sort((a, b) => b.match.score - a.match.score)
      .slice(0, 3);
  }, [data.projects, data.students, currentUser]);

  // Recommended Collaborators for user's owned open projects
  const recommendedCollaborators = useMemo(() => {
    if (!currentUser) return [];
    const targetProject = ownedProjects.find((p) => p.status === 'Open' && p.members.length < p.teamSize);
    if (!targetProject) return [];
    const rejectedIds = new Set(
      data.applications
        .filter((a) => a.projectId === targetProject.id && a.status === 'Rejected')
        .map((a) => a.studentId)
    );
    return data.students
      .filter(
        (s) =>
          s.id !== currentUser.id &&
          !targetProject.members.some((m) => m.studentId === s.id) &&
          !rejectedIds.has(s.id)
      )
      .map((s) => ({
        student: s,
        project: targetProject,
        match: calculateMatch(targetProject, s, data.students),
      }))
      .sort((a, b) => b.match.score - a.match.score)
      .slice(0, 3);
  }, [ownedProjects, data.students, data.applications, currentUser]);

  if (!currentUser) return null;

  const profilePct = calculateProfileCompletion(currentUser);

  const myProjects = data.projects.filter((p) =>
    p.members.some((m) => m.studentId === currentUser.id)
  );
  const myApps = data.applications.filter((a) => a.studentId === currentUser.id);
  const pendingApps = myApps.filter((a) => a.status === 'Pending');
  const myTasks = data.tasks.filter(
    (t) => t.assigneeId === currentUser.id && t.status !== 'Completed'
  );
  const myNotifs = data.notifications
    .filter((n) => n.userId === currentUser.id)
    .slice(0, 4);

  return (
    <div className="space-y-6">
      {/* Welcome & Profile Completion */}
      <div className="bg-white rounded-[14px] border border-[#EAEAEA] shadow-[0_1px_2px_rgba(0,0,0,0.03)] p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#171717]">
            Welcome back, {currentUser.name.split(' ')[0]}
          </h1>
          <p className="text-sm text-neutral-600 mt-1">
            {currentUser.college} • {currentUser.degree} ({currentUser.academicYear})
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <button
            onClick={() => navigate({ name: 'profile' })}
            className="text-left p-3 rounded-[10px] bg-[#FAFAFA] border border-[#EAEAEA] hover:border-neutral-300 transition-colors min-w-[220px]"
          >
            <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
              <span className="text-neutral-700">Profile Completion</span>
              <span className="text-indigo-600 tabular-nums">{profilePct}%</span>
            </div>
            <div className="h-1.5 bg-neutral-200 rounded-full overflow-hidden">
              <div className="h-full bg-indigo-600 rounded-full" style={{ width: `${profilePct}%` }} />
            </div>
          </button>
          <Button onClick={() => navigate({ name: 'create-project' })}>
            <Plus className="w-4 h-4" />
            New Project
          </Button>
        </div>
      </div>

      {/* Summary Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Active Projects', value: myProjects.length, icon: FolderKanban },
          { label: 'Created Projects', value: ownedProjects.length, icon: Briefcase },
          { label: 'Pending Applications', value: pendingApps.length, icon: Clock },
          { label: 'Open Tasks', value: myTasks.length, icon: ListTodo },
        ].map((stat) => (
          <div key={stat.label} className="bg-white rounded-[12px] border border-[#EAEAEA] shadow-[0_1px_2px_rgba(0,0,0,0.03)] p-4 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-[10px] bg-[#FAFAFA] border border-[#EAEAEA] text-[#171717] flex items-center justify-center shrink-0">
              <stat.icon className="w-4 h-4" />
            </div>
            <div>
              <div className="text-2xl font-semibold tabular-nums text-[#171717]">{stat.value}</div>
              <div className="text-xs text-neutral-500 font-medium">{stat.label}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Main Column */}
        <div className="lg:col-span-8 space-y-6">
          {/* Top Recommended Projects */}
          <div className="bg-white rounded-[14px] border border-[#EAEAEA] shadow-[0_1px_2px_rgba(0,0,0,0.03)] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-[#171717]">Recommended Projects for You</h2>
                <p className="text-xs text-neutral-500">Ranked by deterministic skill &amp; availability compatibility</p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => navigate({ name: 'discover' })}>
                Explore All
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </div>
            {recommendedProjects.length === 0 ? (
              <p className="text-sm text-neutral-500 py-4">No open projects available right now.</p>
            ) : (
              <div className="space-y-3">
                {recommendedProjects.map(({ project, match }) => (
                  <div
                    key={project.id}
                    onClick={() => navigate({ name: 'project-detail', projectId: project.id })}
                    className="cursor-pointer p-4 rounded-[12px] border border-[#EAEAEA] hover:border-neutral-300 hover:bg-[#FAFAFA] transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold text-[#171717]">{project.title}</span>
                        <Badge variant="indigo">{project.domain}</Badge>
                        <Badge variant="neutral">{match.score}% Match</Badge>
                      </div>
                      <p className="text-xs text-neutral-600">{match.explanation}</p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-neutral-400 shrink-0 hidden sm:block" />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recommended Collaborators for Owned Projects */}
          {recommendedCollaborators.length > 0 && (
            <div className="bg-white rounded-[14px] border border-[#EAEAEA] shadow-[0_1px_2px_rgba(0,0,0,0.03)] p-6 space-y-4">
              <div>
                <h2 className="text-base font-semibold text-[#171717]">
                  Suggested Teammates for &ldquo;{recommendedCollaborators[0].project.title}&rdquo;
                </h2>
                <p className="text-xs text-neutral-500">Students who directly fill your team&apos;s missing skills</p>
              </div>
              <div className="grid sm:grid-cols-3 gap-3">
                {recommendedCollaborators.map(({ student, project, match }) => (
                  <div
                    key={student.id}
                    onClick={() => navigate({ name: 'project-detail', projectId: project.id })}
                    className="cursor-pointer p-4 rounded-[12px] border border-[#EAEAEA] hover:border-neutral-300 hover:bg-[#FAFAFA] transition-colors space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <div className="w-8 h-8 rounded-full bg-indigo-600 text-white text-xs font-semibold flex items-center justify-center">
                        {student.avatarInitials}
                      </div>
                      <Badge variant="emerald">{match.score}% Match</Badge>
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-[#171717]">{student.name}</div>
                      <div className="text-[11px] text-neutral-500">{student.college}</div>
                    </div>
                    {match.complementarySkills.length > 0 && (
                      <div className="text-[11px] font-medium text-indigo-700 bg-indigo-50/70 border border-indigo-200/70 px-2 py-1 rounded-md">
                        Fills: {match.complementarySkills.join(', ')} (+{match.coverageGainPercent}%)
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Active Projects & Team Workspaces */}
          <div className="bg-white rounded-[14px] border border-[#EAEAEA] shadow-[0_1px_2px_rgba(0,0,0,0.03)] p-6 space-y-4">
            <h2 className="text-base font-semibold text-[#171717]">My Active Teams &amp; Workspaces</h2>
            {myProjects.length === 0 ? (
              <p className="text-sm text-neutral-500">You haven&apos;t joined a project yet. Explore projects to apply!</p>
            ) : (
              <div className="grid sm:grid-cols-2 gap-3">
                {myProjects.map((proj) => {
                  const gap = analyzeSkillGap(proj, data.students);
                  const member = proj.members.find((m) => m.studentId === currentUser.id);
                  return (
                    <div
                      key={proj.id}
                      className="p-4 rounded-[12px] border border-[#EAEAEA] flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-[#171717]">{proj.title}</span>
                          <Badge variant={proj.status === 'Open' ? 'emerald' : 'neutral'}>{proj.status}</Badge>
                        </div>
                        <p className="text-xs text-neutral-500 mt-0.5">
                          Role: {member?.role} • Skill Coverage: {gap.coveragePercent}%
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          className="flex-1"
                          onClick={() => navigate({ name: 'workspace', projectId: proj.id })}
                        >
                          Open Workspace
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => navigate({ name: 'project-detail', projectId: proj.id })}
                        >
                          Details
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Sidebar Column */}
        <div className="lg:col-span-4 space-y-6">
          {/* Pending Applications */}
          <div className="bg-white rounded-[14px] border border-[#EAEAEA] shadow-[0_1px_2px_rgba(0,0,0,0.03)] p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#171717]">My Applications</h2>
            {myApps.length === 0 ? (
              <p className="text-xs text-neutral-500">No applications submitted yet.</p>
            ) : (
              <div className="space-y-2.5">
                {myApps.map((app) => {
                  const proj = data.projects.find((p) => p.id === app.projectId);
                  if (!proj) return null;
                  return (
                    <div key={app.id} className="p-3 rounded-[10px] bg-[#FAFAFA] border border-[#EAEAEA] space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <button
                          onClick={() => navigate({ name: 'project-detail', projectId: proj.id })}
                          className="text-xs font-semibold text-[#171717] hover:text-indigo-600 text-left"
                        >
                          {proj.title}
                        </button>
                        <Badge
                          variant={
                            app.status === 'Accepted'
                              ? 'emerald'
                              : app.status === 'Rejected'
                              ? 'rose'
                              : 'amber'
                          }
                        >
                          {app.status}
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-neutral-500">
                        <span>Role: {app.role}</span>
                        {app.status === 'Pending' && (
                          <button
                            onClick={() => withdrawApplication(app.id)}
                            className="text-rose-600 hover:underline font-medium"
                          >
                            Withdraw
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Upcoming Tasks */}
          <div className="bg-white rounded-[14px] border border-[#EAEAEA] shadow-[0_1px_2px_rgba(0,0,0,0.03)] p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#171717]">My Upcoming Tasks</h2>
            {myTasks.length === 0 ? (
              <p className="text-xs text-neutral-500">All caught up! No pending tasks assigned.</p>
            ) : (
              <div className="space-y-2">
                {myTasks.slice(0, 4).map((task) => {
                  const proj = data.projects.find((p) => p.id === task.projectId);
                  return (
                    <div
                      key={task.id}
                      onClick={() => navigate({ name: 'workspace', projectId: task.projectId })}
                      className="cursor-pointer p-3 rounded-[10px] border border-[#EAEAEA] hover:border-neutral-300 hover:bg-[#FAFAFA] transition-colors"
                    >
                      <div className="text-xs font-semibold text-[#171717]">{task.title}</div>
                      <div className="flex items-center justify-between text-[11px] text-neutral-500 mt-1">
                        <span>{proj?.title}</span>
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Calendar className="w-3 h-3" />
                          {task.deadline}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Recent Notifications */}
          <div className="bg-white rounded-[14px] border border-[#EAEAEA] shadow-[0_1px_2px_rgba(0,0,0,0.03)] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#171717]">Recent Notifications</h2>
              <button
                onClick={() => navigate({ name: 'notifications' })}
                className="text-xs font-medium text-indigo-600 hover:underline"
              >
                View all
              </button>
            </div>
            {myNotifs.length === 0 ? (
              <p className="text-xs text-neutral-500">No notifications yet.</p>
            ) : (
              <div className="space-y-2">
                {myNotifs.map((n) => (
                  <div
                    key={n.id}
                    onClick={() => n.linkRoute && navigate(n.linkRoute)}
                    className={`cursor-pointer p-3 rounded-[10px] border text-xs ${
                      n.read ? 'bg-white border-[#EAEAEA]' : 'bg-indigo-50/40 border-indigo-200/80'
                    }`}
                  >
                    <div className="font-semibold text-[#171717]">{n.title}</div>
                    <p className="text-neutral-600 mt-0.5 line-clamp-2">{n.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 11. PROJECT DISCOVERY
// ============================================================================

const DiscoverPage: React.FC = () => {
  const { data, currentUser, navigate } = useApp();
  const [search, setSearch] = useState('');
  const [domainFilter, setDomainFilter] = useState('All');
  const [skillFilter, setSkillFilter] = useState('All');
  const [expFilter, setExpFilter] = useState('All');
  const [modeFilter, setModeFilter] = useState('All');
  const [openOnly, setOpenOnly] = useState(true);
  const [sortBy, setSortBy] = useState<'match' | 'newest' | 'deadline' | 'spots'>('match');

  const filtered = useMemo(() => {
    return data.projects
      .filter((p) => {
        if (openOnly && (p.status !== 'Open' || p.members.length >= p.teamSize)) return false;
        if (domainFilter !== 'All' && p.domain !== domainFilter) return false;
        if (expFilter !== 'All' && p.experienceLevel !== expFilter) return false;
        if (modeFilter !== 'All' && p.collaborationMode !== modeFilter) return false;
        const allProjectSkills = [...p.requiredTechSkills, ...p.requiredNonTechSkills];
        if (
          skillFilter !== 'All' &&
          !allProjectSkills.some((s) => normalizeSkill(s) === normalizeSkill(skillFilter))
        ) {
          return false;
        }
        if (search.trim()) {
          const q = search.toLowerCase();
          const matchText =
            p.title.toLowerCase().includes(q) ||
            p.description.toLowerCase().includes(q) ||
            allProjectSkills.some((s) => s.toLowerCase().includes(q));
          if (!matchText) return false;
        }
        return true;
      })
      .map((p) => ({
        project: p,
        gap: analyzeSkillGap(p, data.students),
        match: currentUser ? calculateMatch(p, currentUser, data.students) : null,
      }))
      .sort((a, b) => {
        if (sortBy === 'match') return (b.match?.score || 0) - (a.match?.score || 0);
        if (sortBy === 'newest') return b.project.createdAt.localeCompare(a.project.createdAt);
        if (sortBy === 'deadline') return a.project.deadline.localeCompare(b.project.deadline);
        const spotsA = a.project.teamSize - a.project.members.length;
        const spotsB = b.project.teamSize - b.project.members.length;
        return spotsB - spotsA;
      });
  }, [data.projects, data.students, currentUser, search, domainFilter, skillFilter, expFilter, modeFilter, openOnly, sortBy]);

  const clearFilters = () => {
    setSearch('');
    setDomainFilter('All');
    setSkillFilter('All');
    setExpFilter('All');
    setModeFilter('All');
    setOpenOnly(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#171717]">Discover Projects</h1>
          <p className="text-sm text-neutral-600 mt-0.5">
            Find teams that need your exact skills. Compatibility scores update live.
          </p>
        </div>
        <Button onClick={() => navigate({ name: 'create-project' })}>
          <Plus className="w-4 h-4" />
          Create Project
        </Button>
      </div>

      {/* Search & Filters */}
      <div className="bg-white rounded-[12px] border border-[#EAEAEA] shadow-[0_1px_2px_rgba(0,0,0,0.03)] p-4 space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by project title, description, or skill (e.g., Machine Learning)..."
              className="w-full pl-10 pr-4 py-2 text-sm rounded-[10px] border border-[#EAEAEA] bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
            />
          </div>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="px-3 py-2 text-sm rounded-[10px] border border-[#EAEAEA] bg-white font-medium text-[#171717]"
          >
            <option value="match">Sort: Best Match %</option>
            <option value="newest">Sort: Newest</option>
            <option value="deadline">Sort: Soonest Deadline</option>
            <option value="spots">Sort: Most Open Spots</option>
          </select>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3 items-center">
          <select
            value={domainFilter}
            onChange={(e) => setDomainFilter(e.target.value)}
            className="px-3 py-1.5 text-xs rounded-[8px] border border-[#EAEAEA] bg-white text-neutral-700"
          >
            <option value="All">All Domains</option>
            {DOMAINS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <select
            value={skillFilter}
            onChange={(e) => setSkillFilter(e.target.value)}
            className="px-3 py-1.5 text-xs rounded-[8px] border border-[#EAEAEA] bg-white text-neutral-700"
          >
            <option value="All">All Skills</option>
            <optgroup label="Technical Skills">
              {TECH_SKILLS_LIST.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </optgroup>
            <optgroup label="Non-Technical Skills">
              {NON_TECH_SKILLS_LIST.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </optgroup>
          </select>

          <select
            value={expFilter}
            onChange={(e) => setExpFilter(e.target.value)}
            className="px-3 py-1.5 text-xs rounded-[8px] border border-[#EAEAEA] bg-white text-neutral-700"
          >
            <option value="All">All Levels</option>
            {EXPERIENCE_LEVELS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>

          <select
            value={modeFilter}
            onChange={(e) => setModeFilter(e.target.value)}
            className="px-3 py-1.5 text-xs rounded-[8px] border border-[#EAEAEA] bg-white text-neutral-700"
          >
            <option value="All">All Modes</option>
            {COLLAB_MODES.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-neutral-700 cursor-pointer col-span-2 sm:col-span-1">
            <input
              type="checkbox"
              checked={openOnly}
              onChange={(e) => setOpenOnly(e.target.checked)}
              className="rounded border-neutral-300 text-indigo-600 focus:ring-indigo-500"
            />
            Open Spots Only
          </label>
        </div>
      </div>

      {/* Results Count */}
      <div className="text-xs font-medium text-neutral-500">
        Showing {filtered.length} {filtered.length === 1 ? 'project' : 'projects'}
      </div>

      {/* Grid or Empty State */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-[14px] border border-[#EAEAEA] p-12 text-center space-y-3">
          <Compass className="w-10 h-10 text-neutral-300 mx-auto" />
          <h3 className="text-base font-semibold text-[#171717]">No matching projects found</h3>
          <p className="text-xs text-neutral-500 max-w-sm mx-auto">
            Try adjusting your skill, domain, or open-spots filters to discover more student teams.
          </p>
          <Button variant="outline" size="sm" onClick={clearFilters}>
            Clear All Filters
          </Button>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map(({ project, gap, match }) => {
            const owner = data.students.find((s) => s.id === project.ownerId);
            return (
              <div
                key={project.id}
                onClick={() => navigate({ name: 'project-detail', projectId: project.id })}
                className="cursor-pointer group bg-white rounded-[12px] border border-[#EAEAEA] p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] hover:border-neutral-300 hover:shadow-[0_4px_12px_rgba(0,0,0,0.04)] transition-all flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="indigo">{project.domain}</Badge>
                    {match && (
                      <Badge variant={match.score >= 80 ? 'emerald' : match.score >= 60 ? 'indigo' : 'neutral'}>
                        {match.score}% Match
                      </Badge>
                    )}
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-[#171717] group-hover:text-indigo-600 transition-colors">
                      {project.title}
                    </h3>
                    <p className="text-xs text-neutral-600 mt-1 line-clamp-2 leading-relaxed">{project.description}</p>
                  </div>

                  {/* Required Skills Preview */}
                  <div className="flex flex-wrap gap-1.5">
                    {project.requiredTechSkills.map((sk) => {
                      const isMissing = gap.missingSkills.includes(sk);
                      return (
                        <span
                          key={sk}
                          className={`px-2 py-0.5 rounded-md text-[11px] font-medium border ${
                            isMissing
                              ? 'bg-amber-50/70 text-amber-800 border-amber-200/80'
                              : 'bg-[#FAFAFA] text-neutral-700 border-[#EAEAEA]'
                          }`}
                        >
                          {sk}
                        </span>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-3 border-t border-[#EAEAEA] space-y-2.5">
                  <div className="flex items-center justify-between text-xs text-neutral-500">
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Users className="w-3.5 h-3.5" />
                      {project.members.length}/{project.teamSize} members
                    </span>
                    <span>{project.collaborationMode}</span>
                    <span className="tabular-nums">{project.weeklyCommitment}h/wk</span>
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-neutral-500">Owner: {owner?.name}</span>
                    <span className="font-semibold tabular-nums text-indigo-600">
                      {gap.coveragePercent}% Skill Coverage
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 12. PROJECT DETAILS, SKILL-GAP ANALYSIS & APPLICATIONS
// ============================================================================

const ProjectDetailPage: React.FC<{ projectId: string }> = ({ projectId }) => {
  const {
    data,
    currentUser,
    navigate,
    applyToProject,
    withdrawApplication,
    acceptApplication,
    rejectApplication,
    toggleProjectStatus,
    removeMember,
    addToast,
  } = useApp();

  const project = data.projects.find((p) => p.id === projectId);
  const [applyOpen, setApplyOpen] = useState(false);
  const [applyRole, setApplyRole] = useState(project?.requiredRoles[0] || 'Contributor');
  const [applyPitch, setApplyPitch] = useState('');
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null);

  if (!project || !currentUser) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
        <p className="text-sm text-slate-600">Project not found.</p>
        <Button className="mt-4" variant="outline" onClick={() => navigate({ name: 'discover' })}>
          Back to Discovery
        </Button>
      </div>
    );
  }

  const isOwner = project.ownerId === currentUser.id;
  const isMember = project.members.some((m) => m.studentId === currentUser.id);
  const isFull = project.members.length >= project.teamSize;
  const gap = analyzeSkillGap(project, data.students);
  const myMatch = calculateMatch(project, currentUser, data.students);

  const projectApps = data.applications.filter((a) => a.projectId === project.id);
  const myApp = projectApps.find((a) => a.studentId === currentUser.id);

  // Suggested Collaborators ranked by Matching Engine
  const rejectedIds = new Set(
    projectApps.filter((a) => a.status === 'Rejected').map((a) => a.studentId)
  );
  const suggestedCollaborators = data.students
    .filter(
      (s) =>
        !project.members.some((m) => m.studentId === s.id) &&
        !rejectedIds.has(s.id)
    )
    .map((s) => ({
      student: s,
      match: calculateMatch(project, s, data.students),
    }))
    .sort((a, b) => b.match.score - a.match.score)
    .slice(0, 4);

  const handleApplySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (applyPitch.trim().length < 10) {
      addToast('error', 'Please write a short pitch (at least 10 characters).');
      return;
    }
    const res = applyToProject(project.id, applyRole, applyPitch.trim());
    if (res.ok) {
      setApplyOpen(false);
      setApplyPitch('');
    } else if (res.error) {
      addToast('error', res.error);
    }
  };

  return (
    <div className="space-y-6">
      {/* Back Button */}
      <button
        onClick={() => navigate({ name: 'discover' })}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-500 hover:text-[#171717] transition-colors"
      >
        <ChevronLeft className="w-4 h-4" />
        Back to Projects
      </button>

      {/* Header Card */}
      <div className="bg-white rounded-[14px] border border-[#EAEAEA] shadow-[0_1px_2px_rgba(0,0,0,0.03)] p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="indigo">{project.domain}</Badge>
              <Badge variant={project.status === 'Open' ? 'emerald' : 'neutral'}>{project.status}</Badge>
              <Badge variant="neutral">{project.experienceLevel}</Badge>
              <Badge variant="neutral">{project.collaborationMode}</Badge>
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-[#171717]">{project.title}</h1>
            <p className="text-sm text-neutral-600 max-w-3xl leading-relaxed">{project.description}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {isMember && (
              <Button onClick={() => navigate({ name: 'workspace', projectId: project.id })}>
                <FolderKanban className="w-4 h-4" />
                Open Workspace
              </Button>
            )}
            {isOwner && (
              <>
                <Button
                  variant="outline"
                  onClick={() => navigate({ name: 'edit-project', projectId: project.id })}
                >
                  <Edit3 className="w-4 h-4" />
                  Edit
                </Button>
                <Button variant="outline" onClick={() => toggleProjectStatus(project.id)}>
                  {project.status === 'Open' ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
                  {project.status === 'Open' ? 'Close Recruiting' : 'Reopen'}
                </Button>
              </>
            )}
            {!isMember && !isOwner && (
              <>
                {myApp ? (
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        myApp.status === 'Accepted'
                          ? 'emerald'
                          : myApp.status === 'Rejected'
                          ? 'rose'
                          : 'amber'
                      }
                    >
                      Application {myApp.status}
                    </Badge>
                    {myApp.status === 'Pending' && (
                      <Button variant="outline" size="sm" onClick={() => withdrawApplication(myApp.id)}>
                        Withdraw
                      </Button>
                    )}
                  </div>
                ) : (
                  <Button
                    disabled={project.status !== 'Open' || isFull}
                    onClick={() => setApplyOpen(true)}
                  >
                    <UserPlus className="w-4 h-4" />
                    {isFull ? 'Team Full' : project.status !== 'Open' ? 'Closed' : 'Apply to Join'}
                  </Button>
                )}
              </>
            )}
          </div>
        </div>

        {/* Metadata Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-[#EAEAEA] text-xs">
          <div>
            <span className="text-neutral-500 block">Team Capacity</span>
            <span className="font-semibold tabular-nums text-[#171717] text-sm">
              {project.members.length} / {project.teamSize} Members
            </span>
          </div>
          <div>
            <span className="text-neutral-500 block">Weekly Commitment</span>
            <span className="font-semibold tabular-nums text-[#171717] text-sm">{project.weeklyCommitment} hrs / week</span>
          </div>
          <div>
            <span className="text-neutral-500 block">Target Deadline</span>
            <span className="font-semibold tabular-nums text-[#171717] text-sm">{project.deadline}</span>
          </div>
          <div>
            <span className="text-neutral-500 block">Your Match Score</span>
            <span className="font-semibold tabular-nums text-indigo-600 text-sm">{myMatch.score}% Compatible</span>
          </div>
        </div>
      </div>

      {/* Main 2-Column Content */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          {/* SKILL-GAP ANALYSIS CARD (Core Differentiator) */}
          <div className="bg-white rounded-[14px] border border-[#EAEAEA] shadow-[0_1px_2px_rgba(0,0,0,0.03)] p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 mb-1">
                  <Target className="w-4 h-4" />
                  Live Skill-Gap Analysis
                </div>
                <h2 className="text-lg font-semibold text-[#171717]">Team Skill Coverage</h2>
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-3xl font-semibold tabular-nums text-indigo-600">{gap.coveragePercent}%</span>
                <span className="text-xs text-neutral-500 font-medium tabular-nums">
                  ({gap.coveredSkills.length}/{gap.allRequiredSkills.length} skills)
                </span>
              </div>
            </div>

            <div className="h-2 bg-neutral-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  gap.coveragePercent === 100 ? 'bg-emerald-600' : 'bg-indigo-600'
                }`}
                style={{ width: `${gap.coveragePercent}%` }}
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-[12px] bg-[#FAFAFA] border border-[#EAEAEA] space-y-2.5">
                <div className="text-xs font-semibold text-[#171717] flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Covered Skills ({gap.coveredSkills.length})
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {gap.coveredSkills.map((sk) => (
                    <span
                      key={sk}
                      className="px-2.5 py-1 rounded-md bg-white border border-[#EAEAEA] text-xs font-medium text-neutral-700"
                    >
                      {sk}
                    </span>
                  ))}
                  {gap.coveredSkills.length === 0 && (
                    <span className="text-xs text-neutral-500">None covered yet.</span>
                  )}
                </div>
              </div>

              <div className="p-4 rounded-[12px] bg-[#FAFAFA] border border-[#EAEAEA] space-y-2.5">
                <div className="text-xs font-semibold text-[#171717] flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 text-amber-600" />
                  Missing Skills ({gap.missingSkills.length})
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {gap.missingSkills.length > 0 ? (
                    gap.missingSkills.map((sk) => (
                      <span
                        key={sk}
                        className="px-2.5 py-1 rounded-md bg-white border border-amber-200 text-xs font-medium text-amber-800"
                      >
                        {sk}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs font-medium text-emerald-700">
                      All required technical skills are covered by the current team!
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Suggested Collaborators */}
            {!isFull && project.status === 'Open' && (
              <div className="pt-3 border-t border-[#EAEAEA] space-y-3">
                <h3 className="text-sm font-semibold text-[#171717]">
                  Top Suggested Collaborators (Ranked by Matching Engine)
                </h3>
                <div className="space-y-2.5">
                  {suggestedCollaborators.map(({ student, match }) => (
                    <div
                      key={student.id}
                      className="p-3.5 rounded-[12px] bg-[#FAFAFA] border border-[#EAEAEA] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-9 h-9 rounded-full bg-indigo-600 text-white text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                          {student.avatarInitials}
                        </div>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-semibold text-[#171717]">{student.name}</span>
                            <Badge variant="indigo">{match.score}% Match</Badge>
                            <span className="text-xs text-neutral-500">{student.college}</span>
                          </div>
                          <p className="text-xs text-neutral-600 mt-0.5">
                            {match.complementarySkills.length > 0 ? (
                              <span className="text-indigo-700 font-medium">
                                Covers missing {match.complementarySkills.join(', ')} (+{match.coverageGainPercent}%
                                team coverage: {gap.coveragePercent}% &rarr; {match.projectedCoveragePercent}%)
                              </span>
                            ) : (
                              match.explanation
                            )}
                          </p>
                        </div>
                      </div>
                      <div className="text-[11px] text-neutral-500 shrink-0 tabular-nums">
                        {student.weeklyHours}h/wk • {student.experienceLevel}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Problem Statement */}
          <div className="bg-white rounded-[14px] border border-[#EAEAEA] shadow-[0_1px_2px_rgba(0,0,0,0.03)] p-6 space-y-3">
            <h2 className="text-base font-semibold text-[#171717]">Problem Statement</h2>
            <p className="text-sm text-neutral-600 leading-relaxed">{project.problemStatement}</p>
            <div className="pt-2">
              <span className="text-xs font-semibold text-neutral-700 block mb-1.5">Open / Required Roles</span>
              <div className="flex flex-wrap gap-2">
                {project.requiredRoles.map((r) => (
                  <Badge key={r} variant="neutral">
                    {r}
                  </Badge>
                ))}
              </div>
            </div>
          </div>

          {/* Applications Management (Owner Only) */}
          {isOwner && (
            <div className="bg-white rounded-[14px] border border-[#EAEAEA] shadow-[0_1px_2px_rgba(0,0,0,0.03)] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-[#171717]">
                    Incoming Applications ({projectApps.length})
                  </h2>
                  <p className="text-xs text-neutral-500">
                    Accepting an applicant immediately adds them to the team and recalculates skill coverage.
                  </p>
                </div>
              </div>

              {projectApps.length === 0 ? (
                <p className="text-sm text-neutral-500 py-2">No applications received yet.</p>
              ) : (
                <div className="space-y-3">
                  {projectApps.map((app) => {
                    const applicant = data.students.find((s) => s.id === app.studentId);
                    if (!applicant) return null;
                    const appMatch = calculateMatch(project, applicant, data.students);
                    return (
                      <div
                        key={app.id}
                        className="p-4 rounded-[12px] border border-[#EAEAEA] space-y-3"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-[#171717] text-white text-xs font-semibold flex items-center justify-center">
                              {applicant.avatarInitials}
                            </div>
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-sm font-semibold text-[#171717]">{applicant.name}</span>
                                <Badge variant="indigo">{appMatch.score}% Match</Badge>
                                <Badge
                                  variant={
                                    app.status === 'Accepted'
                                      ? 'emerald'
                                      : app.status === 'Rejected'
                                      ? 'rose'
                                      : 'amber'
                                  }
                                >
                                  {app.status}
                                </Badge>
                              </div>
                              <div className="text-xs text-neutral-500">
                                Applying for <span className="font-semibold text-neutral-700">{app.role}</span> •{' '}
                                {applicant.college}
                              </div>
                            </div>
                          </div>

                          {app.status === 'Pending' && (
                            <div className="flex items-center gap-2">
                              <Button
                                size="sm"
                                disabled={isFull}
                                onClick={() => {
                                  const res = acceptApplication(app.id);
                                  if (!res.ok && res.error) addToast('error', res.error);
                                }}
                              >
                                <Check className="w-3.5 h-3.5" />
                                Accept
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => rejectApplication(app.id)}
                              >
                                <X className="w-3.5 h-3.5" />
                                Reject
                              </Button>
                            </div>
                          )}
                        </div>

                        <p className="text-xs text-neutral-600 bg-[#FAFAFA] p-3 rounded-[10px] border border-[#EAEAEA]">
                          &ldquo;{app.pitch}&rdquo;
                        </p>

                        {app.status === 'Pending' && appMatch.complementarySkills.length > 0 && (
                          <div className="text-xs font-medium text-emerald-700 flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5" />
                            Impact: Covers {appMatch.complementarySkills.join(', ')} (+
                            {appMatch.coverageGainPercent}% coverage: {gap.coveragePercent}% &rarr;{' '}
                            {appMatch.projectedCoveragePercent}%)
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Column: Team Roster & Compatibility Breakdown */}
        <div className="lg:col-span-4 space-y-6">
          {/* Team Roster */}
          <div className="bg-white rounded-[14px] border border-[#EAEAEA] shadow-[0_1px_2px_rgba(0,0,0,0.03)] p-5 space-y-4">
            <h2 className="text-sm font-semibold text-[#171717]">
              Current Team ({project.members.length}/{project.teamSize})
            </h2>
            <div className="space-y-3">
              {project.members.map((m) => {
                const stu = data.students.find((s) => s.id === m.studentId);
                if (!stu) return null;
                return (
                  <div key={m.studentId} className="p-3 rounded-[10px] bg-[#FAFAFA] border border-[#EAEAEA] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-indigo-600 text-white text-xs font-semibold flex items-center justify-center">
                          {stu.avatarInitials}
                        </div>
                        <div>
                          <div className="text-xs font-semibold text-[#171717]">
                            {stu.name} {m.isOwner && <span className="text-indigo-600">(Owner)</span>}
                          </div>
                          <div className="text-[11px] text-neutral-500">{m.role}</div>
                        </div>
                      </div>
                      {isOwner && !m.isOwner && (
                        <button
                          onClick={() => setConfirmRemove(m.studentId)}
                          className="text-neutral-400 hover:text-rose-600 p-1 transition-colors"
                          title="Remove member"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {stu.technicalSkills.slice(0, 4).map((sk) => (
                        <span
                          key={sk}
                          className="px-2 py-0.5 rounded bg-white border border-[#EAEAEA] text-[10px] font-medium text-neutral-600"
                        >
                          {sk}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Your Match Breakdown */}
          {!isMember && (
            <div className="bg-white rounded-[14px] border border-[#EAEAEA] shadow-[0_1px_2px_rgba(0,0,0,0.03)] p-5 space-y-3.5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[#171717]">Your Compatibility</h2>
                <Badge variant="indigo">{myMatch.score}%</Badge>
              </div>
              <p className="text-xs text-neutral-600 leading-relaxed">{myMatch.explanation}</p>
              <div className="space-y-2.5 pt-2 border-t border-[#EAEAEA] text-xs">
                {[
                  { label: 'Required Skills (40%)', val: myMatch.breakdown.requiredOverlap, max: 40 },
                  { label: 'Complementary Gap Fill (25%)', val: myMatch.breakdown.complementaryCoverage, max: 25 },
                  { label: 'Availability Fit (20%)', val: myMatch.breakdown.availabilityMatch, max: 20 },
                  { label: 'Domain & Interests (10%)', val: myMatch.breakdown.interestAlignment, max: 10 },
                  { label: 'Experience Fit (5%)', val: myMatch.breakdown.experienceMatch, max: 5 },
                ].map((b) => (
                  <div key={b.label} className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-neutral-600">{b.label}</span>
                      <span className="font-semibold tabular-nums text-[#171717]">
                        {b.val}/{b.max}
                      </span>
                    </div>
                    <div className="h-1 bg-neutral-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-indigo-600 rounded-full"
                        style={{ width: `${Math.round((b.val / b.max) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Apply Modal */}
      <Modal
        open={applyOpen}
        onClose={() => setApplyOpen(false)}
        title={`Apply to ${project.title}`}
        subtitle={`Your compatibility score: ${myMatch.score}%`}
      >
        <form onSubmit={handleApplySubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Preferred Role</label>
            <select
              value={applyRole}
              onChange={(e) => setApplyRole(e.target.value)}
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 bg-white"
            >
              {project.requiredRoles.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Why are you a great fit?
            </label>
            <textarea
              rows={4}
              value={applyPitch}
              onChange={(e) => setApplyPitch(e.target.value)}
              placeholder="Share relevant experience, skills you bring, and your weekly availability..."
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              required
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setApplyOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Submit Application</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmRemove)}
        title="Remove Team Member"
        message="Are you sure you want to remove this member from the project? Team skill coverage will be recalculated."
        confirmLabel="Remove Member"
        danger
        onCancel={() => setConfirmRemove(null)}
        onConfirm={() => {
          if (confirmRemove) removeMember(project.id, confirmRemove);
          setConfirmRemove(null);
        }}
      />
    </div>
  );
};

// ============================================================================
// 13. CREATE & EDIT PROJECT FORM
// ============================================================================

const CreateEditProjectPage: React.FC<{ editProjectId?: string }> = ({ editProjectId }) => {
  const { data, currentUser, createProject, updateProject, navigate, addToast } = useApp();
  const existing = editProjectId ? data.projects.find((p) => p.id === editProjectId) : undefined;

  const [title, setTitle] = useState(existing?.title || '');
  const [description, setDescription] = useState(existing?.description || '');
  const [problemStatement, setProblemStatement] = useState(existing?.problemStatement || '');
  const [domain, setDomain] = useState(existing?.domain || DOMAINS[0]);
  const [requiredTechSkills, setRequiredTechSkills] = useState<string[]>(
    existing?.requiredTechSkills || ['React', 'Python']
  );
  const [requiredNonTechSkills, setRequiredNonTechSkills] = useState<string[]>(
    existing?.requiredNonTechSkills || []
  );
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>(
    existing?.experienceLevel || 'Intermediate'
  );
  const [teamSize, setTeamSize] = useState<number>(existing?.teamSize || 4);
  const [weeklyCommitment, setWeeklyCommitment] = useState<number>(existing?.weeklyCommitment || 10);
  const [availabilityRequirements, setAvailabilityRequirements] = useState<string[]>(
    existing?.availabilityRequirements || ['Weekdays', 'Evenings']
  );
  const [deadline, setDeadline] = useState(existing?.deadline || daysFromTodayISO(30));
  const [collaborationMode, setCollaborationMode] = useState<CollaborationMode>(
    existing?.collaborationMode || 'Hybrid'
  );
  const [rolesInput, setRolesInput] = useState(
    existing?.requiredRoles.join(', ') || 'Frontend Developer, Backend Engineer, ML Engineer'
  );

  const toggleArr = (setArr: React.Dispatch<React.SetStateAction<string[]>>, val: string) => {
    setArr((prev) => (prev.includes(val) ? prev.filter((x) => x !== val) : [...prev, val]));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 3) {
      addToast('error', 'Project title must be at least 3 characters.');
      return;
    }
    if (requiredTechSkills.length === 0) {
      addToast('error', 'Select at least one required technical skill.');
      return;
    }
    if (teamSize < 2 || teamSize > 10) {
      addToast('error', 'Team size must be between 2 and 10.');
      return;
    }
    if (existing && teamSize < existing.members.length) {
      addToast('error', `Team size cannot be smaller than current member count (${existing.members.length}).`);
      return;
    }

    const payload = {
      title: title.trim(),
      description: description.trim(),
      problemStatement: problemStatement.trim(),
      domain,
      requiredTechSkills: uniqueSkills(requiredTechSkills),
      requiredNonTechSkills: uniqueSkills(requiredNonTechSkills),
      experienceLevel,
      teamSize,
      weeklyCommitment,
      availabilityRequirements,
      deadline,
      collaborationMode,
      requiredRoles: (() => {
        const parsed = rolesInput
          .split(',')
          .map((r) => r.trim())
          .filter(Boolean);
        return parsed.length > 0 ? parsed : ['Contributor'];
      })(),
    };

    if (existing) {
      updateProject(existing.id, payload);
      addToast('success', 'Project updated successfully.');
      navigate({ name: 'project-detail', projectId: existing.id });
    } else {
      const newId = createProject(payload);
      addToast('success', 'Project published! Skill coverage calculated.');
      navigate({ name: 'project-detail', projectId: newId });
    }
  };

  if (editProjectId && (!existing || existing.ownerId !== currentUser?.id)) {
    return (
      <div className="max-w-lg mx-auto bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-4">
        <h2 className="text-lg font-bold text-slate-900">
          {existing ? 'Only the owner can edit this project' : 'Project not found'}
        </h2>
        <Button onClick={() => navigate({ name: 'discover' })}>Back to Discovery</Button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#171717]">
          {existing ? 'Edit Project' : 'Create a New Project'}
        </h1>
        <p className="text-sm text-neutral-600 mt-0.5">
          Define your required skills and team capacity so CrewCove can match the right collaborators.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-[14px] border border-[#EAEAEA] shadow-[0_1px_2px_rgba(0,0,0,0.03)] p-6 space-y-5">
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-neutral-700 mb-1.5">Project Title *</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Campus Solar Microgrid Optimizer"
              className="w-full px-3.5 py-2 text-sm rounded-[10px] border border-[#EAEAEA] bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
              required
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-neutral-700 mb-1.5">Short Description *</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Concise summary of what your team is building..."
              className="w-full px-3.5 py-2 text-sm rounded-[10px] border border-[#EAEAEA] bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
              required
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-neutral-700 mb-1.5">Problem Statement *</label>
            <textarea
              rows={3}
              value={problemStatement}
              onChange={(e) => setProblemStatement(e.target.value)}
              placeholder="What real-world problem does this solve?"
              className="w-full px-3.5 py-2 text-sm rounded-[10px] border border-[#EAEAEA] bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Domain</label>
            <select
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 bg-white"
            >
              {DOMAINS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Experience Level</label>
            <select
              value={experienceLevel}
              onChange={(e) => setExperienceLevel(e.target.value as ExperienceLevel)}
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 bg-white"
            >
              {EXPERIENCE_LEVELS.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Team Size (2–10)</label>
            <input
              type="number"
              min={2}
              max={10}
              value={teamSize}
              onChange={(e) => setTeamSize(Number(e.target.value))}
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Expected Weekly Commitment (hrs/wk)
            </label>
            <input
              type="number"
              min={2}
              max={35}
              value={weeklyCommitment}
              onChange={(e) => setWeeklyCommitment(Number(e.target.value))}
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Target Deadline</label>
            <input
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Collaboration Mode</label>
            <select
              value={collaborationMode}
              onChange={(e) => setCollaborationMode(e.target.value as CollaborationMode)}
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 bg-white"
            >
              {COLLAB_MODES.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-2">
            Required Technical Skills * ({requiredTechSkills.length} selected)
          </label>
          <div className="flex flex-wrap gap-1.5">
            {TECH_SKILLS_LIST.map((sk) => {
              const active = requiredTechSkills.includes(sk);
              return (
                <button
                  key={sk}
                  type="button"
                  onClick={() => toggleArr(setRequiredTechSkills, sk)}
                  className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-colors ${
                    active
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300'
                  }`}
                >
                  {sk}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-neutral-700 mb-2">
            Required Non-Technical Skills ({requiredNonTechSkills.length} selected)
          </label>
          <div className="flex flex-wrap gap-1.5">
            {NON_TECH_SKILLS_LIST.map((sk) => {
              const active = requiredNonTechSkills.includes(sk);
              return (
                <button
                  key={sk}
                  type="button"
                  onClick={() => toggleArr(setRequiredNonTechSkills, sk)}
                  className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-colors ${
                    active
                      ? 'bg-[#171717] text-white border-[#171717]'
                      : 'bg-white text-neutral-700 border-[#EAEAEA] hover:border-neutral-300'
                  }`}
                >
                  {sk}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-neutral-700 mb-2">Availability Requirements</label>
          <div className="flex flex-wrap gap-2">
            {SCHEDULES_LIST.map((sch) => (
              <button
                key={sch}
                type="button"
                onClick={() => toggleArr(setAvailabilityRequirements, sch)}
                className={`px-3 py-1 rounded-[8px] text-xs font-medium border transition-colors ${
                  availabilityRequirements.includes(sch)
                    ? 'bg-[#171717] text-white border-[#171717]'
                    : 'bg-white text-neutral-600 border-[#EAEAEA] hover:border-neutral-300'
                }`}
              >
                {sch}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
            Required Roles (comma separated)
          </label>
          <input
            value={rolesInput}
            onChange={(e) => setRolesInput(e.target.value)}
            className="w-full px-3.5 py-2 text-sm rounded-[10px] border border-[#EAEAEA] bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
          />
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t border-[#EAEAEA]">
          <Button type="button" variant="outline" onClick={() => navigate({ name: 'dashboard' })}>
            Cancel
          </Button>
          <Button type="submit">{existing ? 'Save Changes' : 'Publish Project'}</Button>
        </div>
      </form>
    </div>
  );
};

// ============================================================================
// 14. COLLABORATION WORKSPACE (KANBAN, MILESTONES, ACTIVITY)
// ============================================================================

const WorkspacePage: React.FC<{ projectId: string }> = ({ projectId }) => {
  const {
    data,
    currentUser,
    navigate,
    createTask,
    updateTask,
    deleteTask,
    createMilestone,
    toggleMilestone,
  } = useApp();

  const [tab, setTab] = useState<'overview' | 'tasks' | 'milestones' | 'activity'>('tasks');
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskAssignee, setTaskAssignee] = useState(currentUser?.id || '');
  const [taskPriority, setTaskPriority] = useState<TaskPriority>('Medium');
  const [taskDeadline, setTaskDeadline] = useState(() => daysFromTodayISO(14));

  const [msTitle, setMsTitle] = useState('');
  const [msDate, setMsDate] = useState(() => daysFromTodayISO(21));

  const project = data.projects.find((p) => p.id === projectId);
  if (!project || !currentUser) return null;

  const isMember = project.members.some((m) => m.studentId === currentUser.id);
  if (!isMember) {
    return (
      <div className="max-w-lg mx-auto bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-bold text-slate-900">Workspace Access Restricted</h2>
        <p className="text-sm text-slate-600">
          Only verified team members of <strong>{project.title}</strong> can access this collaboration
          workspace.
        </p>
        <Button onClick={() => navigate({ name: 'project-detail', projectId: project.id })}>
          View Project Details
        </Button>
      </div>
    );
  }

  const gap = analyzeSkillGap(project, data.students);
  const tasks = data.tasks.filter((t) => t.projectId === project.id);
  const milestones = data.milestones.filter((m) => m.projectId === project.id);
  const activities = data.activities
    .filter((a) => a.projectId === project.id)
    .slice()
    .reverse();

  const completedTasksCount = tasks.filter((t) => t.status === 'Completed').length;
  const progressPct = tasks.length === 0 ? 0 : Math.round((completedTasksCount / tasks.length) * 100);

  const openNewTaskModal = () => {
    setEditingTask(null);
    setTaskTitle('');
    setTaskDesc('');
    setTaskAssignee(currentUser.id);
    setTaskPriority('Medium');
    setTaskDeadline(daysFromTodayISO(14));
    setTaskModalOpen(true);
  };

  const openEditTaskModal = (t: Task) => {
    setEditingTask(t);
    setTaskTitle(t.title);
    setTaskDesc(t.description);
    setTaskAssignee(t.assigneeId);
    setTaskPriority(t.priority);
    setTaskDeadline(t.deadline);
    setTaskModalOpen(true);
  };

  const handleSaveTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    if (editingTask) {
      updateTask(editingTask.id, {
        title: taskTitle.trim(),
        description: taskDesc.trim(),
        assigneeId: taskAssignee,
        priority: taskPriority,
        deadline: taskDeadline,
      });
    } else {
      createTask({
        projectId: project.id,
        title: taskTitle.trim(),
        description: taskDesc.trim(),
        assigneeId: taskAssignee,
        status: 'To Do',
        priority: taskPriority,
        deadline: taskDeadline,
      });
    }
    setTaskModalOpen(false);
  };

  const handleAddMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!msTitle.trim()) return;
    createMilestone(project.id, msTitle.trim(), msDate);
    setMsTitle('');
  };

  return (
    <div className="space-y-6">
      {/* Workspace Header */}
      <div className="bg-white rounded-[14px] border border-[#EAEAEA] shadow-[0_1px_2px_rgba(0,0,0,0.03)] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="indigo">Team Workspace</Badge>
            <span className="text-xs text-neutral-500 tabular-nums">{project.members.length} members</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#171717]">{project.title}</h1>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate({ name: 'project-detail', projectId: project.id })}
          >
            Project Page
          </Button>
          <Button size="sm" onClick={openNewTaskModal}>
            <Plus className="w-4 h-4" />
            Add Task
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#EAEAEA] pb-2">
        {[
          { id: 'tasks', label: `Task Board (${tasks.length})`, icon: ListTodo },
          { id: 'overview', label: 'Overview & Skills', icon: Layers },
          { id: 'milestones', label: `Milestones (${milestones.length})`, icon: Flag },
          { id: 'activity', label: 'Activity Log', icon: Activity },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as typeof tab)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-[10px] text-xs font-semibold transition-colors ${
              tab === t.id
                ? 'bg-[#171717] text-white'
                : 'text-neutral-600 hover:bg-neutral-100 hover:text-[#171717]'
            }`}
          >
            <t.icon className="w-3.5 h-3.5" />
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB: KANBAN TASK BOARD */}
      {tab === 'tasks' && (
        <div className="grid md:grid-cols-3 gap-5">
          {(['To Do', 'In Progress', 'Completed'] as TaskStatus[]).map((col) => {
            const colTasks = tasks.filter((t) => t.status === col);
            const dotColor =
              col === 'Completed'
                ? 'bg-emerald-600'
                : col === 'In Progress'
                ? 'bg-indigo-600'
                : 'bg-neutral-400';
            return (
              <div key={col} className="bg-[#F5F5F5] rounded-[12px] border border-[#EAEAEA] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-neutral-700">
                    <span className={`w-2 h-2 rounded-full ${dotColor}`} />
                    {col}
                  </span>
                  <Badge variant="neutral">{colTasks.length}</Badge>
                </div>
                <div className="space-y-3">
                  {colTasks.map((task) => {
                    const assignee = data.students.find((s) => s.id === task.assigneeId);
                    return (
                      <div
                        key={task.id}
                        className="bg-white rounded-[10px] border border-[#EAEAEA] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] space-y-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-sm font-semibold text-slate-900 leading-snug">{task.title}</h4>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              onClick={() => openEditTaskModal(task)}
                              className="p-1 text-slate-400 hover:text-indigo-600"
                              title="Edit task"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => deleteTask(task.id)}
                              className="p-1 text-slate-400 hover:text-rose-600"
                              title="Delete task"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        {task.description && (
                          <p className="text-xs text-slate-600 line-clamp-2">{task.description}</p>
                        )}
                        <div className="flex items-center justify-between text-[11px] text-slate-500">
                          <span className="font-medium text-slate-700">{assignee?.name || 'Unassigned'}</span>
                          <Badge
                            variant={
                              task.priority === 'High'
                                ? 'rose'
                                : task.priority === 'Medium'
                                ? 'amber'
                                : 'neutral'
                            }
                          >
                            {task.priority}
                          </Badge>
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                          <span className="text-[11px] text-slate-400">{task.deadline}</span>
                          <div className="flex gap-1">
                            {col !== 'To Do' && (
                              <button
                                onClick={() =>
                                  updateTask(task.id, {
                                    status: col === 'Completed' ? 'In Progress' : 'To Do',
                                  })
                                }
                                className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-[10px] font-semibold text-slate-700"
                              >
                                &larr;
                              </button>
                            )}
                            {col !== 'Completed' && (
                              <button
                                onClick={() =>
                                  updateTask(task.id, {
                                    status: col === 'To Do' ? 'In Progress' : 'Completed',
                                  })
                                }
                                className="px-2 py-0.5 rounded bg-indigo-50 hover:bg-indigo-100 text-[10px] font-semibold text-indigo-700"
                              >
                                Move &rarr;
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  {colTasks.length === 0 && (
                    <div className="text-center py-6 text-xs text-slate-400">No tasks in {col}</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB: OVERVIEW */}
      {tab === 'overview' && (
        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Task Progress</h3>
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-600">Completed Tasks</span>
              <span className="font-bold text-indigo-600">{progressPct}%</span>
            </div>
            <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full bg-indigo-600 rounded-full" style={{ width: `${progressPct}%` }} />
            </div>
            <p className="text-xs text-slate-500">
              {completedTasksCount} of {tasks.length} tasks completed • Target Deadline: {project.deadline}
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Team Skill Coverage ({gap.coveragePercent}%)</h3>
            <div className="flex flex-wrap gap-1.5">
              {gap.coveredSkills.map((sk) => (
                <Badge key={sk} variant="emerald">
                  {sk}
                </Badge>
              ))}
              {gap.missingSkills.map((sk) => (
                <Badge key={sk} variant="amber">
                  Missing: {sk}
                </Badge>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB: MILESTONES */}
      {tab === 'milestones' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
          <form onSubmit={handleAddMilestone} className="flex flex-col sm:flex-row gap-3">
            <input
              value={msTitle}
              onChange={(e) => setMsTitle(e.target.value)}
              placeholder="New milestone title..."
              className="flex-1 px-3.5 py-2 text-sm rounded-lg border border-slate-200"
              required
            />
            <input
              type="date"
              value={msDate}
              onChange={(e) => setMsDate(e.target.value)}
              className="px-3.5 py-2 text-sm rounded-lg border border-slate-200"
              required
            />
            <Button type="submit">Add Milestone</Button>
          </form>

          <div className="space-y-2.5">
            {milestones.map((ms) => (
              <div
                key={ms.id}
                onClick={() => toggleMilestone(ms.id)}
                className="cursor-pointer p-4 rounded-xl border border-slate-200 hover:border-indigo-300 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-5 h-5 rounded-md border flex items-center justify-center ${
                      ms.completed
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    {ms.completed && <Check className="w-3.5 h-3.5" />}
                  </div>
                  <span
                    className={`text-sm font-medium ${
                      ms.completed ? 'line-through text-slate-400' : 'text-slate-900'
                    }`}
                  >
                    {ms.title}
                  </span>
                </div>
                <span className="text-xs text-slate-500">{ms.targetDate}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: ACTIVITY */}
      {tab === 'activity' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
          {activities.length === 0 ? (
            <p className="text-sm text-slate-500">No activity recorded yet.</p>
          ) : (
            activities.map((act) => {
              const actor = data.students.find((s) => s.id === act.actorId);
              return (
                <div key={act.id} className="flex items-start gap-3 py-2.5 border-b border-slate-100 last:border-0">
                  <div className="w-7 h-7 rounded-full bg-slate-900 text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                    {actor?.avatarInitials || 'SY'}
                  </div>
                  <div className="text-xs">
                    <span className="font-semibold text-slate-900">{actor?.name || 'System'}</span>{' '}
                    <span className="text-slate-600">{act.message}</span>
                    <div className="text-[11px] text-slate-400 mt-0.5">{act.createdAt}</div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Task Modal */}
      <Modal
        open={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        title={editingTask ? 'Edit Task' : 'Create Task'}
      >
        <form onSubmit={handleSaveTask} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Task Title *</label>
            <input
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Description</label>
            <textarea
              rows={3}
              value={taskDesc}
              onChange={(e) => setTaskDesc(e.target.value)}
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200"
            />
          </div>
          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Assignee</label>
              <select
                value={taskAssignee}
                onChange={(e) => setTaskAssignee(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white"
              >
                {project.members.map((m) => {
                  const s = data.students.find((st) => st.id === m.studentId);
                  return (
                    <option key={m.studentId} value={m.studentId}>
                      {s?.name}
                    </option>
                  );
                })}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Priority</label>
              <select
                value={taskPriority}
                onChange={(e) => setTaskPriority(e.target.value as TaskPriority)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white"
              >
                {(['Low', 'Medium', 'High'] as TaskPriority[]).map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Deadline</label>
              <input
                type="date"
                value={taskDeadline}
                onChange={(e) => setTaskDeadline(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setTaskModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">{editingTask ? 'Save Task' : 'Create Task'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

// ============================================================================
// 15. NOTIFICATIONS PAGE
// ============================================================================

const NotificationsPage: React.FC = () => {
  const { data, currentUser, markNotificationRead, markAllNotificationsRead, navigate } = useApp();
  if (!currentUser) return null;

  const list = data.notifications
    .filter((n) => n.userId === currentUser.id)
    .slice()
    .reverse();

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-[#171717]">Notifications</h1>
            <p className="text-sm text-neutral-600 mt-0.5">
              Applications, team updates, and task assignments.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={markAllNotificationsRead}>
            Mark all as read
          </Button>
        </div>
      </div>

      <div className="bg-white rounded-[14px] border border-[#EAEAEA] shadow-[0_1px_2px_rgba(0,0,0,0.03)] divide-y divide-[#EAEAEA]">
        {list.length === 0 ? (
          <div className="p-10 text-center text-sm text-neutral-500">No notifications yet.</div>
        ) : (
          list.map((n) => (
            <div
              key={n.id}
              onClick={() => {
                markNotificationRead(n.id);
                if (n.linkRoute) navigate(n.linkRoute);
              }}
              className={`cursor-pointer p-4 flex items-start justify-between gap-4 hover:bg-[#FAFAFA] transition-colors ${
                !n.read ? 'bg-indigo-50/30' : ''
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  {!n.read && <span className="w-2 h-2 rounded-full bg-indigo-600 shrink-0" />}
                  <span className="text-sm font-semibold text-[#171717]">{n.title}</span>
                </div>
                <p className="text-xs text-neutral-600">{n.message}</p>
                <span className="text-[11px] text-neutral-400 block">{n.createdAt}</span>
              </div>
              {n.linkRoute && <ChevronRight className="w-4 h-4 text-neutral-400 shrink-0 mt-1" />}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

// ============================================================================
// 16. AUTHENTICATED APP SHELL (SIDEBAR + TOPBAR + DEMO CONTROLS)
// ============================================================================

const AuthenticatedShell: React.FC<{
  children: React.ReactNode;
  onOpenBackendModal: () => void;
}> = ({ children, onOpenBackendModal }) => {
  const { data, currentUser, route, navigate, logout, switchPersona, resetDemoData } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  if (!currentUser) return null;

  const unreadCount = data.notifications.filter(
    (n) => n.userId === currentUser.id && !n.read
  ).length;

  const navItems: { label: string; route: RouteState; icon: React.FC<{ className?: string }> }[] = [
    { label: 'Dashboard', route: { name: 'dashboard' }, icon: LayoutDashboard },
    { label: 'Discover Projects', route: { name: 'discover' }, icon: Compass },
    { label: 'Create Project', route: { name: 'create-project' }, icon: Plus },
    { label: 'Notifications', route: { name: 'notifications' }, icon: Bell },
    { label: 'My Profile', route: { name: 'profile' }, icon: User },
  ];

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 bg-white border-r border-[#EAEAEA] fixed inset-y-0 z-30">
        <div className="h-16 px-5 flex items-center border-b border-[#EAEAEA]">
          <button onClick={() => navigate({ name: 'dashboard' })}>
            <CrewCoveLogo />
          </button>
        </div>

        <nav className="flex-1 p-3.5 space-y-1">
          {navItems.map((item) => {
            const active = route.name === item.route.name;
            return (
              <button
                key={item.label}
                onClick={() => navigate(item.route)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-[10px] text-sm font-medium transition-colors ${
                  active
                    ? 'bg-indigo-50/80 text-indigo-700 font-semibold'
                    : 'text-neutral-600 hover:bg-[#FAFAFA] hover:text-[#171717]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <item.icon className={`w-4 h-4 ${active ? 'text-indigo-600' : 'text-neutral-500'}`} />
                  {item.label}
                </span>
                {item.route.name === 'notifications' && unreadCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-indigo-600 text-white text-[10px] font-semibold tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3.5 border-t border-[#EAEAEA] space-y-1">
          <button
            onClick={onOpenBackendModal}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-[8px] text-xs font-medium text-neutral-600 hover:bg-[#FAFAFA] hover:text-[#171717] transition-colors"
          >
            <Database className="w-3.5 h-3.5 text-amber-600" />
            Backend / Supabase Status
          </button>
          <button
            onClick={logout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-[8px] text-xs font-medium text-neutral-600 hover:bg-rose-50 hover:text-rose-700 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/30" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative w-64 max-w-[80vw] bg-white h-full flex flex-col z-10 border-r border-[#EAEAEA] shadow-[0_12px_32px_rgba(0,0,0,0.08)]">
            <div className="h-16 px-5 flex items-center justify-between border-b border-[#EAEAEA]">
              <CrewCoveLogo size="sm" />
              <button onClick={() => setMobileMenuOpen(false)} className="p-1 text-neutral-500 hover:text-[#171717]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3.5 space-y-1">
              {navItems.map((item) => (
                <button
                  key={item.label}
                  onClick={() => {
                    navigate(item.route);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-[10px] text-sm font-medium ${
                    route.name === item.route.name
                      ? 'bg-indigo-50/80 text-indigo-700 font-semibold'
                      : 'text-neutral-600 hover:bg-[#FAFAFA]'
                  }`}
                >
                  <item.icon className="w-4 h-4" />
                  {item.label}
                </button>
              ))}
            </nav>
            <div className="p-3.5 border-t border-[#EAEAEA]">
              <button
                onClick={logout}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-[8px] text-xs font-medium text-rose-700 hover:bg-rose-50"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Bar with Demo Mode Controls */}
        <header className="sticky top-0 z-20 h-16 bg-white border-b border-[#EAEAEA] px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-[8px] text-neutral-600 hover:bg-[#FAFAFA]"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FAFAFA] border border-[#EAEAEA] text-neutral-700 text-[11px] font-medium">
              <Database className="w-3 h-3 text-amber-600" />
              Demo Mode (Local Persistence)
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Switch Demo Persona */}
            <select
              aria-label="Switch Demo Persona"
              value={currentUser.id}
              onChange={(e) => switchPersona(e.target.value)}
              className="px-2.5 py-1.5 text-xs font-medium rounded-[8px] border border-[#EAEAEA] bg-white text-[#171717] max-w-[180px] sm:max-w-none"
            >
              <option value="stu-1">Aarav Sharma (Project Owner)</option>
              <option value="stu-3">Meera Nair (ML Specialist)</option>
              <option value="stu-4">Priya Patel (Full-Stack Dev)</option>
              {!['stu-1', 'stu-3', 'stu-4'].includes(currentUser.id) && (
                <option value={currentUser.id}>{currentUser.name} (Current)</option>
              )}
            </select>

            <button
              onClick={() => setResetConfirmOpen(true)}
              title="Reset Demo Data"
              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
            >
              <RefreshCw className="w-4 h-4" />
            </button>

            <button
              onClick={() => navigate({ name: 'notifications' })}
              className="relative p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-indigo-600" />
              )}
            </button>

            <button
              onClick={() => navigate({ name: 'profile' })}
              className="w-8 h-8 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center shrink-0"
              title={currentUser.name}
            >
              {currentUser.avatarInitials}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>

      <ConfirmDialog
        open={resetConfirmOpen}
        title="Reset Demo Data"
        message="This will restore all 16 demo profiles, 10 projects, applications, tasks, and notifications back to their initial seeded state."
        confirmLabel="Reset Data"
        danger
        onCancel={() => setResetConfirmOpen(false)}
        onConfirm={() => {
          resetDemoData();
          setResetConfirmOpen(false);
        }}
      />
    </div>
  );
};

// ============================================================================
// 17. MAIN APP PROVIDER & ROUTER
// ============================================================================

export default function App() {
  const [data, setData] = useState<AppData>(loadInitialData);
  const [route, setRoute] = useState<RouteState>(() =>
    loadInitialData().currentUserId ? { name: 'dashboard' } : { name: 'landing' }
  );
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [backendModalOpen, setBackendModalOpen] = useState(false);

  // Persist to localStorage on every state update
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota errors
    }
  }, [data]);

  const addToast = (type: ToastMessage['type'], message: string) => {
    const id = uid('toast');
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  const dismissToast = (id: string) => setToasts((prev) => prev.filter((t) => t.id !== id));

  const currentUser = useMemo(
    () => data.students.find((s) => s.id === data.currentUserId) || null,
    [data.students, data.currentUserId]
  );

  const navigate = (next: RouteState) => {
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const login = (email: string) => {
    const normalizedEmail = email.trim().toLowerCase();
    if (!EMAIL_RE.test(normalizedEmail)) {
      return { ok: false, error: 'Please enter a valid student email address.' };
    }
    const found = data.students.find(
      (s) => s.email.trim().toLowerCase() === normalizedEmail
    );
    if (!found) {
      return { ok: false, error: 'No demo profile found for that email. Pick a seeded persona or create a demo profile.' };
    }
    setData((prev) => ({ ...prev, currentUserId: found.id }));
    addToast('success', `Demo session active as ${found.name}`);
    navigate({ name: found.onboardingCompleted ? 'dashboard' : 'onboarding' });
    return { ok: true };
  };

  const register = (name: string, email: string) => {
    email = email.trim();
    name = name.trim();
    if (!name) return { ok: false, error: 'Please enter your name.' };
    if (!EMAIL_RE.test(email)) return { ok: false, error: 'Please enter a valid email address.' };
    if (data.students.some((s) => s.email.trim().toLowerCase() === email.toLowerCase())) {
      return { ok: false, error: 'A demo profile with this email already exists.' };
    }
    const newStudent: StudentProfile = {
      id: uid('stu'),
      email,
      name,
      avatarInitials: getInitials(name),
      college: '',
      degree: '',
      academicYear: '3rd Year',
      technicalSkills: [],
      nonTechnicalSkills: [],
      interests: [],
      experienceLevel: 'Intermediate',
      preferredDomains: [],
      preferredRoles: [],
      weeklyHours: 10,
      schedules: ['Weekdays', 'Evenings'],
      githubUrl: '',
      linkedinUrl: '',
      bio: '',
      onboardingCompleted: false,
    };
    setData((prev) => ({
      ...prev,
      students: [...prev.students, newStudent],
      currentUserId: newStudent.id,
    }));
    addToast('success', 'Account created! Complete your profile to get matched.');
    navigate({ name: 'onboarding' });
    return { ok: true };
  };

  const enterDemoMode = (personaId = 'stu-1') => {
    const persona = data.students.find((s) => s.id === personaId) ?? data.students[0];
    if (!persona) return;
    setData((prev) => ({ ...prev, currentUserId: persona.id }));
    addToast('info', `Demo Mode active as ${persona.name}`);
    navigate({ name: 'dashboard' });
  };

  const switchPersona = (studentId: string) => {
    setData((prev) => ({ ...prev, currentUserId: studentId }));
    const persona = data.students.find((s) => s.id === studentId);
    addToast('info', `Switched persona to ${persona?.name}`);
  };

  const logout = () => {
    setData((prev) => ({ ...prev, currentUserId: null }));
    addToast('info', 'Signed out.');
    navigate({ name: 'landing' });
  };

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setData({ ...INITIAL_DATA, currentUserId: 'stu-1' });
    addToast('success', 'Demo data reset to initial seeded state.');
    navigate({ name: 'dashboard' });
  };

  const updateProfile = (updates: Partial<StudentProfile>) => {
    if (!currentUser) return;
    setData((prev) => ({
      ...prev,
      students: prev.students.map((s) => (s.id === currentUser.id ? { ...s, ...updates } : s)),
    }));
  };

  const createProject = (
    projData: Omit<Project, 'id' | 'ownerId' | 'members' | 'status' | 'createdAt'>
  ) => {
    if (!currentUser) throw new Error('Must be signed in to create a project.');
    const newId = uid('proj');
    const newProj: Project = {
      ...projData,
      requiredTechSkills: uniqueSkills(projData.requiredTechSkills),
      requiredNonTechSkills: uniqueSkills(projData.requiredNonTechSkills),
      id: newId,
      ownerId: currentUser!.id,
      members: [
        {
          studentId: currentUser!.id,
          role: projData.requiredRoles[0] || 'Project Lead',
          joinedAt: todayISO(),
          isOwner: true,
        },
      ],
      status: 'Open',
      createdAt: todayISO(),
    };
    const act: ActivityItem = {
      id: uid('act'),
      projectId: newId,
      actorId: currentUser!.id,
      message: `Created project "${newProj.title}".`,
      createdAt: todayISO(),
    };
    setData((prev) => ({
      ...prev,
      projects: [newProj, ...prev.projects],
      activities: [...prev.activities, act],
    }));
    return newId;
  };

  const updateProject = (projectId: string, updates: Partial<Project>) => {
    const target = data.projects.find((p) => p.id === projectId);
    if (!target || !currentUser || target.ownerId !== currentUser.id) {
      addToast('error', 'Only the project owner can edit this project.');
      return;
    }
    // Immutable fields can never be changed through this path.
    const safe: Partial<Project> = { ...updates };
    delete safe.id;
    delete safe.ownerId;
    delete safe.members;
    delete safe.createdAt;
    if (safe.teamSize !== undefined && safe.teamSize < target.members.length) {
      addToast('error', 'Team size cannot be smaller than the current member count.');
      return;
    }
    setData((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => (p.id === projectId ? { ...p, ...safe } : p)),
    }));
  };

  const toggleProjectStatus = (projectId: string) => {
    const proj = data.projects.find((p) => p.id === projectId);
    if (!proj || !currentUser || proj.ownerId !== currentUser.id) {
      addToast('error', 'Only the project owner can open or close this project.');
      return;
    }
    const nextStatus: ProjectStatus = proj.status === 'Open' ? 'Closed' : 'Open';
    updateProject(projectId, { status: nextStatus });
    addToast('info', `Project marked as ${nextStatus}.`);
  };

  const applyToProject = (projectId: string, role: string, pitch: string) => {
    if (!currentUser) return { ok: false, error: 'Not signed in.' };
    const proj = data.projects.find((p) => p.id === projectId);
    if (!proj) return { ok: false, error: 'Project not found.' };
    if (proj.status !== 'Open') return { ok: false, error: 'Project is closed.' };
    if (proj.members.length >= proj.teamSize) return { ok: false, error: 'Project team is full.' };
    if (proj.members.some((m) => m.studentId === currentUser.id)) {
      return { ok: false, error: 'You are already a member of this project.' };
    }
    if (data.applications.some((a) => a.projectId === projectId && a.studentId === currentUser.id)) {
      return { ok: false, error: 'You have already applied to this project.' };
    }

    const newApp: Application = {
      id: uid('app'),
      projectId,
      studentId: currentUser.id,
      role,
      pitch,
      status: 'Pending',
      createdAt: todayISO(),
    };
    const notif: NotificationItem = {
      id: uid('notif'),
      userId: proj.ownerId,
      type: 'application',
      title: 'New Project Application',
      message: `${currentUser.name} applied to "${proj.title}" as ${role}.`,
      linkRoute: { name: 'project-detail', projectId },
      read: false,
      createdAt: todayISO(),
    };
    setData((prev) => ({
      ...prev,
      applications: [newApp, ...prev.applications],
      notifications: [...prev.notifications, notif],
    }));
    addToast('success', 'Application submitted!');
    return { ok: true };
  };

  const withdrawApplication = (applicationId: string) => {
    const app = data.applications.find((a) => a.id === applicationId);
    if (!app || !currentUser || app.studentId !== currentUser.id) {
      addToast('error', 'You can only withdraw your own application.');
      return;
    }
    if (app.status !== 'Pending') {
      addToast('error', 'Only pending applications can be withdrawn.');
      return;
    }
    setData((prev) => ({
      ...prev,
      applications: prev.applications.filter((a) => a.id !== applicationId),
    }));
    addToast('info', 'Application withdrawn.');
  };

  const acceptApplication = (applicationId: string) => {
    const app = data.applications.find((a) => a.id === applicationId);
    if (!app) return { ok: false, error: 'Application not found.' };
    const proj = data.projects.find((p) => p.id === app.projectId);
    if (!proj) return { ok: false, error: 'Project not found.' };
    if (!currentUser || proj.ownerId !== currentUser.id) {
      return { ok: false, error: 'Only the project owner can accept applications.' };
    }
    if (app.status !== 'Pending') {
      return { ok: false, error: `This application was already ${app.status.toLowerCase()}.` };
    }
    if (proj.status !== 'Open') return { ok: false, error: 'Project is closed.' };
    if (proj.members.length >= proj.teamSize) {
      return { ok: false, error: 'Team is already at full capacity.' };
    }
    if (proj.members.some((m) => m.studentId === app.studentId)) {
      return { ok: false, error: 'Student is already a team member.' };
    }

    const applicant = data.students.find((s) => s.id === app.studentId);
    const updatedMembers: ProjectMember[] = [
      ...proj.members,
      { studentId: app.studentId, role: app.role, joinedAt: todayISO() },
    ];
    const notif: NotificationItem = {
      id: uid('notif'),
      userId: app.studentId,
      type: 'accepted',
      title: 'Application Accepted!',
      message: `You were accepted into "${proj.title}" as ${app.role}. Your workspace is now unlocked.`,
      linkRoute: { name: 'workspace', projectId: proj.id },
      read: false,
      createdAt: todayISO(),
    };
    const act: ActivityItem = {
      id: uid('act'),
      projectId: proj.id,
      actorId: app.studentId,
      message: `Joined the team as ${app.role}. Team skill coverage updated.`,
      createdAt: todayISO(),
    };

    setData((prev) => ({
      ...prev,
      applications: prev.applications.map((a) =>
        a.id === applicationId ? { ...a, status: 'Accepted' } : a
      ),
      projects: prev.projects.map((p) =>
        p.id === proj.id ? { ...p, members: updatedMembers } : p
      ),
      notifications: [...prev.notifications, notif],
      activities: [...prev.activities, act],
    }));
    addToast('success', `${applicant?.name || 'Applicant'} joined the team! Skill coverage updated.`);
    return { ok: true };
  };

  const rejectApplication = (applicationId: string) => {
    const app = data.applications.find((a) => a.id === applicationId);
    if (!app) return;
    const proj = data.projects.find((p) => p.id === app.projectId);
    if (!proj || !currentUser || proj.ownerId !== currentUser.id) {
      addToast('error', 'Only the project owner can decline applications.');
      return;
    }
    if (app.status !== 'Pending') {
      addToast('error', `This application was already ${app.status.toLowerCase()}.`);
      return;
    }
    const notif: NotificationItem = {
      id: uid('notif'),
      userId: app.studentId,
      type: 'rejected',
      title: 'Application Update',
      message: `Your application to "${proj.title}" was not selected this time.`,
      linkRoute: { name: 'discover' },
      read: false,
      createdAt: todayISO(),
    };
    setData((prev) => ({
      ...prev,
      applications: prev.applications.map((a) =>
        a.id === applicationId ? { ...a, status: 'Rejected' } : a
      ),
      notifications: [...prev.notifications, notif],
    }));
    addToast('info', 'Application declined.');
  };

  const removeMember = (projectId: string, studentId: string) => {
    const proj = data.projects.find((p) => p.id === projectId);
    if (!proj || !currentUser || proj.ownerId !== currentUser.id) {
      addToast('error', 'Only the project owner can remove members.');
      return;
    }
    if (studentId === proj.ownerId) {
      addToast('error', 'The project owner cannot be removed from their own team.');
      return;
    }
    if (!proj.members.some((m) => m.studentId === studentId)) return;
    const notif: NotificationItem = {
      id: uid('notif'),
      userId: studentId,
      type: 'member',
      title: 'Removed from Team',
      message: `You were removed from "${proj.title}".`,
      linkRoute: { name: 'discover' },
      read: false,
      createdAt: todayISO(),
    };
    setData((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === projectId
          ? { ...p, members: p.members.filter((m) => m.studentId !== studentId) }
          : p
      ),
      // Their accepted application no longer reflects reality; drop it so state stays consistent.
      applications: prev.applications.filter(
        (a) => !(a.projectId === projectId && a.studentId === studentId && a.status === 'Accepted')
      ),
      // Hand their open work back to the owner so nothing is assigned to a non-member.
      tasks: prev.tasks.map((t) =>
        t.projectId === projectId && t.assigneeId === studentId ? { ...t, assigneeId: proj.ownerId } : t
      ),
      notifications: [...prev.notifications, notif],
    }));
    addToast('info', 'Member removed. Skill coverage recalculated.');
  };

  const memberOf = (projectId: string, studentId?: string | null) =>
    Boolean(studentId) &&
    Boolean(
      data.projects.find((p) => p.id === projectId)?.members.some((m) => m.studentId === studentId)
    );

  const createTask = (taskData: Omit<Task, 'id' | 'createdAt'>) => {
    if (!memberOf(taskData.projectId, currentUser?.id)) {
      addToast('error', 'Only team members can create tasks.');
      return;
    }
    if (!memberOf(taskData.projectId, taskData.assigneeId)) {
      addToast('error', 'Tasks can only be assigned to team members.');
      return;
    }
    const newTask: Task = {
      ...taskData,
      id: uid('task'),
      createdAt: todayISO(),
    };
    const act: ActivityItem = {
      id: uid('act'),
      projectId: taskData.projectId,
      actorId: currentUser!.id,
      message: `Created task "${taskData.title}".`,
      createdAt: todayISO(),
    };
    const notif: NotificationItem | null =
      taskData.assigneeId !== currentUser?.id
        ? {
            id: uid('notif'),
            userId: taskData.assigneeId,
            type: 'task',
            title: 'New Task Assigned',
            message: `${currentUser?.name} assigned you "${taskData.title}".`,
            linkRoute: { name: 'workspace', projectId: taskData.projectId },
            read: false,
            createdAt: todayISO(),
          }
        : null;

    setData((prev) => ({
      ...prev,
      tasks: [...prev.tasks, newTask],
      activities: [...prev.activities, act],
      notifications: notif ? [...prev.notifications, notif] : prev.notifications,
    }));
    addToast('success', 'Task created.');
  };

  const updateTask = (taskId: string, updates: Partial<Task>) => {
    const existingTask = data.tasks.find((t) => t.id === taskId);
    if (!existingTask || !memberOf(existingTask.projectId, currentUser?.id)) {
      addToast('error', 'Only team members can modify tasks.');
      return;
    }
    if (updates.assigneeId && !memberOf(existingTask.projectId, updates.assigneeId)) {
      addToast('error', 'Tasks can only be assigned to team members.');
      return;
    }
    // projectId / id are immutable.
    const safeTask: Partial<Task> = { ...updates };
    delete safeTask.id;
    delete safeTask.projectId;
    delete safeTask.createdAt;
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, ...safeTask } : t)),
    }));
  };

  const deleteTask = (taskId: string) => {
    const existingTask = data.tasks.find((t) => t.id === taskId);
    if (!existingTask || !memberOf(existingTask.projectId, currentUser?.id)) {
      addToast('error', 'Only team members can delete tasks.');
      return;
    }
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== taskId),
    }));
    addToast('info', 'Task deleted.');
  };

  const createMilestone = (projectId: string, title: string, targetDate: string) => {
    if (!memberOf(projectId, currentUser?.id)) {
      addToast('error', 'Only team members can add milestones.');
      return;
    }
    const ms: Milestone = {
      id: uid('ms'),
      projectId,
      title,
      targetDate,
      completed: false,
    };
    setData((prev) => ({ ...prev, milestones: [...prev.milestones, ms] }));
    addToast('success', 'Milestone added.');
  };

  const toggleMilestone = (milestoneId: string) => {
    const target = data.milestones.find((m) => m.id === milestoneId);
    if (!target || !memberOf(target.projectId, currentUser?.id)) {
      addToast('error', 'Only team members can update milestones.');
      return;
    }
    setData((prev) => ({
      ...prev,
      milestones: prev.milestones.map((m) =>
        m.id === milestoneId ? { ...m, completed: !m.completed } : m
      ),
    }));
  };

  const markNotificationRead = (id: string) => {
    setData((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.id === id && n.userId === prev.currentUserId ? { ...n, read: true } : n
      ),
    }));
  };

  const markAllNotificationsRead = () => {
    if (!currentUser) return;
    setData((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.userId === currentUser.id ? { ...n, read: true } : n
      ),
    }));
    addToast('info', 'All notifications marked as read.');
  };

  const ctxValue: AppContextValue = {
    data,
    currentUser,
    route,
    navigate,
    toasts,
    addToast,
    dismissToast,
    login,
    register,
    enterDemoMode,
    switchPersona,
    logout,
    resetDemoData,
    updateProfile,
    createProject,
    updateProject,
    toggleProjectStatus,
    applyToProject,
    withdrawApplication,
    acceptApplication,
    rejectApplication,
    removeMember,
    createTask,
    updateTask,
    deleteTask,
    createMilestone,
    toggleMilestone,
    markNotificationRead,
    markAllNotificationsRead,
  };

  // Protected route guard
  const isPublicRoute = route.name === 'landing' || route.name === 'login' || route.name === 'register';
  const effectiveRoute: RouteState = !currentUser && !isPublicRoute ? { name: 'login' } : route;

  const renderPage = () => {
    const activeProjectId = effectiveRoute.projectId || 'proj-1';
    switch (effectiveRoute.name) {
      case 'landing':
        return <LandingPage onOpenBackendModal={() => setBackendModalOpen(true)} />;
      case 'login':
        return <AuthPage key="login" mode="login" />;
      case 'register':
        return <AuthPage key="register" mode="register" />;
      case 'onboarding':
        return (
          <AuthenticatedShell onOpenBackendModal={() => setBackendModalOpen(true)}>
            <OnboardingProfilePage key={currentUser?.id ?? 'onboarding'} isOnboarding />
          </AuthenticatedShell>
        );
      case 'profile':
        return (
          <AuthenticatedShell onOpenBackendModal={() => setBackendModalOpen(true)}>
            <OnboardingProfilePage key={currentUser?.id ?? 'profile'} />
          </AuthenticatedShell>
        );
      case 'dashboard':
        return (
          <AuthenticatedShell onOpenBackendModal={() => setBackendModalOpen(true)}>
            <DashboardPage />
          </AuthenticatedShell>
        );
      case 'discover':
        return (
          <AuthenticatedShell onOpenBackendModal={() => setBackendModalOpen(true)}>
            <DiscoverPage />
          </AuthenticatedShell>
        );
      case 'project-detail':
        return (
          <AuthenticatedShell onOpenBackendModal={() => setBackendModalOpen(true)}>
            <ProjectDetailPage key={activeProjectId} projectId={activeProjectId} />
          </AuthenticatedShell>
        );
      case 'create-project':
        return (
          <AuthenticatedShell onOpenBackendModal={() => setBackendModalOpen(true)}>
            <CreateEditProjectPage key="new" />
          </AuthenticatedShell>
        );
      case 'edit-project':
        return (
          <AuthenticatedShell onOpenBackendModal={() => setBackendModalOpen(true)}>
            <CreateEditProjectPage
              key={effectiveRoute.projectId ?? 'edit'}
              editProjectId={effectiveRoute.projectId}
            />
          </AuthenticatedShell>
        );
      case 'workspace':
        return (
          <AuthenticatedShell onOpenBackendModal={() => setBackendModalOpen(true)}>
            <WorkspacePage key={activeProjectId} projectId={activeProjectId} />
          </AuthenticatedShell>
        );
      case 'notifications':
        return (
          <AuthenticatedShell onOpenBackendModal={() => setBackendModalOpen(true)}>
            <NotificationsPage />
          </AuthenticatedShell>
        );
      default:
        return <LandingPage onOpenBackendModal={() => setBackendModalOpen(true)} />;
    }
  };

  return (
    <AppContext.Provider value={ctxValue}>
      {renderPage()}
      <ToastContainer />
      <SupabaseStatusModal open={backendModalOpen} onClose={() => setBackendModalOpen(false)} />
    </AppContext.Provider>
  );
}