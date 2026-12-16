import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { db } from '../firebaseConfig';
import {
  DEPARTMENT_PENDING,
  type DirectoryVerification,
  UNIVERSITY_DIRECTORY,
} from './universityDirectory';

export { DEPARTMENT_PENDING, UNIVERSITY_DIRECTORY } from './universityDirectory';

export interface CurriculumModuleTemplate {
  id: string;
  code: string;
  name: string;
  credits: number;
  isElective?: boolean;
  electiveGroup?: string;
  defaultTopics: string[];
}

export interface CurriculumSemesterNode {
  university: string;
  faculty: string;
  department: string;
  degree?: string;
  officialCurriculumUrl?: string;
  publishedTotalCredits?: number;
  year: number;
  semester: number;
  modules: CurriculumModuleTemplate[];
}

function makeModule(params: {
  prefix: string;
  code: string;
  name: string;
  credits: number;
  isElective?: boolean;
  electiveGroup?: string;
  topics?: string[];
}): CurriculumModuleTemplate {
  const slugCode = params.code.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
  return {
    id: `${params.prefix}-${slugCode}`,
    code: params.code,
    name: params.name,
    credits: params.credits,
    ...(params.isElective ? { isElective: true } : {}),
    ...(params.electiveGroup ? { electiveGroup: params.electiveGroup } : {}),
    defaultTopics: params.topics ?? [
      `${params.name} - Core Concepts & Definitions`,
      `Key Frameworks, Models & Applications`,
      `Case Analysis & Exam Revision`,
    ],
  };
}

const RUSL_UNI = 'Rajarata University of Sri Lanka';
const FMS_FAC = 'Faculty of Management Studies';

export const CURRICULUM_CATALOG: CurriculumSemesterNode[] = [
  // =========================================================================
  // Department of Information Systems (B.Sc. Hons in Information Systems)
  // =========================================================================
  {
    university: RUSL_UNI,
    faculty: FMS_FAC,
    department: 'Department of Information Systems',
    degree: 'B.Sc. (Hons.) in Information Systems',
    officialCurriculumUrl: 'https://fms.rjt.ac.lk/is-curriculum-2024-batch/',
    publishedTotalCredits: 124,
    year: 1,
    semester: 1,
    modules: [
      makeModule({
        prefix: 'rusl-fms-is-y1s1',
        code: 'MGT 11013',
        name: 'Principles of Management',
        credits: 3,
      }),
      makeModule({
        prefix: 'rusl-fms-is-y1s1',
        code: 'MGT 11023',
        name: 'Business Economics',
        credits: 3,
      }),
      makeModule({
        prefix: 'rusl-fms-is-y1s1',
        code: 'ACF 11033',
        name: 'Financial Accounting',
        credits: 3,
      }),
      makeModule({
        prefix: 'rusl-fms-is-y1s1',
        code: 'ITM 11043',
        name: 'Mathematics for Computing',
        credits: 3,
      }),
      makeModule({
        prefix: 'rusl-fms-is-y1s1',
        code: 'ITM 11053',
        name: 'Foundation of Information Systems',
        credits: 3,
        topics: [
          'Information Systems in Business',
          'Hardware, Software & Networks',
          'Transaction Processing & Enterprise Systems',
          'Ethical & Social Issues in IS',
        ],
      }),
      makeModule({
        prefix: 'rusl-fms-is-y1s1',
        code: 'ELT 11062',
        name: 'English Communication Skills',
        credits: 2,
      }),
    ],
  },
  {
    university: RUSL_UNI,
    faculty: FMS_FAC,
    department: 'Department of Information Systems',
    degree: 'B.Sc. (Hons.) in Information Systems',
    officialCurriculumUrl: 'https://fms.rjt.ac.lk/is-curriculum-2024-batch/',
    publishedTotalCredits: 124,
    year: 1,
    semester: 2,
    modules: [
      makeModule({
        prefix: 'rusl-fms-is-y1s2',
        code: 'ITM 12013',
        name: 'Computer Programming',
        credits: 3,
        topics: [
          'Variables, Data Types & Control Structures',
          'Functions & Modular Programming',
          'Arrays, Lists & Basic Data Structures',
          'Problem Solving & Debugging',
        ],
      }),
      makeModule({
        prefix: 'rusl-fms-is-y1s2',
        code: 'ITM 12022',
        name: 'Business Applications',
        credits: 2,
      }),
      makeModule({
        prefix: 'rusl-fms-is-y1s2',
        code: 'MGT 12033',
        name: 'Organizational Behavior',
        credits: 3,
      }),
      makeModule({
        prefix: 'rusl-fms-is-y1s2',
        code: 'ITM 12043',
        name: 'Statistics for Computing',
        credits: 3,
      }),
      makeModule({
        prefix: 'rusl-fms-is-y1s2',
        code: 'ELT 12052',
        name: 'Business English',
        credits: 2,
      }),
      makeModule({
        prefix: 'rusl-fms-is-y1s2',
        code: 'ITM 12061',
        name: 'Professional Skills Development I',
        credits: 1,
      }),
    ],
  },
  {
    university: RUSL_UNI,
    faculty: FMS_FAC,
    department: 'Department of Information Systems',
    degree: 'B.Sc. (Hons.) in Information Systems',
    officialCurriculumUrl: 'https://fms.rjt.ac.lk/is-curriculum-2024-batch/',
    publishedTotalCredits: 124,
    year: 2,
    semester: 1,
    modules: [
      makeModule({
        prefix: 'rusl-fms-is-y2s1',
        code: 'ITM 21013',
        name: 'IT Infrastructure',
        credits: 3,
      }),
      makeModule({
        prefix: 'rusl-fms-is-y2s1',
        code: 'ITM 21023',
        name: 'Database Management Systems',
        credits: 3,
      }),
      makeModule({
        prefix: 'rusl-fms-is-y2s1',
        code: 'ITM 21033',
        name: 'Human Computer Interaction',
        credits: 3,
      }),
      makeModule({
        prefix: 'rusl-fms-is-y2s1',
        code: 'MKT 21043',
        name: 'Marketing Management',
        credits: 3,
      }),
      makeModule({
        prefix: 'rusl-fms-is-y2s1',
        code: 'ITM 21053',
        name: 'Advanced Computer Programming',
        credits: 3,
      }),
      makeModule({
        prefix: 'rusl-fms-is-y2s1',
        code: 'ELT 21062',
        name: 'Business Communication',
        credits: 2,
      }),
    ],
  },
  {
    university: RUSL_UNI,
    faculty: FMS_FAC,
    department: 'Department of Information Systems',
    degree: 'B.Sc. (Hons.) in Information Systems',
    officialCurriculumUrl: 'https://fms.rjt.ac.lk/is-curriculum-2024-batch/',
    publishedTotalCredits: 124,
    year: 2,
    semester: 2,
    modules: [
      makeModule({
        prefix: 'rusl-fms-is-y2s2',
        code: 'ACF 22013',
        name: 'Operational Research',
        credits: 3,
      }),
      makeModule({
        prefix: 'rusl-fms-is-y2s2',
        code: 'ITM 22023',
        name: 'System Analysis and Design',
        credits: 3,
      }),
      makeModule({
        prefix: 'rusl-fms-is-y2s2',
        code: 'ITM 22033',
        name: 'Management Information Systems',
        credits: 3,
      }),
      makeModule({
        prefix: 'rusl-fms-is-y2s2',
        code: 'HRM 22043',
        name: 'Human Resource Management',
        credits: 3,
      }),
      makeModule({
        prefix: 'rusl-fms-is-y2s2',
        code: 'ITM 22051',
        name: 'Professional Skills Development II',
        credits: 1,
        topics: [
          'Workplace Communication',
          'Team Collaboration',
          'Presentation Skills',
        ],
      }),
      makeModule({
        prefix: 'rusl-fms-is-y2s2',
        code: 'ITM 22063',
        name: 'Application Development',
        credits: 3,
        isElective: true,
        electiveGroup: 'Y2S2_ELECTIVE_GROUP_1',
        topics: [
          'UI/UX Fundamentals',
          'Client-Server Architecture',
          'Database Connectivity & CRUD',
        ],
      }),
      makeModule({
        prefix: 'rusl-fms-is-y2s2',
        code: 'ITM 22073',
        name: 'Enterprise Architecture',
        credits: 3,
        isElective: true,
        electiveGroup: 'Y2S2_ELECTIVE_GROUP_1',
        topics: [
          'Business, Data, Application & Technology Layers',
          'TOGAF & Architecture Frameworks',
          'IT-Business Alignment',
        ],
      }),
    ],
  },
  {
    university: RUSL_UNI,
    faculty: FMS_FAC,
    department: 'Department of Information Systems',
    degree: 'B.Sc. (Hons.) in Information Systems',
    officialCurriculumUrl: 'https://fms.rjt.ac.lk/is-curriculum-2024-batch/',
    publishedTotalCredits: 124,
    year: 3,
    semester: 1,
    modules: [
      makeModule({
        prefix: 'rusl-fms-is-y3s1',
        code: 'ITM 31013',
        name: 'Data Analytics and Business Intelligence',
        credits: 3,
        topics: [
          'Data Warehousing & ETL Concepts',
          'Descriptive & Predictive Analytics',
          'Business Intelligence Dashboards',
          'Decision Support Systems',
        ],
      }),
      makeModule({
        prefix: 'rusl-fms-is-y3s1',
        code: 'ITM 31023',
        name: 'IS Project Management',
        credits: 3,
        topics: [
          'Project Scope, Schedule & Cost Planning',
          'Agile vs. Traditional Methodologies',
          'Risk Management & Stakeholder Tracking',
        ],
      }),
      makeModule({
        prefix: 'rusl-fms-is-y3s1',
        code: 'ITM 31033',
        name: 'Computer Networks',
        credits: 3,
      }),
      makeModule({
        prefix: 'rusl-fms-is-y3s1',
        code: 'ACF 31043',
        name: 'Financial Management',
        credits: 3,
      }),
      makeModule({
        prefix: 'rusl-fms-is-y3s1',
        code: 'ITM 31053',
        name: 'Mobile Application Development',
        credits: 3,
        isElective: true,
        electiveGroup: 'Y3S1_ELECTIVE_GROUP_1',
        topics: [
          'Mobile UI & Navigation Patterns',
          'State Management & Local Persistence',
          'Cloud APIs & Device Integration',
        ],
      }),
      makeModule({
        prefix: 'rusl-fms-is-y3s1',
        code: 'ITM 31063',
        name: 'Business Process Management',
        credits: 3,
        isElective: true,
        electiveGroup: 'Y3S1_ELECTIVE_GROUP_1',
        topics: [
          'Process Identification & Modeling (BPMN)',
          'Process Analysis & Bottlenecks',
          'Process Redesign & Automation',
        ],
      }),
    ],
  },
  {
    university: RUSL_UNI,
    faculty: FMS_FAC,
    department: 'Department of Information Systems',
    degree: 'B.Sc. (Hons.) in Information Systems',
    officialCurriculumUrl: 'https://fms.rjt.ac.lk/is-curriculum-2024-batch/',
    publishedTotalCredits: 124,
    year: 3,
    semester: 2,
    modules: [
      makeModule({ prefix: 'rusl-fms-is-y3s2', code: 'ITM 32013', name: 'Big Data Management', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-is-y3s2', code: 'ITM 32023', name: 'Research Methodology', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-is-y3s2', code: 'ITM 32034', name: 'IT Based Design and Development Project', credits: 4 }),
      makeModule({ prefix: 'rusl-fms-is-y3s2', code: 'ITM 32042', name: 'Exposure to IT Industry', credits: 2 }),
      makeModule({ prefix: 'rusl-fms-is-y3s2', code: 'ITM 32053', name: 'IS Security and Risk Management', credits: 3 }),
    ],
  },
  {
    university: RUSL_UNI,
    faculty: FMS_FAC,
    department: 'Department of Information Systems',
    degree: 'B.Sc. (Hons.) in Information Systems',
    officialCurriculumUrl: 'https://fms.rjt.ac.lk/is-curriculum-2024-batch/',
    publishedTotalCredits: 124,
    year: 4,
    semester: 1,
    modules: [
      makeModule({ prefix: 'rusl-fms-is-y4s1', code: 'ITM 41013', name: 'IS Strategy and Management', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-is-y4s1', code: 'ITM 41028', name: 'Independent Research Thesis', credits: 8 }),
      makeModule({ prefix: 'rusl-fms-is-y4s1', code: 'ITM 41034', name: 'IS Audit and Control', credits: 4 }),
      makeModule({
        prefix: 'rusl-fms-is-y4s1',
        code: 'ITM 41044',
        name: 'Software Quality Assurance',
        credits: 4,
        isElective: true,
        electiveGroup: 'Y4S1_ELECTIVE_GROUP_1',
        topics: [
          'Test Planning & Test Case Design',
          'Unit, Integration & System Testing',
          'Test Automation & Defect Lifecycle',
          'Software Quality Metrics',
        ],
      }),
      makeModule({
        prefix: 'rusl-fms-is-y4s1',
        code: 'ITM 41054',
        name: 'Information Systems Innovations and Emerging Technologies',
        credits: 4,
        isElective: true,
        electiveGroup: 'Y4S1_ELECTIVE_GROUP_1',
        topics: [
          'Cloud & Edge Computing',
          'Applied AI & Automation in Enterprises',
          'Blockchain & Emerging Governance',
        ],
      }),
    ],
  },
  {
    university: RUSL_UNI,
    faculty: FMS_FAC,
    department: 'Department of Information Systems',
    degree: 'B.Sc. (Hons.) in Information Systems',
    officialCurriculumUrl: 'https://fms.rjt.ac.lk/is-curriculum-2024-batch/',
    publishedTotalCredits: 124,
    year: 4,
    semester: 2,
    modules: [
      makeModule({ prefix: 'rusl-fms-is-y4s2', code: 'ITM 42018', name: 'Industrial Training', credits: 8 }),
      makeModule({ prefix: 'rusl-fms-is-y4s2', code: 'ITM 42023', name: 'Computer Ethics and Law', credits: 3 }),
    ],
  },

  // =========================================================================
  // Department of Accountancy and Finance
  // =========================================================================
  {
    university: RUSL_UNI,
    faculty: FMS_FAC,
    department: 'Department of Accountancy and Finance',
    degree: 'B.Sc. (Hons.) in Accountancy and Finance',
    officialCurriculumUrl: 'https://fms.rjt.ac.lk/acf-curricula-2024-batch/',
    publishedTotalCredits: 124,
    year: 1,
    semester: 1,
    modules: [
      makeModule({ prefix: 'rusl-fms-acf-y1s1', code: 'MGT 11013', name: 'Principles of Management', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-acf-y1s1', code: 'ACF 11023', name: 'Financial Accounting and Reporting', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-acf-y1s1', code: 'MGT 11033', name: 'Business Economics', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-acf-y1s1', code: 'MGT 11043', name: 'Business Mathematics', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-acf-y1s1', code: 'ITM 11053', name: 'Fundamentals of ICT', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-acf-y1s1', code: 'ELT 11062', name: 'English Communication Skills', credits: 2 }),
    ],
  },
  {
    university: RUSL_UNI,
    faculty: FMS_FAC,
    department: 'Department of Accountancy and Finance',
    degree: 'B.Sc. (Hons.) in Accountancy and Finance',
    officialCurriculumUrl: 'https://fms.rjt.ac.lk/acf-curricula-2024-batch/',
    publishedTotalCredits: 124,
    year: 1,
    semester: 2,
    modules: [
      makeModule({ prefix: 'rusl-fms-acf-y1s2', code: 'MGT 12013', name: 'Organizational Behavior', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-acf-y1s2', code: 'ACF 12024', name: 'Corporate Financial Accounting', credits: 4 }),
      makeModule({ prefix: 'rusl-fms-acf-y1s2', code: 'ACF 12032', name: 'Introduction to Data Analytics', credits: 2 }),
      makeModule({ prefix: 'rusl-fms-acf-y1s2', code: 'MGT 12043', name: 'Business Statistics', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-acf-y1s2', code: 'ELT 12052', name: 'Business English', credits: 2 }),
      makeModule({ prefix: 'rusl-fms-acf-y1s2', code: 'ACF 12061', name: 'Professional Skills Development I', credits: 1 }),
    ],
  },
  {
    university: RUSL_UNI,
    faculty: FMS_FAC,
    department: 'Department of Accountancy and Finance',
    degree: 'B.Sc. (Hons.) in Accountancy and Finance',
    officialCurriculumUrl: 'https://fms.rjt.ac.lk/acf-curricula-2024-batch/',
    publishedTotalCredits: 124,
    year: 2,
    semester: 1,
    modules: [
      makeModule({ prefix: 'rusl-fms-acf-y2s1', code: 'ACF 21013', name: 'Management Accounting', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-acf-y2s1', code: 'ACF 21023', name: 'Taxation', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-acf-y2s1', code: 'MGT 21033', name: 'Corporate & Business Law', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-acf-y2s1', code: 'MKT 21043', name: 'Marketing Management', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-acf-y2s1', code: 'ITM 21052', name: 'Management Information Systems', credits: 2 }),
    ],
  },
  {
    university: RUSL_UNI,
    faculty: FMS_FAC,
    department: 'Department of Accountancy and Finance',
    degree: 'B.Sc. (Hons.) in Accountancy and Finance',
    officialCurriculumUrl: 'https://fms.rjt.ac.lk/acf-curricula-2024-batch/',
    publishedTotalCredits: 124,
    year: 2,
    semester: 2,
    modules: [
      makeModule({ prefix: 'rusl-fms-acf-y2s2', code: 'ACF 22013', name: 'Auditing and Assurance', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-acf-y2s2', code: 'ACF 22023', name: 'Advanced Management Accounting', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-acf-y2s2', code: 'ACF 22033', name: 'Operational Research', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-acf-y2s2', code: 'ACF 22043', name: 'Financial Management', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-acf-y2s2', code: 'HRM 22053', name: 'Human Resource Management', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-acf-y2s2', code: 'ACF 22061', name: 'Professional Skills Development II', credits: 1 }),
    ],
  },
  {
    university: RUSL_UNI,
    faculty: FMS_FAC,
    department: 'Department of Accountancy and Finance',
    degree: 'B.Sc. (Hons.) in Accountancy and Finance',
    officialCurriculumUrl: 'https://fms.rjt.ac.lk/acf-curricula-2024-batch/',
    publishedTotalCredits: 124,
    year: 3,
    semester: 1,
    modules: [
      makeModule({ prefix: 'rusl-fms-acf-y3s1', code: 'ACF 31013', name: 'Research Methodology', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-acf-y3s1', code: 'ACF 31023', name: 'Investment and Portfolio Management', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-acf-y3s1', code: 'ACF 31033', name: 'Computer Based Accounting & ERP', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-acf-y3s1', code: 'ACF 31043', name: 'Advanced Accounting Theory', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-acf-y3s1', code: 'ACF 31081', name: 'Essentials of Mindfulness and Resilience', credits: 1 }),
      makeModule({ prefix: 'rusl-fms-acf-y3s1', code: 'ACF 31053', name: 'Sustainability Accounting and Reporting', credits: 3, isElective: true, electiveGroup: 'Y3S1_ELECTIVE_GROUP_1' }),
      makeModule({ prefix: 'rusl-fms-acf-y3s1', code: 'ACF 31063', name: 'Behavioral Finance', credits: 3, isElective: true, electiveGroup: 'Y3S1_ELECTIVE_GROUP_1' }),
      makeModule({ prefix: 'rusl-fms-acf-y3s1', code: 'ACF 31073', name: 'Financial Derivatives and Risk Management', credits: 3, isElective: true, electiveGroup: 'Y3S1_ELECTIVE_GROUP_1' }),
    ],
  },
  {
    university: RUSL_UNI,
    faculty: FMS_FAC,
    department: 'Department of Accountancy and Finance',
    degree: 'B.Sc. (Hons.) in Accountancy and Finance',
    officialCurriculumUrl: 'https://fms.rjt.ac.lk/acf-curricula-2024-batch/',
    publishedTotalCredits: 124,
    year: 3,
    semester: 2,
    modules: [
      makeModule({ prefix: 'rusl-fms-acf-y3s2', code: 'ACF 32013', name: 'Advanced Data Analytics and Visualization', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-acf-y3s2', code: 'ACF 32023', name: 'Financial Modeling and Forecasting', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-acf-y3s2', code: 'ACF 32033', name: 'Advanced Corporate Reporting', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-acf-y3s2', code: 'MGT 32043', name: 'Strategic Management', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-acf-y3s2', code: 'ACF 32081', name: 'Professional Skills Development III', credits: 1 }),
      makeModule({ prefix: 'rusl-fms-acf-y3s2', code: 'ACF 32053', name: 'Financial Econometrics', credits: 3, isElective: true, electiveGroup: 'Y3S2_ELECTIVE_GROUP_1' }),
      makeModule({ prefix: 'rusl-fms-acf-y3s2', code: 'ACF 32063', name: 'Artificial Intelligence in Accounting and Finance', credits: 3, isElective: true, electiveGroup: 'Y3S2_ELECTIVE_GROUP_1' }),
      makeModule({ prefix: 'rusl-fms-acf-y3s2', code: 'ACF 32073', name: 'Contemporary Accounting in Block-chain and Digital Finance', credits: 3, isElective: true, electiveGroup: 'Y3S2_ELECTIVE_GROUP_1' }),
    ],
  },
  {
    university: RUSL_UNI,
    faculty: FMS_FAC,
    department: 'Department of Accountancy and Finance',
    degree: 'B.Sc. (Hons.) in Accountancy and Finance',
    officialCurriculumUrl: 'https://fms.rjt.ac.lk/acf-curricula-2024-batch/',
    publishedTotalCredits: 124,
    year: 4,
    semester: 1,
    modules: [
      makeModule({ prefix: 'rusl-fms-acf-y4s1', code: 'ACF 41013', name: 'Advanced Auditing, Governance and Risk', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-acf-y4s1', code: 'ACF 41065', name: 'Industrial Training I', credits: 5 }),
      makeModule({ prefix: 'rusl-fms-acf-y4s1', code: 'ACF 41076', name: 'Research Project in Accounting and Finance', credits: 6 }),
      makeModule({ prefix: 'rusl-fms-acf-y4s1', code: 'ACF 41023', name: 'Strategic Management Accounting', credits: 3, isElective: true, electiveGroup: 'Y4S1_ELECTIVE_GROUP_1' }),
      makeModule({ prefix: 'rusl-fms-acf-y4s1', code: 'ACF 41033', name: 'Forensic Accounting and Fraud Analysis', credits: 3, isElective: true, electiveGroup: 'Y4S1_ELECTIVE_GROUP_1' }),
      makeModule({ prefix: 'rusl-fms-acf-y4s1', code: 'ACF 41043', name: 'Bank and Credit Management', credits: 3, isElective: true, electiveGroup: 'Y4S1_ELECTIVE_GROUP_1' }),
      makeModule({ prefix: 'rusl-fms-acf-y4s1', code: 'ACF 41053', name: 'Financial Securities and Capital Markets', credits: 3, isElective: true, electiveGroup: 'Y4S1_ELECTIVE_GROUP_1' }),
    ],
  },
  {
    university: RUSL_UNI,
    faculty: FMS_FAC,
    department: 'Department of Accountancy and Finance',
    degree: 'B.Sc. (Hons.) in Accountancy and Finance',
    officialCurriculumUrl: 'https://fms.rjt.ac.lk/acf-curricula-2024-batch/',
    publishedTotalCredits: 124,
    year: 4,
    semester: 2,
    modules: [
      makeModule({ prefix: 'rusl-fms-acf-y4s2', code: 'ACF 42013', name: 'Financial Statement Analysis', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-acf-y4s2', code: 'ACF 42047', name: 'Industrial Training II', credits: 7 }),
      makeModule({ prefix: 'rusl-fms-acf-y4s2', code: 'ACF 42023', name: 'Advanced Taxation', credits: 3, isElective: true, electiveGroup: 'Y4S2_ELECTIVE_GROUP_1' }),
      makeModule({ prefix: 'rusl-fms-acf-y4s2', code: 'ACF 42033', name: 'Business Valuation', credits: 3, isElective: true, electiveGroup: 'Y4S2_ELECTIVE_GROUP_1' }),
    ],
  },

  // =========================================================================
  // Department of Business Management
  // =========================================================================
  {
    university: RUSL_UNI,
    faculty: FMS_FAC,
    department: 'Department of Business Management',
    degree: 'B.Sc. (Hons.) in Business Management',
    officialCurriculumUrl: 'https://fms.rjt.ac.lk/bm-curricula-2024-batch/',
    publishedTotalCredits: 123,
    year: 1,
    semester: 1,
    modules: [
      makeModule({ prefix: 'rusl-fms-bm-y1s1', code: 'MGT 11013', name: 'Principles of Management', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-bm-y1s1', code: 'MGT 11023', name: 'Microeconomics', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-bm-y1s1', code: 'ACF 11033', name: 'Financial Accounting', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-bm-y1s1', code: 'MGT 11043', name: 'Business Mathematics', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-bm-y1s1', code: 'ITM 11053', name: 'Fundamentals of ICT', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-bm-y1s1', code: 'ELT 11061', name: 'English Communication Skills', credits: 1 }),
    ],
  },
  {
    university: RUSL_UNI,
    faculty: FMS_FAC,
    department: 'Department of Business Management',
    degree: 'B.Sc. (Hons.) in Business Management',
    officialCurriculumUrl: 'https://fms.rjt.ac.lk/bm-curricula-2024-batch/',
    publishedTotalCredits: 123,
    year: 1,
    semester: 2,
    modules: [
      makeModule({ prefix: 'rusl-fms-bm-y1s2', code: 'MGT 12013', name: 'Organizational Behavior', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-bm-y1s2', code: 'MGT 12023', name: 'Macroeconomics', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-bm-y1s2', code: 'ACF 12033', name: 'Cost and Management Accounting', credits: 2 }),
      makeModule({ prefix: 'rusl-fms-bm-y1s2', code: 'MGT 12043', name: 'Business Statistics', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-bm-y1s2', code: 'MGT 12052', name: 'Academic Writing', credits: 2 }),
      makeModule({ prefix: 'rusl-fms-bm-y1s2', code: 'ELT 12061', name: 'Business English', credits: 1 }),
      makeModule({ prefix: 'rusl-fms-bm-y1s2', code: 'MGT 12071', name: 'Self-empowerment and Career Planning', credits: 1 }),
    ],
  },
  {
    university: RUSL_UNI,
    faculty: FMS_FAC,
    department: 'Department of Business Management',
    degree: 'B.Sc. (Hons.) in Business Management',
    officialCurriculumUrl: 'https://fms.rjt.ac.lk/bm-curricula-2024-batch/',
    publishedTotalCredits: 123,
    year: 2,
    semester: 1,
    modules: [
      makeModule({ prefix: 'rusl-fms-bm-y2s1', code: 'MKT 21013', name: 'Marketing Management', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-bm-y2s1', code: 'MGT 21023', name: 'Managerial Economics', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-bm-y2s1', code: 'MGT 21032', name: 'Introduction to Entrepreneurship', credits: 2 }),
      makeModule({ prefix: 'rusl-fms-bm-y2s1', code: 'MGT 21043', name: 'Operational Research', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-bm-y2s1', code: 'ITM 21052', name: 'ICT Applications for Business', credits: 2 }),
      makeModule({ prefix: 'rusl-fms-bm-y2s1', code: 'ELT 21062', name: 'Business Communication', credits: 2 }),
      makeModule({ prefix: 'rusl-fms-bm-y2s1', code: 'MGT 21071', name: 'Teamwork and Collaboration', credits: 1 }),
    ],
  },
  {
    university: RUSL_UNI,
    faculty: FMS_FAC,
    department: 'Department of Business Management',
    degree: 'B.Sc. (Hons.) in Business Management',
    officialCurriculumUrl: 'https://fms.rjt.ac.lk/bm-curricula-2024-batch/',
    publishedTotalCredits: 123,
    year: 2,
    semester: 2,
    modules: [
      makeModule({ prefix: 'rusl-fms-bm-y2s2', code: 'HRM 22013', name: 'Human Resource Management', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-bm-y2s2', code: 'MGT 22023', name: 'Business Law', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-bm-y2s2', code: 'MGT 22033', name: 'Operations Management', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-bm-y2s2', code: 'ACF 22043', name: 'Auditing & Taxation', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-bm-y2s2', code: 'MGT 22052', name: 'Creativity and Innovation Management', credits: 2 }),
      makeModule({ prefix: 'rusl-fms-bm-y2s2', code: 'MGT 22061', name: 'Navigating Industry Dynamics', credits: 1 }),
    ],
  },
  {
    university: RUSL_UNI,
    faculty: FMS_FAC,
    department: 'Department of Business Management',
    degree: 'B.Sc. (Hons.) in Business Management',
    officialCurriculumUrl: 'https://fms.rjt.ac.lk/bm-curricula-2024-batch/',
    publishedTotalCredits: 123,
    year: 3,
    semester: 1,
    modules: [
      makeModule({ prefix: 'rusl-fms-bm-y3s1', code: 'MGT 31013', name: 'Project Management', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-bm-y3s1', code: 'ACF 31023', name: 'Financial Management', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-bm-y3s1', code: 'ITM 31033', name: 'Management Information Systems', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-bm-y3s1', code: 'MGT 31042', name: 'Business Design Thinking', credits: 2 }),
      makeModule({ prefix: 'rusl-fms-bm-y3s1', code: 'MGT 31081', name: 'Embracing Global Citizenship', credits: 1 }),
      makeModule({ prefix: 'rusl-fms-bm-y3s1', code: 'MGT 31052', name: 'Logistic and Supply Chain Management', credits: 2, isElective: true, electiveGroup: 'Y3S1_ELECTIVE_GROUP_1' }),
      makeModule({ prefix: 'rusl-fms-bm-y3s1', code: 'MGT 31062', name: 'Procurement Management', credits: 2, isElective: true, electiveGroup: 'Y3S1_ELECTIVE_GROUP_1' }),
    ],
  },
  {
    university: RUSL_UNI,
    faculty: FMS_FAC,
    department: 'Department of Business Management',
    degree: 'B.Sc. (Hons.) in Business Management',
    officialCurriculumUrl: 'https://fms.rjt.ac.lk/bm-curricula-2024-batch/',
    publishedTotalCredits: 123,
    year: 3,
    semester: 2,
    modules: [
      makeModule({ prefix: 'rusl-fms-bm-y3s2', code: 'MGT 32013', name: 'Knowledge Management', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-bm-y3s2', code: 'MGT 32023', name: 'Research Methodology', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-bm-y3s2', code: 'MGT 32033', name: 'Business Process Management', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-bm-y3s2', code: 'MGT 32042', name: 'Fundamentals of Psychology and Sociology', credits: 2 }),
      makeModule({ prefix: 'rusl-fms-bm-y3s2', code: 'ITM 32052', name: 'Business Application Development', credits: 2 }),
      makeModule({ prefix: 'rusl-fms-bm-y3s2', code: 'MGT 32063', name: 'Business Analytics', credits: 3, isElective: true, electiveGroup: 'Y3S2_ELECTIVE_GROUP_1' }),
      makeModule({ prefix: 'rusl-fms-bm-y3s2', code: 'MGT 32073', name: 'Venture Creation and Organizational Developmen', credits: 3, isElective: true, electiveGroup: 'Y3S2_ELECTIVE_GROUP_1' }),
    ],
  },
  {
    university: RUSL_UNI,
    faculty: FMS_FAC,
    department: 'Department of Business Management',
    degree: 'B.Sc. (Hons.) in Business Management',
    officialCurriculumUrl: 'https://fms.rjt.ac.lk/bm-curricula-2024-batch/',
    publishedTotalCredits: 123,
    year: 4,
    semester: 1,
    modules: [
      makeModule({ prefix: 'rusl-fms-bm-y4s1', code: 'MGT 41014', name: 'Strategic Management', credits: 4 }),
      makeModule({ prefix: 'rusl-fms-bm-y4s1', code: 'MGT 41024', name: 'International Business Management', credits: 4 }),
      makeModule({ prefix: 'rusl-fms-bm-y4s1', code: 'MGT 41038', name: 'Research project', credits: 8 }),
      makeModule({ prefix: 'rusl-fms-bm-y4s1', code: 'MGT 41042', name: 'Indigenous Management', credits: 2, isElective: true, electiveGroup: 'Y4S1_ELECTIVE_GROUP_1' }),
      makeModule({ prefix: 'rusl-fms-bm-y4s1', code: 'MGT 41052', name: 'Sustainable Business Development', credits: 2, isElective: true, electiveGroup: 'Y4S1_ELECTIVE_GROUP_1' }),
    ],
  },
  {
    university: RUSL_UNI,
    faculty: FMS_FAC,
    department: 'Department of Business Management',
    degree: 'B.Sc. (Hons.) in Business Management',
    officialCurriculumUrl: 'https://fms.rjt.ac.lk/bm-curricula-2024-batch/',
    publishedTotalCredits: 123,
    year: 4,
    semester: 2,
    modules: [
      makeModule({ prefix: 'rusl-fms-bm-y4s2', code: 'MGT 42018', name: 'Industrial Training', credits: 8 }),
      makeModule({ prefix: 'rusl-fms-bm-y4s2', code: 'MGT 42024', name: 'Comprehensive Industry Project', credits: 4 }),
    ],
  },

  // =========================================================================
  // Department of Human Resource Management
  // =========================================================================
  {
    university: RUSL_UNI,
    faculty: FMS_FAC,
    department: 'Department of Human Resource Management',
    degree: 'B.Sc. (Hons.) in Human Resource Management',
    officialCurriculumUrl: 'https://fms.rjt.ac.lk/hr-old-curriculum/',
    publishedTotalCredits: 124,
    year: 1,
    semester: 1,
    modules: [
      makeModule({ prefix: 'rusl-fms-hrm-y1s1', code: 'MGT 11013', name: 'Principles of Management', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-hrm-y1s1', code: 'HRM 11023', name: 'Employment Planning', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-hrm-y1s1', code: 'ACF 11033', name: 'Financial Accounting', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-hrm-y1s1', code: 'MGT 11043', name: 'Business Mathematics', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-hrm-y1s1', code: 'ITM 11053', name: 'Fundamentals of ICT', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-hrm-y1s1', code: 'ELT 11062', name: 'English Communication Skills', credits: 2 }),
    ],
  },
  {
    university: RUSL_UNI,
    faculty: FMS_FAC,
    department: 'Department of Human Resource Management',
    degree: 'B.Sc. (Hons.) in Human Resource Management',
    officialCurriculumUrl: 'https://fms.rjt.ac.lk/hr-old-curriculum/',
    publishedTotalCredits: 124,
    year: 1,
    semester: 2,
    modules: [
      makeModule({ prefix: 'rusl-fms-hrm-y1s2', code: 'MGT 12013', name: 'Organizational Behavior', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-hrm-y1s2', code: 'HRM 12023', name: 'Employee Resourcing', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-hrm-y1s2', code: 'MGT 12033', name: 'Business Statistics', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-hrm-y1s2', code: 'MGT 12043', name: 'Business Economics', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-hrm-y1s2', code: 'HRM 12051', name: 'Professional Skills Development', credits: 1 }),
      makeModule({ prefix: 'rusl-fms-hrm-y1s2', code: 'ELT 12062', name: 'Business English', credits: 2 }),
    ],
  },
  {
    university: RUSL_UNI,
    faculty: FMS_FAC,
    department: 'Department of Human Resource Management',
    degree: 'B.Sc. (Hons.) in Human Resource Management',
    officialCurriculumUrl: 'https://fms.rjt.ac.lk/hr-old-curriculum/',
    publishedTotalCredits: 124,
    year: 2,
    semester: 1,
    modules: [
      makeModule({ prefix: 'rusl-fms-hrm-y2s1', code: 'HRM 21013', name: 'Grievance Handling and Discipline Management', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-hrm-y2s1', code: 'MKT 21023', name: 'Marketing Management', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-hrm-y2s1', code: 'HRM 21032', name: 'Occupational Health and Safety Management', credits: 2 }),
      makeModule({ prefix: 'rusl-fms-hrm-y2s1', code: 'HRM 21042', name: 'Reward Management', credits: 2 }),
      makeModule({ prefix: 'rusl-fms-hrm-y2s1', code: 'ACF 21053', name: 'Cost and Management Accounting', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-hrm-y2s1', code: 'ELT 21062', name: 'Business Communication', credits: 2 }),
    ],
  },
  {
    university: RUSL_UNI,
    faculty: FMS_FAC,
    department: 'Department of Human Resource Management',
    degree: 'B.Sc. (Hons.) in Human Resource Management',
    officialCurriculumUrl: 'https://fms.rjt.ac.lk/hr-old-curriculum/',
    publishedTotalCredits: 124,
    year: 2,
    semester: 2,
    modules: [
      makeModule({ prefix: 'rusl-fms-hrm-y2s2', code: 'MGT 22013', name: 'Operations and Quality Management', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-hrm-y2s2', code: 'HRM 22023', name: 'Labour Economics', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-hrm-y2s2', code: 'HRM 22032', name: 'Performance Management', credits: 2 }),
      makeModule({ prefix: 'rusl-fms-hrm-y2s2', code: 'ITM 22043', name: 'Management Information Systems', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-hrm-y2s2', code: 'ACF 22053', name: 'Operational Research', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-hrm-y2s2', code: 'HRM 22061', name: 'Business Etiquette and Professionalism', credits: 1 }),
      makeModule({ prefix: 'rusl-fms-hrm-y2s2', code: 'HRM 22072', name: 'Knowledge Management', credits: 2, isElective: true, electiveGroup: 'Y2S2_ELECTIVE_GROUP_1' }),
      makeModule({ prefix: 'rusl-fms-hrm-y2s2', code: 'HRM 22082', name: 'Organizational Leadership', credits: 2, isElective: true, electiveGroup: 'Y2S2_ELECTIVE_GROUP_1' }),
    ],
  },
  {
    university: RUSL_UNI,
    faculty: FMS_FAC,
    department: 'Department of Human Resource Management',
    degree: 'B.Sc. (Hons.) in Human Resource Management',
    officialCurriculumUrl: 'https://fms.rjt.ac.lk/hr-old-curriculum/',
    publishedTotalCredits: 124,
    year: 3,
    semester: 1,
    modules: [
      makeModule({ prefix: 'rusl-fms-hrm-y3s1', code: 'MGT 31013', name: 'Project Management', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-hrm-y3s1', code: 'HRM 31023', name: 'Human Resource Development', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-hrm-y3s1', code: 'HRM 31033', name: 'Workplace Psychology and Counselling', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-hrm-y3s1', code: 'HRM 31042', name: 'Sustainability Applications', credits: 2 }),
      makeModule({ prefix: 'rusl-fms-hrm-y3s1', code: 'HRM 31053', name: 'Employment Law and Industrial Disputes', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-hrm-y3s1', code: 'HRM 31062', name: 'Entrepreneurship and Innovation Management', credits: 2, isElective: true, electiveGroup: 'Y3S1_ELECTIVE_GROUP_1' }),
      makeModule({ prefix: 'rusl-fms-hrm-y3s1', code: 'HRM 31072', name: 'Team Management', credits: 2, isElective: true, electiveGroup: 'Y3S1_ELECTIVE_GROUP_1' }),
    ],
  },
  {
    university: RUSL_UNI,
    faculty: FMS_FAC,
    department: 'Department of Human Resource Management',
    degree: 'B.Sc. (Hons.) in Human Resource Management',
    officialCurriculumUrl: 'https://fms.rjt.ac.lk/hr-old-curriculum/',
    publishedTotalCredits: 124,
    year: 3,
    semester: 2,
    modules: [
      makeModule({ prefix: 'rusl-fms-hrm-y3s2', code: 'MGT 32013', name: 'Strategic Management', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-hrm-y3s2', code: 'HRM 32022', name: 'Financial Analysis for HR Professionals', credits: 2 }),
      makeModule({ prefix: 'rusl-fms-hrm-y3s2', code: 'HRM 32033', name: 'Research Methodology', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-hrm-y3s2', code: 'HRM 32043', name: 'International Human Resource Management', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-hrm-y3s2', code: 'HRM 32051', name: 'Employability Skills Development', credits: 1 }),
      makeModule({ prefix: 'rusl-fms-hrm-y3s2', code: 'HRM 32062', name: 'Human Resource Capstone', credits: 2, isElective: true, electiveGroup: 'Y3S2_ELECTIVE_GROUP_1' }),
      makeModule({ prefix: 'rusl-fms-hrm-y3s2', code: 'HRM 32072', name: 'Cross Functional Management', credits: 2, isElective: true, electiveGroup: 'Y3S2_ELECTIVE_GROUP_1' }),
    ],
  },
  {
    university: RUSL_UNI,
    faculty: FMS_FAC,
    department: 'Department of Human Resource Management',
    degree: 'B.Sc. (Hons.) in Human Resource Management',
    officialCurriculumUrl: 'https://fms.rjt.ac.lk/hr-old-curriculum/',
    publishedTotalCredits: 124,
    year: 4,
    semester: 1,
    modules: [
      makeModule({ prefix: 'rusl-fms-hrm-y4s1', code: 'HRM 41013', name: 'Human Resource Information Systems', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-hrm-y4s1', code: 'HRM 41023', name: 'HR Metrics and Analytics', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-hrm-y4s1', code: 'HRM 41033', name: 'Strategic Human Resource Management', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-hrm-y4s1', code: 'HRM 41048', name: 'Independent Research', credits: 8 }),
    ],
  },
  {
    university: RUSL_UNI,
    faculty: FMS_FAC,
    department: 'Department of Human Resource Management',
    degree: 'B.Sc. (Hons.) in Human Resource Management',
    officialCurriculumUrl: 'https://fms.rjt.ac.lk/hr-old-curriculum/',
    publishedTotalCredits: 124,
    year: 4,
    semester: 2,
    modules: [
      makeModule({ prefix: 'rusl-fms-hrm-y4s2', code: 'HRM 42018', name: 'Industrial Training', credits: 8 }),
      makeModule({ prefix: 'rusl-fms-hrm-y4s2', code: 'HRM 42023', name: 'Contemporary Human Resource Management', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-hrm-y4s2', code: 'HRM 42032', name: 'HR Auditing', credits: 2 }),
    ],
  },

  // =========================================================================
  // Department of Marketing Management
  // =========================================================================
  {
    university: RUSL_UNI,
    faculty: FMS_FAC,
    department: 'Department of Marketing Management',
    degree: 'B.Sc. (Hons.) in Marketing Management',
    officialCurriculumUrl: 'https://fms.rjt.ac.lk/mm-curriculum-2024-batch/',
    publishedTotalCredits: 120,
    year: 1,
    semester: 1,
    modules: [
      makeModule({ prefix: 'rusl-fms-mm-y1s1', code: 'MGT 11013', name: 'Principles of Management', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-mm-y1s1', code: 'MKT 11023', name: 'Fundamentals of Marketing', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-mm-y1s1', code: 'ACF 11033', name: 'Financial Accounting', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-mm-y1s1', code: 'MGT 11043', name: 'Business Mathematics', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-mm-y1s1', code: 'ITM 11053', name: 'Fundamentals of ICT', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-mm-y1s1', code: 'ELT 11061', name: 'English Communication Skills', credits: 1 }),
    ],
  },
  {
    university: RUSL_UNI,
    faculty: FMS_FAC,
    department: 'Department of Marketing Management',
    degree: 'B.Sc. (Hons.) in Marketing Management',
    officialCurriculumUrl: 'https://fms.rjt.ac.lk/mm-curriculum-2024-batch/',
    publishedTotalCredits: 120,
    year: 1,
    semester: 2,
    modules: [
      makeModule({ prefix: 'rusl-fms-mm-y1s2', code: 'MKT 12013', name: 'Consumer Behavior', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-mm-y1s2', code: 'MKT 12022', name: 'Digital Marketing Essentials', credits: 2 }),
      makeModule({ prefix: 'rusl-fms-mm-y1s2', code: 'MGT 12033', name: 'Business Statistics', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-mm-y1s2', code: 'MGT 12043', name: 'Business Economics', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-mm-y1s2', code: 'MKT 12051', name: 'Creativity in Marketing', credits: 1 }),
      makeModule({ prefix: 'rusl-fms-mm-y1s2', code: 'ELT 12062', name: 'Business English', credits: 2 }),
    ],
  },
  {
    university: RUSL_UNI,
    faculty: FMS_FAC,
    department: 'Department of Marketing Management',
    degree: 'B.Sc. (Hons.) in Marketing Management',
    officialCurriculumUrl: 'https://fms.rjt.ac.lk/mm-curriculum-2024-batch/',
    publishedTotalCredits: 120,
    year: 2,
    semester: 1,
    modules: [
      makeModule({ prefix: 'rusl-fms-mm-y2s1', code: 'MKT 21013', name: 'Integrated Marketing Communication', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-mm-y2s1', code: 'MKT 21024', name: 'Product and Brand Management', credits: 4 }),
      makeModule({ prefix: 'rusl-fms-mm-y2s1', code: 'MGT 21032', name: 'Introduction to Entrepreneurship', credits: 2 }),
      makeModule({ prefix: 'rusl-fms-mm-y2s1', code: 'MKT 21043', name: 'Marketing Automation', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-mm-y2s1', code: 'MKT 21052', name: 'Sales Management', credits: 2 }),
      makeModule({ prefix: 'rusl-fms-mm-y2s1', code: 'ELT 21062', name: 'Business Communication', credits: 2 }),
    ],
  },
  {
    university: RUSL_UNI,
    faculty: FMS_FAC,
    department: 'Department of Marketing Management',
    degree: 'B.Sc. (Hons.) in Marketing Management',
    officialCurriculumUrl: 'https://fms.rjt.ac.lk/mm-curriculum-2024-batch/',
    publishedTotalCredits: 120,
    year: 2,
    semester: 2,
    modules: [
      makeModule({ prefix: 'rusl-fms-mm-y2s2', code: 'HRM 22013', name: 'Human Resource Management', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-mm-y2s2', code: 'MGT 22023', name: 'Business Law', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-mm-y2s2', code: 'MGT 22033', name: 'Operations Management', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-mm-y2s2', code: 'ITM 22043', name: 'Management Information System', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-mm-y2s2', code: 'MKT 22052', name: 'Customer Relationship Management', credits: 2 }),
    ],
  },
  {
    university: RUSL_UNI,
    faculty: FMS_FAC,
    department: 'Department of Marketing Management',
    degree: 'B.Sc. (Hons.) in Marketing Management',
    officialCurriculumUrl: 'https://fms.rjt.ac.lk/mm-curriculum-2024-batch/',
    publishedTotalCredits: 120,
    year: 3,
    semester: 1,
    modules: [
      makeModule({ prefix: 'rusl-fms-mm-y3s1', code: 'MKT 31013', name: 'Data Driven Marketing', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-mm-y3s1', code: 'ACF 31023', name: 'Financial Management', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-mm-y3s1', code: 'MKT 31033', name: 'Service Marketing', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-mm-y3s1', code: 'MKT 31063', name: 'Retail and Shopper Marketing', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-mm-y3s1', code: 'MGT 31043', name: 'Business Design Thinking', credits: 3, isElective: true, electiveGroup: 'Y3S1_ELECTIVE_GROUP_1' }),
      makeModule({ prefix: 'rusl-fms-mm-y3s1', code: 'THM 31053', name: 'Leisure and Recreation Marketing', credits: 3, isElective: true, electiveGroup: 'Y3S1_ELECTIVE_GROUP_1' }),
    ],
  },
  {
    university: RUSL_UNI,
    faculty: FMS_FAC,
    department: 'Department of Marketing Management',
    degree: 'B.Sc. (Hons.) in Marketing Management',
    officialCurriculumUrl: 'https://fms.rjt.ac.lk/mm-curriculum-2024-batch/',
    publishedTotalCredits: 120,
    year: 3,
    semester: 2,
    modules: [
      makeModule({ prefix: 'rusl-fms-mm-y3s2', code: 'MKT 32013', name: 'Supply Chain Management', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-mm-y3s2', code: 'MGT 32023', name: 'Research Methodology', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-mm-y3s2', code: 'THM 32033', name: 'Event Management', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-mm-y3s2', code: 'MKT 32043', name: 'Media and Advertising', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-mm-y3s2', code: 'MGT 32053', name: 'Business Analytics', credits: 3 }),
    ],
  },
  {
    university: RUSL_UNI,
    faculty: FMS_FAC,
    department: 'Department of Marketing Management',
    degree: 'B.Sc. (Hons.) in Marketing Management',
    officialCurriculumUrl: 'https://fms.rjt.ac.lk/mm-curriculum-2024-batch/',
    publishedTotalCredits: 120,
    year: 4,
    semester: 1,
    modules: [
      makeModule({ prefix: 'rusl-fms-mm-y4s1', code: 'MGT 41014', name: 'Strategic Management', credits: 4 }),
      makeModule({ prefix: 'rusl-fms-mm-y4s1', code: 'MKT 41023', name: 'Advanced Digital Marketing', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-mm-y4s1', code: 'MKT 41033', name: 'Sustainable Marketing', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-mm-y4s1', code: 'MKT 41042', name: 'Global Marketing', credits: 2 }),
      makeModule({ prefix: 'rusl-fms-mm-y4s1', code: 'MKT 41058', name: 'Independent Research', credits: 8 }),
    ],
  },
  {
    university: RUSL_UNI,
    faculty: FMS_FAC,
    department: 'Department of Marketing Management',
    degree: 'B.Sc. (Hons.) in Marketing Management',
    officialCurriculumUrl: 'https://fms.rjt.ac.lk/mm-curriculum-2024-batch/',
    publishedTotalCredits: 120,
    year: 4,
    semester: 2,
    modules: [
      makeModule({ prefix: 'rusl-fms-mm-y4s2', code: 'MKT 42018', name: 'Industrial Training', credits: 8 }),
      makeModule({ prefix: 'rusl-fms-mm-y4s2', code: 'MKT 42022', name: 'Marketing Capstone Project', credits: 2 }),
    ],
  },

  // =========================================================================
  // Department of Tourism and Hospitality Management
  // =========================================================================
  {
    university: RUSL_UNI,
    faculty: FMS_FAC,
    department: 'Department of Tourism and Hospitality Management',
    degree: 'B.Sc. (Hons.) in Tourism and Hospitality Management',
    officialCurriculumUrl: 'https://fms.rjt.ac.lk/thm-new-curricula-2024/',
    publishedTotalCredits: 125,
    year: 1,
    semester: 1,
    modules: [
      makeModule({ prefix: 'rusl-fms-thm-y1s1', code: 'MGT 11013', name: 'Principles of Management', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-thm-y1s1', code: 'THM 11023', name: 'Introduction to Tourism, Hospitality, and Events Industry', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-thm-y1s1', code: 'ITM 11033', name: 'Fundamentals of ICT', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-thm-y1s1', code: 'MGT 11043', name: 'Business Mathematics', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-thm-y1s1', code: 'ELT 11052', name: 'English Communication Skills', credits: 2 }),
    ],
  },
  {
    university: RUSL_UNI,
    faculty: FMS_FAC,
    department: 'Department of Tourism and Hospitality Management',
    degree: 'B.Sc. (Hons.) in Tourism and Hospitality Management',
    officialCurriculumUrl: 'https://fms.rjt.ac.lk/thm-new-curricula-2024/',
    publishedTotalCredits: 125,
    year: 1,
    semester: 2,
    modules: [
      makeModule({ prefix: 'rusl-fms-thm-y1s2', code: 'MGT 12013', name: 'Organizational Behaviour', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-thm-y1s2', code: 'THM 12023', name: 'Introduction to Food and Beverage Services', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-thm-y1s2', code: 'ELT 12032', name: 'Business English', credits: 2 }),
      makeModule({ prefix: 'rusl-fms-thm-y1s2', code: 'THM 12042', name: 'Event Planning and Coordination', credits: 2 }),
      makeModule({ prefix: 'rusl-fms-thm-y1s2', code: 'MGT 12052', name: 'Business Statistics', credits: 2 }),
      makeModule({ prefix: 'rusl-fms-thm-y1s2', code: 'THM 12063', name: 'Front Office Management', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-thm-y1s2', code: 'THM 12071', name: 'Professional Skill Development I', credits: 1 }),
    ],
  },
  {
    university: RUSL_UNI,
    faculty: FMS_FAC,
    department: 'Department of Tourism and Hospitality Management',
    degree: 'B.Sc. (Hons.) in Tourism and Hospitality Management',
    officialCurriculumUrl: 'https://fms.rjt.ac.lk/thm-new-curricula-2024/',
    publishedTotalCredits: 125,
    year: 2,
    semester: 1,
    modules: [
      makeModule({ prefix: 'rusl-fms-thm-y2s1', code: 'THM 21012', name: 'Housekeeping Operations I', credits: 2 }),
      makeModule({ prefix: 'rusl-fms-thm-y2s1', code: 'THM 21023', name: 'Tourism, Hospitality, and Events Marketing', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-thm-y2s1', code: 'THM 21033', name: 'Economics for Tourism', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-thm-y2s1', code: 'ACF 21042', name: 'Accounting for Tourism, Hospitality and Event Business', credits: 2 }),
      makeModule({ prefix: 'rusl-fms-thm-y2s1', code: 'THM 21052', name: 'Event Logistics and Operations', credits: 2 }),
      makeModule({ prefix: 'rusl-fms-thm-y2s1', code: 'ELT 21062', name: 'Business Communication', credits: 2 }),
      makeModule({ prefix: 'rusl-fms-thm-y2s1', code: 'THM 21073', name: 'Food & Beverage Service Management', credits: 3, isElective: true, electiveGroup: 'Y2S1_ELECTIVE_GROUP_1' }),
      makeModule({ prefix: 'rusl-fms-thm-y2s1', code: 'THM 21083', name: 'Tourism and Recreational Geography', credits: 3, isElective: true, electiveGroup: 'Y2S1_ELECTIVE_GROUP_1' }),
    ],
  },
  {
    university: RUSL_UNI,
    faculty: FMS_FAC,
    department: 'Department of Tourism and Hospitality Management',
    degree: 'B.Sc. (Hons.) in Tourism and Hospitality Management',
    officialCurriculumUrl: 'https://fms.rjt.ac.lk/thm-new-curricula-2024/',
    publishedTotalCredits: 125,
    year: 2,
    semester: 2,
    modules: [
      makeModule({ prefix: 'rusl-fms-thm-y2s2', code: 'HRM 22013', name: 'Human Resource Management', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-thm-y2s2', code: 'THM 22022', name: 'Professional Cookery I', credits: 2 }),
      makeModule({ prefix: 'rusl-fms-thm-y2s2', code: 'THM 22032', name: 'Advanced Event Management', credits: 2 }),
      makeModule({ prefix: 'rusl-fms-thm-y2s2', code: 'THM 22041', name: 'Tourism Analytics', credits: 1 }),
      makeModule({ prefix: 'rusl-fms-thm-y2s2', code: 'THM 22051', name: 'Professional Skill Development II', credits: 1 }),
      makeModule({ prefix: 'rusl-fms-thm-y2s2', code: 'THM 22062', name: 'Internship I', credits: 2 }),
      makeModule({ prefix: 'rusl-fms-thm-y2s2', code: 'THM 22072', name: 'Housekeeping Operations II', credits: 2, isElective: true, electiveGroup: 'Y2S2_ELECTIVE_GROUP_1' }),
      makeModule({ prefix: 'rusl-fms-thm-y2s2', code: 'THM 22082', name: 'Cultural and Heritage Tourism', credits: 2, isElective: true, electiveGroup: 'Y2S2_ELECTIVE_GROUP_1' }),
      makeModule({ prefix: 'rusl-fms-thm-y2s2', code: 'THM 22092', name: 'German Language I', credits: 2, isElective: true, electiveGroup: 'Y2S2_ELECTIVE_GROUP_2' }),
      makeModule({ prefix: 'rusl-fms-thm-y2s2', code: 'THM 22102', name: 'French Language I', credits: 2, isElective: true, electiveGroup: 'Y2S2_ELECTIVE_GROUP_2' }),
      makeModule({ prefix: 'rusl-fms-thm-y2s2', code: 'THM 22112', name: 'Japanese Language I', credits: 2, isElective: true, electiveGroup: 'Y2S2_ELECTIVE_GROUP_2' }),
    ],
  },
  {
    university: RUSL_UNI,
    faculty: FMS_FAC,
    department: 'Department of Tourism and Hospitality Management',
    degree: 'B.Sc. (Hons.) in Tourism and Hospitality Management',
    officialCurriculumUrl: 'https://fms.rjt.ac.lk/thm-new-curricula-2024/',
    publishedTotalCredits: 125,
    year: 3,
    semester: 1,
    modules: [
      makeModule({ prefix: 'rusl-fms-thm-y3s1', code: 'ACF 31013', name: 'Financial Management for Tourism Hospitality Businesses', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-thm-y3s1', code: 'THM 31023', name: 'Information Systems and Digital Tourism', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-thm-y3s1', code: 'THM 31032', name: 'Facility Planning for Tourism and Hospitality', credits: 2 }),
      makeModule({ prefix: 'rusl-fms-thm-y3s1', code: 'THM 31042', name: 'Entrepreneurship in the Tourism and Hospitality Industry', credits: 2 }),
      makeModule({ prefix: 'rusl-fms-thm-y3s1', code: 'THM 31053', name: 'Research Methodology', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-thm-y3s1', code: 'THM 31063', name: 'Cost Control and Revenue Management for Tourism & Hospitality', credits: 3, isElective: true, electiveGroup: 'Y3S1_ELECTIVE_GROUP_1' }),
      makeModule({ prefix: 'rusl-fms-thm-y3s1', code: 'THM 31073', name: 'Professional Tour Guiding', credits: 3, isElective: true, electiveGroup: 'Y3S1_ELECTIVE_GROUP_1' }),
      makeModule({ prefix: 'rusl-fms-thm-y3s1', code: 'THM 31082', name: 'German Language II', credits: 3, isElective: true, electiveGroup: 'Y3S1_ELECTIVE_GROUP_2' }),
      makeModule({ prefix: 'rusl-fms-thm-y3s1', code: 'THM 31092', name: 'French Language II', credits: 3, isElective: true, electiveGroup: 'Y3S1_ELECTIVE_GROUP_2' }),
      makeModule({ prefix: 'rusl-fms-thm-y3s1', code: 'THM 31102', name: 'Japanese Language II', credits: 3, isElective: true, electiveGroup: 'Y3S1_ELECTIVE_GROUP_2' }),
    ],
  },
  {
    university: RUSL_UNI,
    faculty: FMS_FAC,
    department: 'Department of Tourism and Hospitality Management',
    degree: 'B.Sc. (Hons.) in Tourism and Hospitality Management',
    officialCurriculumUrl: 'https://fms.rjt.ac.lk/thm-new-curricula-2024/',
    publishedTotalCredits: 125,
    year: 3,
    semester: 2,
    modules: [
      makeModule({ prefix: 'rusl-fms-thm-y3s2', code: 'THM 32013', name: 'Environment and Sustainable Tourism Management', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-thm-y3s2', code: 'THM 32021', name: 'Event Management Practicum', credits: 1 }),
      makeModule({ prefix: 'rusl-fms-thm-y3s2', code: 'THM 32033', name: 'Travel Agency and Tour Operations Management', credits: 3 }),
      makeModule({ prefix: 'rusl-fms-thm-y3s2', code: 'THM 32041', name: 'Professional Skill Development III', credits: 1 }),
      makeModule({ prefix: 'rusl-fms-thm-y3s2', code: 'THM 32052', name: 'Internship II', credits: 2 }),
      makeModule({ prefix: 'rusl-fms-thm-y3s2', code: 'THM 32063', name: 'Food Safety and Human Nutrition', credits: 3, isElective: true, electiveGroup: 'Y3S2_ELECTIVE_GROUP_1' }),
      makeModule({ prefix: 'rusl-fms-thm-y3s2', code: 'THM 32073', name: 'Crisis and Disaster Management in Tourism and Hospitality', credits: 3, isElective: true, electiveGroup: 'Y3S2_ELECTIVE_GROUP_1' }),
      makeModule({ prefix: 'rusl-fms-thm-y3s2', code: 'THM 32082', name: 'German Language III', credits: 2, isElective: true, electiveGroup: 'Y3S2_ELECTIVE_GROUP_2' }),
      makeModule({ prefix: 'rusl-fms-thm-y3s2', code: 'THM 32092', name: 'French Language III', credits: 2, isElective: true, electiveGroup: 'Y3S2_ELECTIVE_GROUP_2' }),
      makeModule({ prefix: 'rusl-fms-thm-y3s2', code: 'THM 32102', name: 'Japanese Language III', credits: 2, isElective: true, electiveGroup: 'Y3S2_ELECTIVE_GROUP_2' }),
    ],
  },
  {
    university: RUSL_UNI,
    faculty: FMS_FAC,
    department: 'Department of Tourism and Hospitality Management',
    degree: 'B.Sc. (Hons.) in Tourism and Hospitality Management',
    officialCurriculumUrl: 'https://fms.rjt.ac.lk/thm-new-curricula-2024/',
    publishedTotalCredits: 125,
    year: 4,
    semester: 1,
    modules: [
      makeModule({ prefix: 'rusl-fms-thm-y4s1', code: 'MGT 41014', name: 'Strategic Management', credits: 4 }),
      makeModule({ prefix: 'rusl-fms-thm-y4s1', code: 'THM 41028', name: 'Research Project', credits: 8 }),
      makeModule({ prefix: 'rusl-fms-thm-y4s1', code: 'THM 41033', name: 'Tourism Policy, Planning and Development', credits: 3, isElective: true, electiveGroup: 'Y4S1_ELECTIVE_GROUP_1' }),
      makeModule({ prefix: 'rusl-fms-thm-y4s1', code: 'THM 41043', name: 'Professional Cookery II', credits: 3, isElective: true, electiveGroup: 'Y4S1_ELECTIVE_GROUP_1' }),
      makeModule({ prefix: 'rusl-fms-thm-y4s1', code: 'THM 41052', name: 'German Language IV', credits: 2, isElective: true, electiveGroup: 'Y4S1_ELECTIVE_GROUP_2' }),
      makeModule({ prefix: 'rusl-fms-thm-y4s1', code: 'THM 41062', name: 'French Language IV', credits: 2, isElective: true, electiveGroup: 'Y4S1_ELECTIVE_GROUP_2' }),
      makeModule({ prefix: 'rusl-fms-thm-y4s1', code: 'THM 41072', name: 'Japanese Language IV', credits: 2, isElective: true, electiveGroup: 'Y4S1_ELECTIVE_GROUP_2' }),
    ],
  },
  {
    university: RUSL_UNI,
    faculty: FMS_FAC,
    department: 'Department of Tourism and Hospitality Management',
    degree: 'B.Sc. (Hons.) in Tourism and Hospitality Management',
    officialCurriculumUrl: 'https://fms.rjt.ac.lk/thm-new-curricula-2024/',
    publishedTotalCredits: 125,
    year: 4,
    semester: 2,
    modules: [
      makeModule({ prefix: 'rusl-fms-thm-y4s2', code: 'THM 42018', name: 'Industrial Training and Report', credits: 8 }),
      makeModule({ prefix: 'rusl-fms-thm-y4s2', code: 'THM 42024', name: 'Airline operations, reservations, ticketing, and ground handling', credits: 4 }),
      makeModule({ prefix: 'rusl-fms-thm-y4s2', code: 'THM 42031', name: 'Scholarly Communications and Outreach', credits: 1 }),
    ],
  },
];

// ---------------------------------------------------------------------------
// Selection index: CURRICULUM_CATALOG (full module lists) merged with
// UNIVERSITY_DIRECTORY (structure only). Catalog entries come first, so the
// existing Rajarata / Faculty of Management Studies defaults are unchanged.
// ---------------------------------------------------------------------------

/** One selectable row. `department === FACULTY_WIDE` marks a faculty-wide degree. */
interface AcademicIndexRow {
  university: string;
  faculty: string;
  department: string;
  degree?: string;
  durationYears?: number;
}

const FACULTY_WIDE = '__faculty_wide__';

const norm = (value: string | undefined | null) => (value ?? '').trim().toLowerCase();

function buildAcademicIndex(): AcademicIndexRow[] {
  const rows: AcademicIndexRow[] = CURRICULUM_CATALOG.map((node) => ({
    university: node.university,
    faculty: node.faculty,
    department: node.department,
    degree: node.degree,
  }));

  for (const uni of UNIVERSITY_DIRECTORY) {
    for (const fac of uni.faculties) {
      const departments = fac.departments.length > 0 ? fac.departments : [DEPARTMENT_PENDING];
      for (const department of departments) {
        rows.push({ university: uni.name, faculty: fac.name, department });
      }
      for (const deg of fac.degrees) {
        rows.push({
          university: uni.name,
          faculty: fac.name,
          department: deg.department ?? FACULTY_WIDE,
          degree: deg.title,
          durationYears: deg.years,
        });
      }
    }
  }
  return rows;
}

const ACADEMIC_INDEX: AcademicIndexRow[] = buildAcademicIndex();

function unique<T>(values: T[]): T[] {
  return Array.from(new Set(values));
}

function catalogNodesFor(
  university: string,
  faculty: string,
  department: string,
  degree?: string
): CurriculumSemesterNode[] {
  return CURRICULUM_CATALOG.filter(
    (item) =>
      norm(item.university) === norm(university) &&
      norm(item.faculty) === norm(faculty) &&
      norm(item.department) === norm(department) &&
      (!degree || !item.degree || norm(item.degree) === norm(degree))
  );
}

export const UNIVERSITIES: string[] = unique(ACADEMIC_INDEX.map((row) => row.university));

export function getFacultiesByUniversity(university: string): string[] {
  return unique(
    ACADEMIC_INDEX.filter((row) => norm(row.university) === norm(university)).map(
      (row) => row.faculty
    )
  );
}

export function getDepartmentsByFaculty(university: string, faculty: string): string[] {
  return unique(
    ACADEMIC_INDEX.filter(
      (row) =>
        norm(row.university) === norm(university) &&
        norm(row.faculty) === norm(faculty) &&
        row.department !== FACULTY_WIDE
    ).map((row) => row.department)
  );
}

/**
 * Degree programmes open to a department: the ones it offers plus the faculty's
 * faculty-wide programmes. Empty when no degree has been verified yet.
 */
export function getDegreesByDepartment(
  university: string,
  faculty: string,
  department: string
): string[] {
  return unique(
    ACADEMIC_INDEX.filter(
      (row) =>
        !!row.degree &&
        norm(row.university) === norm(university) &&
        norm(row.faculty) === norm(faculty) &&
        (norm(row.department) === norm(department) || row.department === FACULTY_WIDE)
    ).map((row) => row.degree as string)
  );
}

/** Verification details for the selected faculty / degree, for showing data status. */
export function getProgrammeInfo(
  university: string,
  faculty: string,
  degree?: string
): {
  hasCatalogModules: boolean;
  verification: 'verified' | DirectoryVerification | 'unknown';
  sourceUrl?: string;
  curriculumUrl?: string;
  notes?: string;
} {
  const catalogNode = CURRICULUM_CATALOG.find(
    (item) =>
      norm(item.university) === norm(university) &&
      norm(item.faculty) === norm(faculty) &&
      (!degree || norm(item.degree) === norm(degree))
  );
  if (catalogNode) {
    return {
      hasCatalogModules: true,
      verification: 'verified',
      curriculumUrl: catalogNode.officialCurriculumUrl,
    };
  }
  const fac = UNIVERSITY_DIRECTORY.find((u) => norm(u.name) === norm(university))?.faculties.find(
    (f) => norm(f.name) === norm(faculty)
  );
  if (!fac) return { hasCatalogModules: false, verification: 'unknown' };
  const deg = degree ? fac.degrees.find((d) => norm(d.title) === norm(degree)) : undefined;
  return {
    hasCatalogModules: false,
    verification: fac.verification,
    sourceUrl: fac.sourceUrl,
    curriculumUrl: deg?.curriculumUrl,
    notes: fac.notes,
  };
}

const DEFAULT_YEARS = [1, 2, 3, 4];
const DEFAULT_SEMESTERS = [1, 2];

export function getYearsForSelection(
  university: string,
  faculty: string,
  department: string,
  degree?: string
): number[] {
  const catalogYears = catalogNodesFor(university, faculty, department, degree).map(
    (item) => item.year
  );
  if (catalogYears.length > 0) {
    return unique(catalogYears).sort((a, b) => a - b);
  }

  // Use the officially stated duration of the selected degree, when known.
  const duration = degree
    ? ACADEMIC_INDEX.find(
        (row) =>
          norm(row.university) === norm(university) &&
          norm(row.faculty) === norm(faculty) &&
          norm(row.degree) === norm(degree) &&
          row.durationYears
      )?.durationYears
    : undefined;
  return duration ? Array.from({ length: duration }, (_, i) => i + 1) : DEFAULT_YEARS;
}

export function getSemestersForSelection(
  university: string,
  faculty: string,
  department: string,
  year: number,
  degree?: string
): number[] {
  const sems = catalogNodesFor(university, faculty, department, degree)
    .filter((item) => item.year === year)
    .map((item) => item.semester);

  return sems.length > 0 ? unique(sems).sort((a, b) => a - b) : DEFAULT_SEMESTERS;
}

export function getMatchingModules(
  university: string,
  faculty: string,
  department: string,
  year: number,
  semester: number,
  degree?: string
): CurriculumModuleTemplate[] {
  const exact = catalogNodesFor(university, faculty, department, degree).find(
    (item) => item.year === year && item.semester === semester
  );

  return exact ? exact.modules : [];
}

export async function seedCoreModulesForStudent(params: {
  uid: string;
  university: string;
  faculty: string;
  department: string;
  year: number;
  semester: number;
  selectedElectiveIds?: string[];
}): Promise<CurriculumModuleTemplate[]> {
  const {
    uid,
    university,
    faculty,
    department,
    year,
    semester,
    selectedElectiveIds = [],
  } = params;

  const matching = getMatchingModules(
    university,
    faculty,
    department,
    year,
    semester
  );

  const toSeed = matching.filter(
    (mod) => !mod.isElective || selectedElectiveIds.includes(mod.id)
  );

  const batch = writeBatch(db);

  toSeed.forEach((mod) => {
    const docId = mod.code.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
    const modRef = doc(db, 'users', uid, 'modules', docId);

    batch.set(
      modRef,
      {
        id: docId,
        code: mod.code,
        name: mod.name,
        credits: mod.credits,
        isElective: Boolean(mod.isElective),
        electiveGroup: mod.electiveGroup ?? null,
        university,
        faculty,
        department,
        year,
        semester,
        topics: mod.defaultTopics.map((title, idx) => ({
          id: `topic-${idx + 1}`,
          title,
          completed: false,
          studied: false,
        })),
        createdAt: serverTimestamp(),
      },
      { merge: true }
    );
  });

  await batch.commit();
  return toSeed;
}
