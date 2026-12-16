/**
 * Sri Lankan state university academic directory (UGC universities).
 *
 * Holds the University -> Faculty -> Department -> Degree programme structure for
 * universities whose module lists are NOT yet in CURRICULUM_CATALOG. It uses the
 * same university / faculty / department / degree naming as the catalog, and is
 * merged with it by the selection helpers in curriculumCatalog.ts.
 *
 * Source rules:
 * - Every entry was read from the university's own official website (the
 *   `sourceUrl` of each faculty) on 2026-12-16. Nothing was filled from memory.
 * - `years` is set only where an official page states the duration.
 * - A degree with no `department` is faculty-wide: it is offered to students of
 *   every department in that faculty.
 * - Module lists are not included here. Until a semester is added to
 *   CURRICULUM_CATALOG, signup falls back to AI-suggested modules.
 * - `verification` says how complete each faculty is; `notes` say what is missing.
 *
 * Postgraduate-only faculties (Faculties of Graduate Studies) and external degree
 * programmes are intentionally excluded: the signup flow is for internal
 * undergraduate students.
 */

export type DirectoryVerification =
  /** Departments and degree programmes confirmed; module lists still pending. */
  | 'modules_pending'
  /** Some departments, degree titles or durations could not be confirmed. */
  | 'incomplete';

export interface DirectoryDegree {
  title: string;
  /** Offering department. Omit for faculty-wide programmes. */
  department?: string;
  /** Duration in years, only when stated on an official page. */
  years?: number;
  /** Official page that lists the programme's module codes, when one was found. */
  curriculumUrl?: string;
}

export interface DirectoryFaculty {
  name: string;
  sourceUrl: string;
  departments: string[];
  degrees: DirectoryDegree[];
  verification: DirectoryVerification;
  notes?: string;
}

export interface DirectoryUniversity {
  name: string;
  website: string;
  faculties: DirectoryFaculty[];
}

/** Shown when a faculty's department list could not be confirmed. */
export const DEPARTMENT_PENDING = 'All Departments (list awaiting verification)';

export const UNIVERSITY_DIRECTORY: DirectoryUniversity[] = [
  // ===========================================================================
  // Rajarata University of Sri Lanka — faculties other than Management Studies.
  // The Faculty of Management Studies (with full module lists) lives in
  // CURRICULUM_CATALOG and is not repeated here.
  // ===========================================================================
  {
    name: 'Rajarata University of Sri Lanka',
    website: 'https://www.rjt.ac.lk/',
    faculties: [
      {
        name: 'Faculty of Agriculture',
        sourceUrl: 'https://foa.rjt.ac.lk/undergraduate/',
        departments: [
          'Department of Agricultural Engineering and Soil Science',
          'Department of Agricultural Systems',
          'Department of Animal and Food Sciences',
          'Department of Plant Sciences',
        ],
        degrees: [{ title: 'Bachelor of Science Honours in Agriculture', years: 4 }],
        verification: 'modules_pending',
      },
      {
        name: 'Faculty of Applied Sciences',
        sourceUrl: 'https://aps.rjt.ac.lk/undergraduate-degrees/',
        departments: [
          'Department of Biological Sciences',
          'Department of Chemical Sciences',
          'Department of Computing',
          'Department of Health Promotion',
          'Department of Physical Sciences',
        ],
        degrees: [
          { title: 'B.Sc. (General) Degree in Applied Sciences', years: 3 },
          { title: 'B.Sc. (Honours) Degree in Applied Sciences', years: 4 },
          { title: 'B.Sc. (Honours) Degree in Industrial Mathematics', years: 4 },
          { title: 'B.Sc. (Honours) Degree in Applied Biology', years: 4 },
          { title: 'B.Sc. (Honours) Degree in Chemistry', years: 4 },
          { title: 'B.Sc. (General) Degree in Information Technology', years: 3 },
          { title: 'B.Sc. (Honours) Degree in Information Technology', years: 4 },
          { title: 'B.Sc. (General) Degree in Health Promotion', years: 3 },
          { title: 'B.Sc. (Honours) Degree in Health Promotion', years: 4 },
          { title: 'B.Sc. (Joint Major) Degree in Biology & Physics', years: 4 },
          { title: 'B.Sc. (Joint Major) Degree in Chemistry & Physics', years: 4 },
        ],
        verification: 'modules_pending',
        notes: 'The faculty page does not map degrees to departments, so all are faculty-wide.',
      },
      {
        name: 'Faculty of Medicine & Allied Sciences',
        sourceUrl: 'https://fmas.rjt.ac.lk/undergraduate/',
        departments: [
          'Department of Anatomy',
          'Department of Biochemistry',
          'Department of Community Medicine',
          'Department of Family Medicine',
          'Department of Forensic Medicine',
          'Department of Gynaecology and Obstetrics',
          'Department of Medical Education',
          'Department of Medicine',
          'Department of Microbiology',
          'Department of Pathology',
          'Department of Paediatrics',
          'Department of Parasitology',
          'Department of Pharmacology',
          'Department of Physiology',
          'Department of Psychiatry',
          'Department of Surgery',
        ],
        degrees: [
          {
            title: 'Bachelor of Medicine and Bachelor of Surgery (MBBS)',
            years: 5,
            curriculumUrl:
              'https://fmas.rjt.ac.lk/wp-content/uploads/2023/06/MBBSCurriculum20192022.pdf',
          },
        ],
        verification: 'modules_pending',
      },
      {
        name: 'Faculty of Social Sciences & Humanities',
        sourceUrl: 'https://fssh.rjt.ac.lk/index.php/undergraduate-degrees/',
        departments: [
          'Department of Archaeology and Heritage Management',
          'Department of English Language Teaching',
          'Department of Social Sciences',
          'Department of Languages',
          'Department of Humanities',
          'Department of Environmental Management',
          'Department of Economics',
          'Department of Information Technology',
        ],
        degrees: [
          { title: 'Bachelor of Arts Degree', years: 3 },
          {
            title: 'Bachelor of Arts Honours in Archaeology and Heritage Management',
            department: 'Department of Archaeology and Heritage Management',
            years: 4,
          },
          {
            title: 'Bachelor of Arts Honours in Economics',
            department: 'Department of Economics',
            years: 4,
          },
          {
            title: 'Bachelor of Arts Honours in Environmental Management',
            department: 'Department of Environmental Management',
            years: 4,
          },
          {
            title: 'Bachelor of Arts Honours in History',
            department: 'Department of Humanities',
            years: 4,
          },
          {
            title: 'Bachelor of Arts Honours in Mass Communication',
            department: 'Department of Humanities',
            years: 4,
          },
          {
            title: 'Bachelor of Arts Honours in Sinhala',
            department: 'Department of Languages',
            years: 4,
          },
          {
            title: 'Bachelor of Arts Honours in Sociology',
            department: 'Department of Social Sciences',
            years: 4,
          },
        ],
        verification: 'modules_pending',
      },
      {
        name: 'Faculty of Technology',
        sourceUrl: 'https://fot.rjt.ac.lk/undergraduate-degree-programs/',
        departments: [
          'Department of Bioprocess Technology',
          'Department of Electrical and Electronic Technology',
          'Department of Food Technology',
          'Department of Information and Communication Technology',
          'Department of Materials Technology',
        ],
        degrees: [
          {
            title: 'Bachelor of Biosystems Technology Honours in Bioprocess Technology',
            department: 'Department of Bioprocess Technology',
            curriculumUrl: 'https://fot.rjt.ac.lk/bpt-curriculum/',
          },
          {
            title: 'Bachelor of Biosystems Technology Honours in Food Technology',
            department: 'Department of Food Technology',
            curriculumUrl: 'https://fot.rjt.ac.lk/fdt-curriculum/',
          },
          {
            title:
              'Bachelor of Engineering Technology Honours in Electrical and Electronic Technology',
            department: 'Department of Electrical and Electronic Technology',
            curriculumUrl: 'https://fot.rjt.ac.lk/ent-curriculum/',
          },
          {
            title: 'Bachelor of Engineering Technology Honours in Materials Technology',
            department: 'Department of Materials Technology',
            curriculumUrl: 'https://fot.rjt.ac.lk/mtt-curriculum/',
          },
          {
            title: 'Bachelor of Information and Communication Technology Honours',
            department: 'Department of Information and Communication Technology',
            curriculumUrl: 'https://fot.rjt.ac.lk/ict-curriculum/',
          },
        ],
        verification: 'incomplete',
        notes: 'Degree durations are not stated on the official degree page.',
      },
    ],
  },

  // ===========================================================================
  // University of Colombo
  // ===========================================================================
  {
    name: 'University of Colombo',
    website: 'https://cmb.ac.lk/',
    faculties: [
      {
        name: 'Faculty of Arts',
        sourceUrl: 'https://arts.cmb.ac.lk/index.php/special-degree',
        departments: [
          'Department of Buddhist Studies',
          'Department of Communication & Creative Arts',
          'Department of Demography',
          'Department of Economics',
          'Department of English',
          'Department of English Language Teaching',
          'Department of Geography',
          'Department of History',
          'Department of Information Technology',
          'Department of International Relations',
          'Department of Political Science & Public Policy',
          'Department of Sinhala',
          'Department of Sociology',
        ],
        degrees: [{ title: 'Bachelor of Arts (Special) Degree' }],
        verification: 'incomplete',
        notes:
          'Overall BA duration not stated. The university overview says nine departments; the faculty page lists 13.',
      },
      {
        name: 'Faculty of Education',
        sourceUrl: 'https://edu.cmb.ac.lk/index.php/undergraduate',
        departments: [],
        degrees: [
          { title: 'Bachelor of Education (Special) Degree' },
          { title: 'Bachelor of Education Honours in Primary Education', years: 4 },
        ],
        verification: 'incomplete',
        notes: 'Department list not confirmed.',
      },
      {
        name: 'Faculty of Indigenous Medicine',
        sourceUrl: 'https://fim.cmb.ac.lk/undergraduate-studies-2',
        departments: [
          'Department of Ayurveda Medicine and Indigenous Medicine',
          'Department of Ayurveda Surgery, ENT, Ophthalmology and Gynecology, Obstetrics and Pediatrics',
          'Department of Ayurveda Pharmacology, Pharmaceutics and Community Medicine',
          'Department of Basic Principles, Ayurveda Anatomy and Physiology',
          'Department of Unani Pharmacology',
          'Department of Unani Clinical Medicine',
        ],
        degrees: [
          { title: 'Bachelor of Ayurveda Medicine and Surgery (BAMS)', years: 6 },
          { title: 'Bachelor of Unani Medicine and Surgery (BUMS)', years: 6 },
        ],
        verification: 'modules_pending',
        notes: 'Six years = five academic years plus a one-year internship.',
      },
      {
        name: 'Faculty of Law',
        sourceUrl: 'https://law.cmb.ac.lk/academic/ll-b-degree',
        departments: [
          'Department of Commercial Law',
          'Department of Private & Comparative Law',
          'Department of Public & International Law',
        ],
        degrees: [{ title: 'Bachelor of Laws (LL.B.)', years: 4 }],
        verification: 'modules_pending',
      },
      {
        name: 'Faculty of Management & Finance',
        sourceUrl: 'https://mgmt.cmb.ac.lk/3725-2',
        departments: [
          'Department of Accounting',
          'Department of Business Economics',
          'Department of Finance',
          'Department of Human Resources Management',
          'Department of International Business',
          'Department of Management and Organization Studies',
          'Department of Marketing',
          'Department of Hospitality & Leisure Management',
        ],
        degrees: [
          { title: 'BBA in Accounting', department: 'Department of Accounting' },
          { title: 'BBA in Business Economics', department: 'Department of Business Economics' },
          { title: 'BBA in Finance', department: 'Department of Finance' },
          {
            title: 'BBA in Human Resources Management',
            department: 'Department of Human Resources Management',
          },
          {
            title: 'BBA in International Business',
            department: 'Department of International Business',
          },
          {
            title: 'BBA General',
            department: 'Department of Management and Organization Studies',
          },
          { title: 'BBA in Marketing', department: 'Department of Marketing' },
        ],
        verification: 'incomplete',
        notes: 'BBA duration not stated on the official page.',
      },
      {
        name: 'Faculty of Medicine',
        sourceUrl: 'https://med.cmb.ac.lk/mbbs',
        departments: [
          'Department of Allied Health Sciences',
          'Department of Anatomy, Genetics & Biomedical Informatics',
          'Department of Anaesthesiology & Critical Care',
          'Department of Biochemistry & Molecular Biology',
          'Department of Community Medicine',
          'Department of Clinical Medicine',
          'Department of Family Medicine',
          'Department of Forensic Medicine & Toxicology',
          'Department of Medical Education',
          'Department of Medical Humanities',
          'Department of Medical Microbiology & Immunology',
          'Department of Medical Technology',
          'Department of Obstetrics & Gynecology',
          'Department of Paediatrics',
          'Department of Parasitology',
          'Department of Pathology',
          'Department of Pharmacology',
          'Department of Physiology',
          'Department of Psychiatry',
          'Department of Surgery',
        ],
        degrees: [
          { title: 'Bachelor of Medicine, Bachelor of Surgery (MBBS)', years: 5 },
          { title: 'Bachelor of Science in Physiotherapy' },
        ],
        verification: 'incomplete',
        notes: 'Physiotherapy department and duration not confirmed.',
      },
      {
        name: 'Faculty of Nursing',
        sourceUrl: 'https://nursing.cmb.ac.lk/what-the-faculty-offers',
        departments: [
          'Department of Basic Science and Social Science',
          'Department of Fundamental Nursing',
          'Department of Clinical Nursing',
        ],
        degrees: [{ title: 'Bachelor of Science in Nursing (B.ScN)', years: 4 }],
        verification: 'modules_pending',
      },
      {
        name: 'Faculty of Science',
        sourceUrl: 'https://science.cmb.ac.lk/undergraduate-programmes/internal-bsc-programmes/',
        departments: [
          'Department of Chemistry',
          'Department of Mathematics',
          'Department of Nuclear Science',
          'Department of Physics',
          'Department of Plant Sciences',
          'Department of Statistics',
          'Department of Zoology and Environment Sciences',
        ],
        degrees: [
          { title: 'Bachelor of Science (General) Degree', years: 3 },
          { title: 'BSc Honours in Physics', department: 'Department of Physics', years: 4 },
          { title: 'BSc Honours in Data Science', years: 4 },
          { title: 'BSc Honours in Medical Imaging Technology', years: 4 },
        ],
        verification: 'incomplete',
        notes:
          'Only the honours titles named on the page are listed; the full honours list is on the source page.',
      },
      {
        name: 'Faculty of Technology',
        sourceUrl: 'https://tech.cmb.ac.lk/academic/ug/bict_honours',
        departments: [
          'Department of Agricultural Technology',
          'Department of Environmental Technology',
          'Department of Instrumentation and Automation Technology',
          'Department of Information and Communication Technology',
        ],
        degrees: [
          {
            title: 'Bachelor of Information and Communication Technology Honours',
            department: 'Department of Information and Communication Technology',
            curriculumUrl: 'https://tech.cmb.ac.lk/academic/ug/bict_honours',
          },
          { title: 'Bachelor of Biosystems Technology Honours in Agriculture' },
          { title: 'Bachelor of Biosystems Technology Honours in Environmental Technology' },
          { title: 'Bachelor of Engineering Technology Honours in Instrumentation and Automation' },
        ],
        verification: 'incomplete',
        notes: 'Durations and the departments of the BBST/BET programmes are not stated.',
      },
      {
        name: 'University of Colombo School of Computing (UCSC)',
        sourceUrl: 'https://ucsc.cmb.ac.lk/ug-computer-science',
        departments: [
          'Department of Computation and Intelligent Systems',
          'Department of Information Systems Engineering',
          'Department of Communication and Media Technologies',
        ],
        degrees: [
          { title: 'Bachelor of Science in Computer Science' },
          { title: 'Bachelor of Science in Information Systems' },
        ],
        verification: 'incomplete',
        notes: 'BSc CS is 3 years (4 with Honours); BSc IS duration not confirmed.',
      },
      {
        name: 'Sri Palee Campus',
        sourceUrl: 'https://spc.cmb.ac.lk/index.php/undergraduate-programs',
        departments: [
          'Department of Mass Media',
          'Department of Performing Arts',
          'Department of Computer Studies',
          'Department of Languages',
        ],
        degrees: [
          { title: 'Bachelor of Arts (Special) in Mass Media' },
          { title: 'Bachelor of Arts (Special) in Performing Arts' },
        ],
        verification: 'incomplete',
        notes: 'Durations and department mapping not stated.',
      },
    ],
  },

  // ===========================================================================
  // University of Peradeniya
  // ===========================================================================
  {
    name: 'University of Peradeniya',
    website: 'https://www.pdn.ac.lk/',
    faculties: [
      {
        name: 'Faculty of Agriculture',
        sourceUrl: 'https://agri.pdn.ac.lk/undergraduate-programme',
        departments: [
          'Department of Agricultural Biology',
          'Department of Agricultural Economics & Business Management',
          'Department of Agricultural Engineering',
          'Department of Agricultural Extension',
          'Department of Animal Science',
          'Department of Crop Science',
          'Department of Food Science & Technology',
          'Department of Soil Science',
        ],
        degrees: [
          {
            title: 'B.Sc. Degree in Agricultural Technology and Management',
            years: 4,
            curriculumUrl: 'https://agri.pdn.ac.lk/undergraduate-programme',
          },
          {
            title: 'B.Sc. Degree in Animal Science and Fisheries',
            years: 4,
            curriculumUrl: 'https://agri.pdn.ac.lk/undergraduate-programme',
          },
          {
            title: 'B.Sc. Degree in Food Science and Technology',
            years: 4,
            curriculumUrl: 'https://agri.pdn.ac.lk/undergraduate-programme',
          },
        ],
        verification: 'modules_pending',
      },
      {
        name: 'Faculty of Allied Health Sciences',
        sourceUrl: 'https://ahs.pdn.ac.lk/',
        departments: [
          'Department of Basic Sciences',
          'Department of Medical Laboratory Science',
          'Department of Nursing',
          'Department of Pharmacy',
          'Department of Physiotherapy',
          'Department of Radiography/Radiotherapy',
        ],
        degrees: [
          {
            title: 'B.Sc. in Medical Laboratory Science',
            department: 'Department of Medical Laboratory Science',
            years: 4,
          },
          { title: 'B.Sc. in Nursing', department: 'Department of Nursing', years: 4 },
          { title: 'B.Sc. in Pharmacy', department: 'Department of Pharmacy', years: 4 },
          { title: 'B.Sc. in Physiotherapy', department: 'Department of Physiotherapy', years: 4 },
          {
            title: 'B.Sc. in Radiography/Radiotherapy',
            department: 'Department of Radiography/Radiotherapy',
            years: 4,
          },
        ],
        verification: 'incomplete',
        notes: 'Exact degree titles come from the faculty homepage text, not a programme page.',
      },
      {
        name: 'Faculty of Arts',
        sourceUrl: 'https://arts.pdn.ac.lk/academic/under_pro.php',
        departments: [
          'Department of Archaeology',
          'Department of Arabic and Islamic Civilization',
          'Department of Classical Languages',
          'Department of Economics and Statistics',
          'Department of Education',
          'Department of English',
          'Department of Fine Arts',
          'Department of Geography',
          'Department of History',
          'Department of Information Technology',
          'Department of Law',
          'Department of Pali & Buddhist Studies',
          'Department of Philosophy',
          'Department of Psychology',
          'Department of Political Science',
          'Department of Sinhalese',
          'Department of Sociology',
          'Department of Tamil',
          'Department of English Language Teaching',
        ],
        degrees: [
          { title: 'Bachelor of Arts (General)', years: 3 },
          { title: 'Bachelor of Arts (Special)', years: 4 },
          { title: 'Bachelor of Commerce (B.Com)' },
          { title: 'Bachelor of Laws (LLB)', department: 'Department of Law' },
          { title: 'BSc in Geographical Information Science' },
          { title: 'Bachelor of Social Work (Hons)' },
        ],
        verification: 'incomplete',
        notes: 'Durations of B.Com, LLB, BSc GIS and BSW not stated.',
      },
      {
        name: 'Faculty of Dental Sciences',
        sourceUrl: 'https://dental.pdn.ac.lk/',
        departments: [
          'Department of Basic Sciences',
          'Department of Community Dental Health',
          'Department of Oral Medicine and Periodontology',
          'Department of Oral and Maxillofacial Surgery',
          'Department of Oral Pathology',
          'Department of Prosthetic Dentistry',
          'Department of Restorative Dentistry',
          'Department of Comprehensive Oral Health Care',
        ],
        degrees: [],
        verification: 'incomplete',
        notes: 'A 5-year dentistry programme is described, but its exact degree title is not stated.',
      },
      {
        name: 'Faculty of Engineering',
        sourceUrl: 'https://eng.pdn.ac.lk/academic/undergraduate-programme/',
        departments: [
          'Department of Chemical & Process Engineering',
          'Department of Civil Engineering',
          'Department of Computer Engineering',
          'Department of Electrical & Electronic Engineering',
          'Department of Engineering Mathematics',
          'Department of Mechanical Engineering',
          'Department of Manufacturing & Industrial Engineering',
          'Department of Engineering Management',
        ],
        degrees: [
          { title: 'Bachelor of the Science of Engineering Honours', years: 4 },
          {
            title:
              'Bachelor of the Science of Engineering Honours in Electronic and Intelligent Systems Engineering',
            years: 4,
          },
        ],
        verification: 'modules_pending',
      },
      {
        name: 'Faculty of Management',
        sourceUrl: 'https://mgt.pdn.ac.lk/',
        departments: [
          'Department of Business Finance',
          'Department of Human Resource Management',
          'Department of Management Studies',
          'Department of Marketing Management',
          'Department of Operations Management',
        ],
        degrees: [],
        verification: 'incomplete',
        notes: 'Degree programmes not confirmed (undergraduate page not reachable).',
      },
      {
        name: 'Faculty of Medicine',
        sourceUrl: 'https://med.pdn.ac.lk/curriculum/introduction.html',
        departments: [
          'Department of Anaesthesiology & Critical Care',
          'Department of Anatomy',
          'Department of Biochemistry',
          'Department of Community Medicine',
          'Department of Family Medicine',
          'Department of Forensic Medicine',
          'Department of Medical Education',
          'Department of Medicine',
          'Department of Microbiology',
          'Department of Obstetrics & Gynaecology',
          'Department of Paediatrics',
          'Department of Parasitology',
          'Department of Pathology',
          'Department of Pharmacology',
          'Department of Physiology',
          'Department of Psychiatry',
          'Department of Radiology',
          'Department of Surgery',
        ],
        degrees: [{ title: 'Bachelor of Medicine, Bachelor of Surgery (MBBS)', years: 5 }],
        verification: 'modules_pending',
      },
      {
        name: 'Faculty of Science',
        sourceUrl: 'https://sci.pdn.ac.lk/undergraduate-programmes.php',
        departments: [
          'Department of Botany',
          'Department of Chemistry',
          'Department of Environmental and Industrial Sciences',
          'Department of Geology',
          'Department of Mathematics',
          'Department of Molecular Biology & Biotechnology',
          'Department of Physics',
          'Department of Statistics & Computer Science',
          'Department of Zoology',
        ],
        degrees: [
          { title: 'Bachelor of Science', years: 3 },
          { title: 'Bachelor of Science Honours', years: 4 },
          { title: 'Bachelor of Science Honours in Statistics and Operations Research', years: 4 },
          { title: 'Bachelor of Science Honours in Applied Sciences', years: 4 },
        ],
        verification: 'modules_pending',
      },
      {
        name: 'Faculty of Veterinary Medicine & Animal Science',
        sourceUrl: 'https://vet.pdn.ac.lk/',
        departments: [
          'Department of Basic Veterinary Sciences',
          'Department of Veterinary Pathobiology',
          'Department of Veterinary Public Health and Pharmacology',
          'Department of Veterinary Clinical Sciences',
          'Department of Farm Animal Production and Health',
        ],
        degrees: [],
        verification: 'incomplete',
        notes: 'Undergraduate degree title and duration not stated on the faculty homepage.',
      },
    ],
  },

  // ===========================================================================
  // University of Sri Jayewardenepura
  // ===========================================================================
  {
    name: 'University of Sri Jayewardenepura',
    website: 'https://www.sjp.ac.lk/',
    faculties: [
      {
        name: 'Faculty of Allied Health Sciences',
        sourceUrl: 'http://health.sjp.ac.lk/',
        departments: [
          'Department of Nursing and Midwifery',
          'Department of Pharmacy and Pharmaceutical Sciences',
          'Department of Medical Laboratory Sciences',
          'Department of Basic Sciences',
          'Department of Optometry',
        ],
        degrees: [
          { title: 'B.Sc. (Hons) Nursing and Midwifery' },
          { title: 'Bachelor of Pharmacy (Hons)' },
          { title: 'B.Sc. (Hons) Medical Laboratory Sciences' },
          { title: 'B.Sc. (Hons) Optometry' },
        ],
        verification: 'incomplete',
        notes: 'Durations not stated on the faculty or central pages.',
      },
      {
        name: 'Faculty of Applied Sciences',
        sourceUrl: 'http://science.sjp.ac.lk/undergraduate-courses/',
        departments: [
          'Department of Botany',
          'Department of Chemistry',
          'Department of Computer Science',
          'Department of Forestry and Environmental Sciences',
          'Department of Food Science and Technology',
          'Department of Mathematics',
          'Department of Physics',
          'Department of Polymer Science',
          'Department of Sports Science',
          'Department of Statistics',
          'Department of Zoology',
          'Genetics and Molecular Biology Unit',
        ],
        degrees: [
          { title: 'Bachelor of Science (General)', years: 3 },
          { title: 'Bachelor of Science in ICT', years: 3 },
          { title: 'Bachelor of Science Honours in Chemistry', years: 4 },
          { title: 'Bachelor of Science Honours in Plant Biotechnology', years: 4 },
          { title: 'Bachelor of Science Honours in Microbiology', years: 4 },
          { title: 'Bachelor of Science Honours in Plant Biology', years: 4 },
          { title: 'Bachelor of Science Honours in Zoology', years: 4 },
          { title: 'Bachelor of Science Honours in Aquatic Resource Management', years: 4 },
          { title: 'Bachelor of Science Honours in Environmental Management & Forestry', years: 4 },
          { title: 'Bachelor of Science Honours in Mathematics', years: 4 },
          { title: 'Bachelor of Science Honours in Applied Mathematics', years: 4 },
          { title: 'Bachelor of Science Honours in Physics', years: 4 },
          { title: 'Bachelor of Science Honours in Statistics', years: 4 },
          { title: 'Bachelor of Science Honours in Computer Science', years: 4 },
          { title: 'Bachelor of Science Honours in Biology', years: 4 },
          { title: 'Bachelor of Science Honours in Industrial Chemistry', years: 4 },
          { title: 'Bachelor of Science Honours in Polymer Science and Technology', years: 4 },
          { title: 'Bachelor of Science Honours in Genetics and Molecular Biology', years: 4 },
          { title: 'Bachelor of Science Honours in Food Science and Technology', years: 4 },
          { title: 'Bachelor of Science Honours in Sport Science and Management', years: 4 },
          {
            title: 'Bachelor of Science Honours in Polymer Science and Industrial Management',
            years: 4,
          },
          { title: 'Bachelor of Science Honours in Applied Sciences', years: 4 },
        ],
        verification: 'modules_pending',
        notes: 'The page does not map degrees to departments, so all are faculty-wide.',
      },
      {
        name: 'Faculty of Computing',
        sourceUrl: 'https://computing.sjp.ac.lk/',
        departments: [
          'Department of Information Systems Engineering and Informatics',
          'Department of Knowledge Engineering and Communication',
          'Department of Scientific Computing',
        ],
        degrees: [
          { title: 'Bachelor of Computing Honours in Computer Science', years: 4 },
          { title: 'Bachelor of Computing Honours in Software Engineering', years: 4 },
          { title: 'Bachelor of Computing Honours in Information Systems', years: 4 },
        ],
        verification: 'modules_pending',
      },
      {
        name: 'Faculty of Dental Sciences',
        sourceUrl: 'https://dental.sjp.ac.lk/study-programme/',
        departments: [
          'Department of Basic Sciences',
          'Department of Community Dental Health',
          'Department of Comprehensive & Geriatric Dentistry',
          'Department of Oral Medicine & Periodontology',
          'Department of Oral Pathology',
          'Department of Oral Surgery',
          'Department of Paraclinical Sciences',
          'Department of Prosthodontics',
          'Department of Restorative Dentistry',
        ],
        degrees: [{ title: 'Bachelor of Dental Surgery (BDS)', years: 5 }],
        verification: 'modules_pending',
      },
      {
        name: 'Faculty of Engineering',
        sourceUrl: 'https://www.sjp.ac.lk/undergraduate-courses/',
        departments: [
          'Department of Civil Engineering',
          'Department of Computer Engineering',
          'Department of Electrical and Electronic Engineering',
          'Department of Mechanical Engineering',
          'Department of Interdisciplinary Studies',
        ],
        degrees: [
          {
            title: 'Bachelor of the Science of Engineering (Civil Engineering)',
            department: 'Department of Civil Engineering',
            years: 4,
          },
          {
            title: 'Bachelor of the Science of Engineering (Computer Engineering)',
            department: 'Department of Computer Engineering',
            years: 4,
          },
          {
            title: 'Bachelor of the Science of Engineering (Electrical and Electronic Engineering)',
            department: 'Department of Electrical and Electronic Engineering',
            years: 4,
          },
          {
            title: 'Bachelor of the Science of Engineering (Mechanical Engineering)',
            department: 'Department of Mechanical Engineering',
            years: 4,
          },
        ],
        verification: 'modules_pending',
      },
      {
        name: 'Faculty of Humanities and Social Sciences',
        sourceUrl: 'http://fhss.sjp.ac.lk/',
        departments: [
          'Department of Anthropology',
          'Department of Criminology and Criminal Justice',
          'Department of Economics',
          'Department of English and Linguistics',
          'Department of English Language Teaching',
          'Department of Geography',
          'Department of History and Archaeology',
          'Department of Information & Communication Technology',
          'Department of Languages, Cultural Studies and Performing Arts',
          'Department of Music and Creative Technology',
          'Department of Pali and Buddhist Studies',
          'Department of Philosophy and Psychology',
          'Department of Political Science',
          'Department of Sinhala and Mass Communication',
          'Department of Social Statistics',
          'Department of Sociology',
        ],
        degrees: [],
        verification: 'incomplete',
        notes: 'Degree titles not confirmed (the faculty first-degree page returned 404).',
      },
      {
        name: 'Faculty of Management Studies and Commerce',
        sourceUrl: 'http://mgt.sjp.ac.lk/',
        departments: [
          'Department of Accounting',
          'Department of Business Administration',
          'Department of Business Economics',
          'Department of Commerce',
          'Department of Decision Sciences',
          'Department of Entrepreneurship',
          'Department of Estate Management and Valuation',
          'Department of Finance',
          'Department of Human Resource Management',
          'Department of Information Technology',
          'Department of Marketing Management',
          'Department of Public Administration',
        ],
        degrees: [
          { title: 'B.Com. (Special)', department: 'Department of Commerce', years: 4 },
          {
            title: 'B.Sc. Marketing Management (Special)',
            department: 'Department of Marketing Management',
            years: 4,
          },
          { title: 'B.Sc. Accounting (Special)', department: 'Department of Accounting' },
          {
            title: 'B.Sc. Estate Management & Valuation (Special)',
            department: 'Department of Estate Management and Valuation',
            years: 4,
          },
          {
            title: 'B.Sc. Human Resource Management (Special)',
            department: 'Department of Human Resource Management',
            years: 4,
          },
          { title: 'B.Sc. Finance (Special)', department: 'Department of Finance', years: 4 },
          {
            title: 'B.Sc. Operations and Technology Management (Special)',
            department: 'Department of Decision Sciences',
            years: 4,
          },
          {
            title: 'B.Sc. Public Management (Special)',
            department: 'Department of Public Administration',
            years: 4,
          },
          {
            title: 'B.Sc. Entrepreneurship (Special)',
            department: 'Department of Entrepreneurship',
            years: 4,
          },
          {
            title: 'B.Sc. Business Information Systems (Special)',
            department: 'Department of Information Technology',
            years: 4,
          },
          {
            title: 'B.Sc. Business Administration (Business Economics) (Special)',
            department: 'Department of Business Economics',
            years: 4,
          },
          {
            title: 'B.Sc. Business Administration (Special)',
            department: 'Department of Business Administration',
            years: 4,
          },
        ],
        verification: 'modules_pending',
        notes:
          'Department mapping follows the degree names on the faculty site. B.Sc. Accounting duration not stated.',
      },
      {
        name: 'Faculty of Medical Sciences',
        sourceUrl: 'http://medical.sjp.ac.lk/',
        departments: [],
        degrees: [
          { title: 'Bachelor of Medicine, Bachelor of Surgery (MBBS)', years: 5 },
          { title: 'B.Sc. in Human Biology', years: 3 },
        ],
        verification: 'incomplete',
        notes: 'Department list not confirmed.',
      },
      {
        name: 'Faculty of Technology',
        sourceUrl: 'https://tech.sjp.ac.lk/',
        departments: [
          'Department of Biosystems Technology',
          'Department of Information & Communication Technology',
          'Department of Civil and Environmental Technology',
          'Department of Materials and Mechanical Technology',
          'Department of Science for Technology',
        ],
        degrees: [
          { title: 'Bachelor of Biosystems Technology Honours', years: 4 },
          { title: 'Bachelor of Engineering Technology Honours', years: 4 },
          { title: 'Bachelor of Information and Communication Technology Honours', years: 4 },
        ],
        verification: 'modules_pending',
      },
      {
        name: 'Faculty of Urban and Aquatic Bioresources',
        sourceUrl: 'https://fuab.sjp.ac.lk/',
        departments: [
          'Department of Urban Bioresources',
          'Department of Aquatic Bioresources',
          'Department of Multidisciplinary Studies',
        ],
        degrees: [
          {
            title: 'Bachelor of Science in Aquatic Bioresources',
            department: 'Department of Aquatic Bioresources',
            years: 3,
          },
          {
            title: 'Bachelor of Science (Honours) in Aquatic Bioresources',
            department: 'Department of Aquatic Bioresources',
            years: 4,
          },
          {
            title: 'Bachelor of Science in Urban Bioresources',
            department: 'Department of Urban Bioresources',
            years: 3,
          },
          {
            title: 'Bachelor of Science (Honours) in Urban Bioresources',
            department: 'Department of Urban Bioresources',
            years: 4,
          },
        ],
        verification: 'modules_pending',
      },
    ],
  },

  // ===========================================================================
  // University of Kelaniya
  // ===========================================================================
  {
    name: 'University of Kelaniya',
    website: 'https://www.kln.ac.lk/',
    faculties: [
      {
        name: 'Faculty of Commerce & Management Studies',
        sourceUrl: 'https://fcms.kln.ac.lk/',
        departments: [
          'Department of Accountancy',
          'Department of Commerce and Financial Management',
          'Department of Finance',
          'Department of Human Resources Management',
          'Department of Marketing Management',
        ],
        degrees: [],
        verification: 'incomplete',
        notes: 'Degree programmes not confirmed (programme page returned navigation only).',
      },
      {
        name: 'Faculty of Computing and Technology',
        sourceUrl: 'https://fct.kln.ac.lk/',
        departments: [
          'Department of Applied Computing',
          'Department of Software Engineering',
          'Department of Computer Systems Engineering',
        ],
        degrees: [
          { title: 'Computer Science' },
          { title: 'Communication Technology' },
          { title: 'Engineering Technology' },
          { title: 'Biosystems Technology' },
        ],
        verification: 'incomplete',
        notes:
          'Programme names are from the faculty site menu; full degree titles, departments and durations not confirmed.',
      },
      {
        name: 'Faculty of Humanities',
        sourceUrl: 'http://fhu.kln.ac.lk/',
        departments: [
          'Department of Drama, Cinema, and Television',
          'Department of English',
          'Department of English Language Teaching',
          'Department of Fine Arts',
          'Department of Hindi Studies',
          'Department of Linguistics',
          'Department of Modern Languages',
          'Department of Pāli and Buddhist Studies',
          'Department of Sanskrit and Eastern Studies',
          'Department of Sinhala',
          'Department of Western Classical Culture & Christian Culture',
        ],
        degrees: [],
        verification: 'incomplete',
        notes: 'Degree programmes not confirmed (programme page returned navigation only).',
      },
      {
        name: 'Faculty of Medicine',
        sourceUrl: 'https://fom.kln.ac.lk/',
        departments: [],
        degrees: [
          { title: 'MBBS Degree' },
          { title: 'BSc (SHS) Degree' },
          { title: 'BSc (OT) Degree' },
        ],
        verification: 'incomplete',
        notes: 'Department list and durations not confirmed.',
      },
      {
        name: 'Faculty of Science',
        sourceUrl: 'https://fos.kln.ac.lk/',
        departments: [],
        degrees: [],
        verification: 'incomplete',
        notes: 'Departments and degree programmes not confirmed.',
      },
      {
        name: 'Faculty of Social Sciences',
        sourceUrl: 'http://fss.kln.ac.lk/',
        departments: [
          'Department of Archaeology',
          'Department of Economics',
          'Department of Geography',
          'Department of History',
          'Department of Information Technology',
          'Department of International Studies',
          'Department of Mass Communication',
          'Department of Library and Information Science',
          'Department of Philosophy',
          'Department of Political Science',
          'Department of Sociology',
          'Department of Social Statistics',
          'Department of Sport Science and Physical Education',
        ],
        degrees: [],
        verification: 'incomplete',
        notes: 'Degree programmes not confirmed (programme page returned navigation only).',
      },
    ],
  },

  // ===========================================================================
  // University of Moratuwa
  // ===========================================================================
  {
    name: 'University of Moratuwa',
    website: 'https://uom.lk/',
    faculties: [
      {
        name: 'Faculty of Architecture',
        sourceUrl: 'https://uom.lk/foa',
        departments: [
          'Department of Architecture',
          'Department of Building Economics',
          'Department of Town & Country Planning',
          'Department of Integrated Design',
          'Department of Facilities Management',
        ],
        degrees: [
          { title: 'Bachelor of Architecture Honours', department: 'Department of Architecture' },
          {
            title: 'Bachelor of Landscape Architecture Honours',
            department: 'Department of Architecture',
          },
          { title: 'Bachelor of Design Honours', department: 'Department of Integrated Design' },
          {
            title: 'Bachelor of Science Honours in Quantity Surveying',
            department: 'Department of Building Economics',
          },
          {
            title: 'Bachelor of Science Honours in Facilities Management',
            department: 'Department of Facilities Management',
          },
          {
            title: 'Bachelor of Science Honours in Urban Informatics and Planning',
            department: 'Department of Town & Country Planning',
          },
        ],
        verification: 'incomplete',
        notes:
          'Durations not stated. The university undergraduate page calls the planning degree "B.Sc. Honours in Town & Country Planning".',
      },
      {
        name: 'Faculty of Business',
        sourceUrl: 'https://uom.lk/business',
        departments: [
          'Department of Industrial Management',
          'Department of Management of Technology',
          'Department of Decision Science',
        ],
        degrees: [
          { title: 'Bachelor of Business Science Honours in Business Analytics' },
          { title: 'Bachelor of Business Science Honours in Financial Service Management' },
          { title: 'Bachelor of Business Science Honours in Business Process Management' },
        ],
        verification: 'incomplete',
        notes: 'Durations not stated.',
      },
      {
        name: 'Faculty of Engineering',
        sourceUrl: 'https://uom.lk/efac',
        departments: [
          'Department of Chemical & Process Engineering',
          'Department of Civil Engineering',
          'Department of Computer Science & Engineering',
          'Department of Earth Resources Engineering',
          'Department of Electrical Engineering',
          'Department of Electronic & Telecommunication Engineering',
          'Department of Materials Science & Engineering',
          'Department of Mathematics',
          'Department of Mechanical Engineering',
          'Department of Textile & Apparel Engineering',
          'Department of Transport Management and Logistics Engineering',
          'Department of Languages',
        ],
        degrees: [
          {
            title: 'B.Sc. Eng. Honours in Chemical & Process Engineering',
            department: 'Department of Chemical & Process Engineering',
          },
          {
            title: 'B.Sc. Eng. Honours in Civil Engineering',
            department: 'Department of Civil Engineering',
          },
          {
            title: 'B.Sc. Eng. Honours in Computer Science & Engineering',
            department: 'Department of Computer Science & Engineering',
          },
          {
            title: 'B.Sc. Eng. Honours in Earth Resources Engineering',
            department: 'Department of Earth Resources Engineering',
          },
          {
            title: 'B.Sc. Eng. Honours in Electrical Engineering',
            department: 'Department of Electrical Engineering',
          },
          {
            title: 'B.Sc. Eng. Honours in Electronic & Telecommunication Engineering',
            department: 'Department of Electronic & Telecommunication Engineering',
          },
          { title: 'B.Sc. Eng. Honours in Biomedical Engineering' },
          {
            title: 'B.Sc. Eng. Honours in Materials Science & Engineering',
            department: 'Department of Materials Science & Engineering',
          },
          {
            title: 'B.Sc. Eng. Honours in Mechanical Engineering',
            department: 'Department of Mechanical Engineering',
          },
          {
            title: 'B.Sc. Eng. Honours in Textile & Apparel Engineering',
            department: 'Department of Textile & Apparel Engineering',
          },
          {
            title: 'B.Sc. Eng. Honours in Transport Management & Logistics Engineering',
            department: 'Department of Transport Management and Logistics Engineering',
          },
          {
            title: 'Bachelor of Design Honours in Fashion Design & Product Development',
            department: 'Department of Textile & Apparel Engineering',
          },
          {
            title: 'Bachelor of Science Honours in Transport and Logistics Management',
            department: 'Department of Transport Management and Logistics Engineering',
          },
        ],
        verification: 'incomplete',
        notes:
          'Durations not stated. Biomedical Engineering appears on the university degree list but not on the faculty page.',
      },
      {
        name: 'Faculty of Information Technology',
        sourceUrl: 'https://uom.lk/itfac',
        departments: [
          'Department of Information Technology',
          'Department of Interdisciplinary Studies',
          'Department of Computational Mathematics',
        ],
        degrees: [
          { title: 'Bachelor of Science Honours in Information Technology' },
          { title: 'Bachelor of Science Honours in Information Technology & Management' },
          { title: 'Bachelor of Science Honours in Artificial Intelligence' },
        ],
        verification: 'incomplete',
        notes: 'Durations and offering departments not stated.',
      },
      {
        name: 'Faculty of Medicine',
        sourceUrl: 'https://uom.lk/medicine',
        departments: [
          'Department of Anatomy',
          'Department of Biochemistry',
          'Department of Physiology',
          'Department of Pharmacology',
          'Department of Microbiology and Parasitology',
          'Department of Public Health and Family Medicine',
          'Department of Pathology and Forensic Medicine',
          'Department of Medicine & Mental Health',
          'Department of Surgery and Anaesthesia',
          'Department of Obstetrics and Gynecology',
          'Department of Pediatrics and Neonatology',
          'Department of Medical Education',
          'Department of Medical Technology',
        ],
        degrees: [{ title: 'Bachelor of Medicine and Bachelor of Surgery (MBBS)' }],
        verification: 'incomplete',
        notes: 'Duration not stated on the pages read.',
      },
    ],
  },

  // ===========================================================================
  // University of Jaffna
  // ===========================================================================
  {
    name: 'University of Jaffna',
    website: 'https://www.jfn.ac.lk/',
    faculties: [
      {
        name: 'Faculty of Agriculture',
        sourceUrl: 'https://www.agri.jfn.ac.lk',
        departments: [
          'Department of Agronomy',
          'Department of Animal Science',
          'Department of Agricultural Biology',
          'Department of Agricultural Chemistry',
          'Department of Agricultural Economics',
          'Department of Agricultural Engineering',
        ],
        degrees: [{ title: 'Bachelor of Science in Agriculture' }],
        verification: 'incomplete',
        notes: 'Duration not stated.',
      },
      {
        name: 'Faculty of Allied Health Sciences',
        sourceUrl: 'https://www.ahs.jfn.ac.lk/',
        departments: [
          'Department of Human Biological Sciences',
          'Department of Medical Laboratory Sciences',
          'Department of Nursing',
          'Department of Pharmacy',
          'Sports Science Unit',
        ],
        degrees: [
          {
            title: 'Bachelor of Science in Medical Laboratory Sciences',
            department: 'Department of Medical Laboratory Sciences',
          },
          { title: 'Bachelor of Science in Nursing', department: 'Department of Nursing' },
          { title: 'Bachelor of Pharmacy', department: 'Department of Pharmacy' },
          { title: 'Bachelor of Science in Sports Science', department: 'Sports Science Unit' },
        ],
        verification: 'incomplete',
        notes: 'Durations not stated.',
      },
      {
        name: 'Faculty of Arts',
        sourceUrl: 'http://www.arts.jfn.ac.lk',
        departments: [
          'Department of Christian & Islamic Civilization',
          'Department of Economics',
          'Department of Education',
          'Department of English Language Teaching',
          'Department of Fine Arts',
          'Department of Geography',
          'Department of History',
          'Department of Information Technology',
          'Department of Law',
          'Department of Linguistics & English',
          'Department of Media Studies',
          'Department of Philosophy',
          'Department of Political Science',
          'Department of Sociology',
          'Department of Tamil',
          'Department of Translation Studies',
        ],
        degrees: [
          { title: 'Bachelor of Arts (General)' },
          { title: 'Bachelor of Arts (Special)' },
          { title: 'Bachelor of Fine Arts (Art & Design)', department: 'Department of Fine Arts' },
          { title: 'Bachelor of Laws', department: 'Department of Law' },
        ],
        verification: 'incomplete',
        notes: 'Durations not stated.',
      },
      {
        name: 'Faculty of Engineering',
        sourceUrl: 'http://www.eng.jfn.ac.lk',
        departments: [
          'Department of Civil Engineering',
          'Department of Computer Engineering',
          'Department of Electrical and Electronic Engineering',
          'Department of Interdisciplinary Studies',
          'Department of Mechanical Engineering',
        ],
        degrees: [],
        verification: 'incomplete',
        notes: 'Exact degree title not stated on the pages read.',
      },
      {
        name: 'Faculty of Hindu Studies',
        sourceUrl: 'http://www.hindu.jfn.ac.lk/',
        departments: [
          'Department of Hindu Civilization',
          'Department of Saiva Siddhanta',
          'Department of Sanskrit',
        ],
        degrees: [],
        verification: 'incomplete',
        notes: 'BA General and Honours programmes are mentioned without exact titles.',
      },
      {
        name: 'Faculty of Management Studies and Commerce',
        sourceUrl: 'http://www.maco.jfn.ac.lk',
        departments: [
          'Department of Accounting',
          'Department of Commerce',
          'Department of Financial Management',
          'Department of Human Resource Management',
          'Department of Marketing',
        ],
        degrees: [
          { title: 'Bachelor of Business Administration (BBA)' },
          { title: 'Bachelor of Commerce Honours (BCom Hons)' },
        ],
        verification: 'incomplete',
        notes: 'Durations not stated.',
      },
      {
        name: 'Faculty of Medicine',
        sourceUrl: 'http://www.med.jfn.ac.lk/',
        departments: [
          'Department of Anatomy',
          'Department of Biochemistry',
          'Department of Community and Family Medicine',
          'Department of Forensic Medicine',
          'Department of Medicine',
          'Department of Microbiology',
          'Department of Obstetrics & Gynaecology',
          'Department of Paediatrics',
          'Department of Parasitology',
          'Department of Pathology',
          'Department of Pharmacology',
          'Department of Physiology',
          'Department of Surgery',
          'Department of Psychiatry',
        ],
        degrees: [
          { title: 'Bachelor of Medicine and Bachelor of Surgery (MBBS)', years: 5 },
          { title: 'Bachelor of Medical Science (B.Med.Sc)' },
        ],
        verification: 'incomplete',
        notes: 'B.Med.Sc duration not stated.',
      },
      {
        name: 'Faculty of Science',
        sourceUrl: 'https://sci.jfn.ac.lk/general-degree/',
        departments: [
          'Department of Botany',
          'Department of Chemistry',
          'Department of Computer Science',
          'Department of Fisheries',
          'Department of Mathematics & Statistics',
          'Department of Physics',
          'Department of Zoology',
        ],
        degrees: [
          { title: 'Bachelor of Science (General)', years: 3 },
          { title: 'Bachelor of Science (Special)' },
          {
            title: 'Bachelor of Science in Computer Science',
            department: 'Department of Computer Science',
            years: 3,
          },
        ],
        verification: 'incomplete',
        notes: 'BSc (Special) duration not stated.',
      },
      {
        name: 'Faculty of Siddha Medicine',
        sourceUrl: 'http://www.siddha.jfn.ac.lk/',
        departments: [
          'Department of Moolathathuvam',
          'Department of Manitha Uyiriyal',
          'Department of Gunapadam',
          'Department of Samooganala Maruthuvam',
          'Department of Nanjiyal & Paramparai Maruthuvam',
          'Department of Sirorogam & Aruvai Maruthuvam',
          'Department of Noi Naadal Chikitchai',
          'Department of Kuzhanthai & Mahalir Maruthuvam',
        ],
        degrees: [{ title: 'Bachelor of Siddha Medicine and Surgery (BSMS)' }],
        verification: 'incomplete',
        notes: 'Duration not stated.',
      },
      {
        name: 'Faculty of Technology',
        sourceUrl: 'http://www.tech.jfn.ac.lk',
        departments: [
          'Department of Engineering Technology',
          'Department of Biosystems Technology',
          'Department of Interdisciplinary Studies',
        ],
        degrees: [{ title: 'Bachelor of Technology Honours Degree', years: 4 }],
        verification: 'modules_pending',
      },
      {
        name: 'Sir Ponnambalam Ramanathan Faculty of Performing and Visual Arts',
        sourceUrl: 'https://rafa.jfn.ac.lk/',
        departments: [
          'Department of Music',
          'Department of Instrumental Music',
          'Department of Dance',
          'Department of Painting',
          'Department of Sculpture',
          'Department of Drama & Theatre Arts',
        ],
        degrees: [
          { title: 'B.F.A. (Bharathanatyam)' },
          { title: 'B.F.A. (Vocal / Pannisai)' },
          { title: 'B.F.A. (Painting)' },
          { title: 'B.F.A. (Sculpture)' },
        ],
        verification: 'incomplete',
        notes: 'Durations and department mapping not stated.',
      },
    ],
  },

  // ===========================================================================
  // University of Ruhuna
  // (The main site ruh.ac.lk could not be read; data comes from faculty sites.)
  // ===========================================================================
  {
    name: 'University of Ruhuna',
    website: 'https://www.ruh.ac.lk/',
    faculties: [
      {
        name: 'Faculty of Agriculture',
        sourceUrl: 'https://agri.ruh.ac.lk/',
        departments: [
          'Department of Agricultural Biology',
          'Department of Agricultural Economics and Agribusiness',
          'Department of Agricultural Engineering & Environmental Technology',
          'Department of Animal Science',
          'Department of Crop Science',
          'Department of Food Science and Technology',
          'Department of Soil Science',
        ],
        degrees: [
          { title: 'BSc Agricultural Resources Management & Technology', years: 4 },
          { title: 'BSc Agribusiness Management', years: 4 },
          { title: 'BSc Green Technology', years: 4 },
        ],
        verification: 'modules_pending',
      },
      {
        name: 'Faculty of Allied Health Sciences',
        sourceUrl: 'https://www.ahs.ruh.ac.lk/',
        departments: [
          'Department of Medical Laboratory Science',
          'Department of Nursing',
          'Department of Pharmacy',
        ],
        degrees: [],
        verification: 'incomplete',
        notes: 'The faculty lists 3 degree programmes but no official page names them.',
      },
      {
        name: 'Faculty of Engineering',
        sourceUrl: 'https://www.eng.ruh.ac.lk/academic/undergraduate-programs/',
        departments: [
          'Department of Civil and Environmental Engineering',
          'Department of Electrical and Information Engineering',
          'Department of Marine Engineering and Naval Architecture',
          'Department of Mechanical and Manufacturing Engineering',
          'Department of Interdisciplinary Studies',
        ],
        degrees: [
          {
            title: 'B.Sc.Eng. (Civil and Environmental Engineering)',
            department: 'Department of Civil and Environmental Engineering',
          },
          {
            title: 'B.Sc.Eng. (Computer Engineering)',
            department: 'Department of Electrical and Information Engineering',
          },
          {
            title: 'B.Sc.Eng. (Electrical and Information Engineering)',
            department: 'Department of Electrical and Information Engineering',
          },
          {
            title: 'B.Sc.Eng. (Marine Engineering and Naval Architecture)',
            department: 'Department of Marine Engineering and Naval Architecture',
          },
          {
            title: 'B.Sc.Eng. (Mechanical and Manufacturing Engineering)',
            department: 'Department of Mechanical and Manufacturing Engineering',
          },
        ],
        verification: 'incomplete',
        notes: 'Durations not stated.',
      },
      {
        name: 'Faculty of Fisheries and Marine Sciences & Technology',
        sourceUrl: 'https://www.fmst.ruh.ac.lk/',
        departments: [
          'Department of Fisheries and Aquaculture',
          'Department of Limnology and Water Technology',
          'Department of Oceanography and Marine Geology',
        ],
        degrees: [
          { title: 'B.Sc. Honours in Fisheries and Marine Sciences', years: 4 },
          { title: 'B.Sc. Honours in Marine and Freshwater Sciences', years: 4 },
        ],
        verification: 'modules_pending',
      },
      {
        name: 'Faculty of Humanities & Social Sciences',
        sourceUrl: 'https://hss.ruh.ac.lk/',
        departments: [],
        degrees: [],
        verification: 'incomplete',
        notes: 'The faculty site returned no content; departments and degrees not confirmed.',
      },
      {
        name: 'Faculty of Management and Finance',
        sourceUrl: 'https://www.mgt.ruh.ac.lk/index.php/study-programs/undergraduate-programs',
        departments: [
          'Department of Accountancy',
          'Department of Business Management',
          'Department of Finance',
          'Department of Human Resource Management',
          'Department of Management and Entrepreneurship',
          'Department of Marketing',
        ],
        degrees: [
          { title: 'BBA (Hons) in Accounting' },
          { title: 'BBA (Hons) in Business Management' },
          { title: 'BBA (Hons) in Entrepreneurship' },
          { title: 'BBA (Hons) in Finance' },
          { title: 'BBA (Hons) in Human Resources Management' },
          { title: 'BBA (Hons) in Marketing' },
        ],
        verification: 'incomplete',
        notes: 'Durations not stated (120+ credits required).',
      },
      {
        name: 'Faculty of Medicine',
        sourceUrl: 'https://www.medi.ruh.ac.lk/',
        departments: [
          'Department of Anatomy',
          'Department of Biochemistry',
          'Department of Physiology',
          'Department of Parasitology',
          'Department of Microbiology',
          'Department of Pharmacology',
          'Department of Pathology',
          'Department of Community Medicine',
          'Department of Medicine',
          'Department of Forensic Medicine',
          'Department of Paediatrics',
          'Department of Obstetrics & Gynaecology',
          'Department of Surgery',
          'Department of Psychiatry',
          'Department of Anaesthesiology',
        ],
        degrees: [{ title: 'Bachelor of Medicine, Bachelor of Surgery (MBBS)' }],
        verification: 'incomplete',
        notes: 'Duration not stated on the pages read.',
      },
      {
        name: 'Faculty of Science',
        sourceUrl: 'https://www.sci.ruh.ac.lk/',
        departments: [],
        degrees: [],
        verification: 'incomplete',
        notes: 'The faculty site returned no content; departments and degrees not confirmed.',
      },
      {
        name: 'Faculty of Technology',
        sourceUrl: 'https://www.tec.ruh.ac.lk/',
        departments: [
          'Department of Engineering Technology',
          'Department of Information and Communication Technology',
          'Department of Biosystems Technology',
          'Department of Multidisciplinary Studies',
        ],
        degrees: [
          {
            title: 'Bachelor of Engineering Technology Honours',
            department: 'Department of Engineering Technology',
            years: 4,
            curriculumUrl:
              'https://www.tec.ruh.ac.lk/departments/engineering-technology/degree-program',
          },
          {
            title: 'Bachelor of Information and Communication Technology Honours',
            department: 'Department of Information and Communication Technology',
            years: 4,
            curriculumUrl:
              'https://www.tec.ruh.ac.lk/departments/information-and-communication-technology/degree-program',
          },
          {
            title: 'Bachelor of Biosystems Technology Honours',
            department: 'Department of Biosystems Technology',
            years: 4,
            curriculumUrl:
              'https://www.tec.ruh.ac.lk/departments/biosystems-technology/degree-program',
          },
        ],
        verification: 'modules_pending',
      },
    ],
  },

  // ===========================================================================
  // The Open University of Sri Lanka
  // ===========================================================================
  {
    name: 'The Open University of Sri Lanka',
    website: 'https://ou.ac.lk/',
    faculties: [
      {
        name: 'Faculty of Education',
        sourceUrl: 'https://ou.ac.lk/education/',
        departments: [
          'Department of Early Childhood and Primary Education',
          'Department of Educational Leadership and Management',
          'Department of Secondary and Tertiary Education',
          'Department of Special Needs Education',
        ],
        degrees: [
          {
            title: 'Bachelor of Education (Honours) in Primary Education',
            department: 'Department of Early Childhood and Primary Education',
            years: 4,
          },
          {
            title: 'Bachelor of Education Honours in Special Needs Education',
            department: 'Department of Special Needs Education',
            years: 4,
          },
          {
            title: 'Bachelor of Education Honours in Natural Sciences',
            department: 'Department of Secondary and Tertiary Education',
            years: 4,
          },
        ],
        verification: 'modules_pending',
        notes: 'Natural Sciences B.Ed: 2 years in Natural Sciences + 2 years in Education.',
      },
      {
        name: 'Faculty of Engineering Technology',
        sourceUrl: 'https://ou.ac.lk/engineering/',
        departments: [
          'Department of Agricultural and Plantation Engineering',
          'Department of Civil Engineering',
          'Department of Electrical and Computer Engineering',
          'Department of Mechanical Engineering',
          'Department of Mathematics and Philosophy of Engineering',
          'Department of Textile and Apparel Technology',
        ],
        degrees: [
          {
            title: 'Bachelor of Science Honours in Engineering - Computer Engineering',
            department: 'Department of Electrical and Computer Engineering',
            years: 5,
          },
          {
            title:
              'Bachelor of Science Honours in Engineering - Electronics & Communication Engineering',
            department: 'Department of Electrical and Computer Engineering',
            years: 5,
          },
          {
            title: 'Bachelor of Science Honours in Engineering - Electrical Engineering',
            department: 'Department of Electrical and Computer Engineering',
            years: 5,
          },
          {
            title: 'Bachelor of Science Honours in Engineering - Mechatronics Engineering',
            department: 'Department of Mechanical Engineering',
            years: 4,
          },
          {
            title: 'Bachelor of Science Honours in Engineering - Mechanical Engineering',
            department: 'Department of Mechanical Engineering',
            years: 4,
          },
          {
            title: 'Bachelor of Science Honours in Engineering - Civil Engineering',
            department: 'Department of Civil Engineering',
          },
          {
            title: 'Bachelor of Science Honours in Engineering - Agricultural Engineering',
            department: 'Department of Agricultural and Plantation Engineering',
            years: 4,
          },
          {
            title: 'Bachelor of Science Honours in Engineering - Textile & Clothing',
            department: 'Department of Textile and Apparel Technology',
            years: 4,
          },
          {
            title: 'Bachelor of Industrial Studies Honours - Agricultural',
            department: 'Department of Agricultural and Plantation Engineering',
            years: 4,
          },
          {
            title: 'Bachelor of Industrial Studies Honours - Textile Manufacture',
            department: 'Department of Textile and Apparel Technology',
            years: 4,
          },
          {
            title: 'Bachelor of Industrial Studies Honours - Fashion Design and Product Development',
            department: 'Department of Textile and Apparel Technology',
            years: 4,
          },
          {
            title: 'Bachelor of Industrial Studies Honours - Apparel Production and Management',
            department: 'Department of Textile and Apparel Technology',
            years: 4,
          },
          {
            title: 'Bachelor of Software Engineering Honours',
            department: 'Department of Electrical and Computer Engineering',
            years: 4,
          },
        ],
        verification: 'incomplete',
        notes:
          'Durations are listed minimums. Civil Engineering duration is blank on the listing.',
      },
      {
        name: 'Faculty of Health Sciences',
        sourceUrl: 'https://ou.ac.lk/health/',
        departments: [
          'Department of Basic Sciences',
          'Department of Health Education and Research',
          'Department of Medical Laboratory Sciences',
          'Department of Nursing',
          'Department of Pharmacy',
          'Department of Psychology and Counselling',
        ],
        degrees: [
          {
            title: 'Bachelor of Medical Laboratory Sciences Honours',
            department: 'Department of Medical Laboratory Sciences',
            years: 4,
          },
          {
            title: 'Bachelor of Science Honours in Nursing',
            department: 'Department of Nursing',
            years: 2,
          },
          { title: 'Bachelor of Pharmacy Honours', department: 'Department of Pharmacy', years: 4 },
          {
            title: 'Bachelor of Science Honours in Psychology',
            department: 'Department of Psychology and Counselling',
            years: 4,
          },
        ],
        verification: 'modules_pending',
        notes: 'Nursing is listed as "minimum 2 years" on the official listing.',
      },
      {
        name: 'Faculty of Humanities and Social Sciences',
        sourceUrl: 'https://ou.ac.lk/hss/',
        departments: [
          'Department of English Language Teaching',
          'Department of Language Studies',
          'Department of Legal Studies',
          'Department of Social Studies',
          'Information Studies Unit',
        ],
        degrees: [
          {
            title: 'Bachelor of Arts Honours in English and English Language Teaching',
            department: 'Department of Language Studies',
            years: 4,
          },
          {
            title: 'BA Honours in Tamil and Tamil Language Teaching',
            department: 'Department of Language Studies',
            years: 4,
          },
          {
            title: 'Bachelor of Arts Honours in Library and Information Studies',
            department: 'Information Studies Unit',
            years: 4,
          },
          {
            title: 'Bachelor of Arts in Social Sciences',
            department: 'Department of Social Studies',
            years: 3,
          },
          {
            title: 'Bachelor of Arts in Youth and Community Development',
            department: 'Department of Social Studies',
            years: 3,
          },
          { title: 'Bachelor of Laws (LLB)', department: 'Department of Legal Studies', years: 4 },
        ],
        verification: 'modules_pending',
      },
      {
        name: 'Faculty of Management Studies',
        sourceUrl: 'https://ou.ac.lk/management/',
        departments: [
          'Department of Accounting and Finance',
          'Department of Human Resource Management',
          'Department of Marketing Management',
          'Department of Organizational Studies',
        ],
        degrees: [
          {
            title: 'Bachelor of Management Studies Honours',
            department: 'Department of Organizational Studies',
            years: 4,
          },
          {
            title: 'Bachelor of Management Studies Honours in Accounting and Finance',
            department: 'Department of Accounting and Finance',
            years: 4,
          },
          {
            title: 'Bachelor of Management Studies Honours in Human Resource Management',
            department: 'Department of Human Resource Management',
            years: 4,
          },
          {
            title: 'Bachelor of Management Studies Honours in Marketing Management',
            department: 'Department of Marketing Management',
            years: 4,
          },
        ],
        verification: 'modules_pending',
      },
      {
        name: 'Faculty of Natural Sciences',
        sourceUrl: 'https://ou.ac.lk/natural-sciences/',
        departments: [
          'Department of Chemistry',
          'Department of Computer Science',
          'Department of Mathematics',
          'Department of Physics',
          'Department of Plant Sciences',
          'Department of Zoology',
        ],
        degrees: [
          { title: 'Bachelor of Science (BSc)', years: 3 },
          { title: 'Bachelor of Science in Information Technology (BSc IT)', years: 3 },
          {
            title: 'Bachelor of Science Honours in Botany',
            department: 'Department of Plant Sciences',
            years: 4,
          },
          {
            title: 'Bachelor of Science Honours in Chemistry',
            department: 'Department of Chemistry',
            years: 4,
          },
          {
            title: 'Bachelor of Science Honours in Mathematics',
            department: 'Department of Mathematics',
            years: 4,
          },
          {
            title: 'Bachelor of Science Honours in Physics',
            department: 'Department of Physics',
            years: 4,
          },
          {
            title: 'Bachelor of Science Honours in Zoology',
            department: 'Department of Zoology',
            years: 4,
          },
        ],
        verification: 'modules_pending',
      },
    ],
  },

  // ===========================================================================
  // Eastern University, Sri Lanka (including Trincomalee Campus and SVIAS)
  // ===========================================================================
  {
    name: 'Eastern University, Sri Lanka',
    website: 'https://www.esn.ac.lk/',
    faculties: [
      {
        name: 'Faculty of Agriculture',
        sourceUrl: 'https://fag.esn.ac.lk/',
        departments: [
          'Department of Agricultural Biology',
          'Department of Agricultural Chemistry',
          'Department of Agricultural Economics',
          'Department of Agricultural Engineering',
          'Department of Animal Science',
          'Department of Crop Science',
        ],
        degrees: [{ title: 'Bachelor of Science in Agriculture' }],
        verification: 'incomplete',
        notes: 'Duration not stated.',
      },
      {
        name: 'Faculty of Arts and Culture',
        sourceUrl: 'https://www.fac.esn.ac.lk/programme/undergraduate',
        departments: [
          'Department of Arabic',
          'Department of Comparative Religion & Social Harmony',
          'Discipline of Economics',
          'Department of Education & Child Care',
          'Department of English Language Teaching',
          'Department of Fine Arts',
          'Department of Geography',
          'Department of Hindu Civilization',
          'Department of History',
          'Department of Information Technology',
          'Department of Islamic Studies',
          'Department of Languages',
          'Department of Philosophy & Value Studies',
          'Department of Social Sciences',
          'Department of Tamil Studies',
          'Department of Sociology and Anthropology',
          'Discipline of Christianity',
        ],
        degrees: [
          { title: 'Bachelor of Arts (General)', years: 3 },
          { title: 'Bachelor of Arts Honours', years: 4 },
        ],
        verification: 'modules_pending',
      },
      {
        name: 'Faculty of Commerce and Management',
        sourceUrl: 'https://fcm.esn.ac.lk/index.php/programs/undergraduate',
        departments: [
          'Department of Accounting and Finance',
          'Department of Commerce',
          'Department of Economics',
          'Department of Management',
        ],
        degrees: [
          { title: 'Bachelor of Business Administration Honours' },
          { title: 'Bachelor of Business Administration Honours in Human Resource Management' },
          { title: 'Bachelor of Business Administration Honours in Marketing Management' },
          { title: 'Bachelor of Commerce Honours' },
          { title: 'Bachelor of Commerce Honours in Accounting and Finance' },
          { title: 'Bachelor of Commerce Honours in Enterprise Development' },
          { title: 'Bachelor of Commerce Honours in Business Economics' },
        ],
        verification: 'incomplete',
        notes: 'Durations not stated.',
      },
      {
        name: 'Faculty of Health Care Sciences',
        sourceUrl: 'https://fhcs.esn.ac.lk/',
        departments: [
          'Department of Human Biology',
          'Department of Pathophysiology',
          'Department of Primary Health Care',
          'Department of Clinical Sciences',
          'Department of Medical Education & Research',
          'Department of Supplementary Health Science',
        ],
        degrees: [
          { title: 'Bachelor of Medicine and Bachelor of Surgery (MBBS)', years: 5 },
          { title: 'BSc Hons (Nursing)', years: 4 },
        ],
        verification: 'modules_pending',
      },
      {
        name: 'Faculty of Science',
        sourceUrl: 'https://fsc.esn.ac.lk/study/undergraduate',
        departments: [
          'Department of Botany',
          'Department of Chemistry',
          'Department of Computing',
          'Department of Mathematics',
          'Department of Physics',
          'Department of Zoology',
        ],
        degrees: [
          { title: 'Bachelor of Science', years: 3 },
          { title: 'Bachelor of Science Honours in Botany', department: 'Department of Botany', years: 4 },
          {
            title: 'Bachelor of Science Honours in Chemistry',
            department: 'Department of Chemistry',
            years: 4,
          },
          {
            title: 'Bachelor of Science Honours in Computer Science',
            department: 'Department of Computing',
            years: 4,
          },
          {
            title: 'Bachelor of Science Honours in Mathematics',
            department: 'Department of Mathematics',
            years: 4,
          },
          {
            title: 'Bachelor of Science Honours in Physics',
            department: 'Department of Physics',
            years: 4,
          },
          {
            title: 'Bachelor of Science Honours in Zoology',
            department: 'Department of Zoology',
            years: 4,
          },
        ],
        verification: 'modules_pending',
        notes: 'Honours degrees are mapped to departments by title.',
      },
      {
        name: 'Faculty of Technology',
        sourceUrl: 'https://fot.esn.ac.lk/',
        departments: [
          'Department of Biosystems Technology',
          'Department of Multidisciplinary Studies',
          'Department of Information and Communication Technology',
        ],
        degrees: [],
        verification: 'incomplete',
        notes: 'The faculty site lists no degree programmes.',
      },
      {
        name: 'Faculty of Applied Science (Trincomalee Campus)',
        sourceUrl: 'https://fas.tc.esn.ac.lk/',
        departments: ['Department of Computer Science', 'Department of Physical Science'],
        degrees: [
          { title: 'Bachelor of Science in Computer Science', years: 3 },
          { title: 'Bachelor of Science in Applied Physics and Electronics', years: 3 },
        ],
        verification: 'modules_pending',
      },
      {
        name: 'Faculty of Communication & Business Studies (Trincomalee Campus)',
        sourceUrl: 'https://fcbs.tc.esn.ac.lk/',
        departments: [
          'Department of Business and Management Studies',
          'Department of Languages and Communication Studies',
          'Department of Information and Technology',
        ],
        degrees: [
          {
            title: 'Bachelor of Science in Management',
            department: 'Department of Business and Management Studies',
            years: 3,
          },
          {
            title: 'Bachelor of Science Honours in Management',
            department: 'Department of Business and Management Studies',
            years: 4,
          },
          {
            title: 'Bachelor of Science Honours in Marketing Management',
            department: 'Department of Business and Management Studies',
            years: 4,
          },
          {
            title: 'Bachelor of Science Honours in Human Resource Management',
            department: 'Department of Business and Management Studies',
            years: 4,
          },
          {
            title: 'Bachelor of Science Honours in Accounting and Finance',
            department: 'Department of Business and Management Studies',
            years: 4,
          },
          { title: 'Bachelor of Science Honours in Information System', years: 4 },
          {
            title: 'Bachelor of Arts in Languages',
            department: 'Department of Languages and Communication Studies',
            years: 3,
          },
          {
            title: 'Bachelor of Arts Honours in Languages',
            department: 'Department of Languages and Communication Studies',
          },
          {
            title: 'Bachelor of Arts in Communication Studies',
            department: 'Department of Languages and Communication Studies',
          },
          {
            title: 'Bachelor of Arts Honours in Communication Studies',
            department: 'Department of Languages and Communication Studies',
            years: 4,
          },
        ],
        verification: 'incomplete',
        notes:
          'The listing gives 3 years for BA Honours in Languages and 4 for the BA in Communication Studies; left unset as likely errors.',
      },
      {
        name: 'Faculty of Siddha Medicine (Trincomalee Campus)',
        sourceUrl: 'https://fsm.tc.esn.ac.lk/',
        departments: [
          'Department of Gunapadam',
          'Department of Moola Thaththuvam',
          'Department of Noinaadal Chikitsai',
        ],
        degrees: [{ title: 'Bachelor of Siddha Medicine & Surgery (BSMS)', years: 5 }],
        verification: 'modules_pending',
      },
      {
        name: 'Swami Vipulananda Institute of Aesthetic Studies',
        sourceUrl: 'https://www.svias.esn.ac.lk/',
        departments: [
          'Department of Carnatic Music',
          'Department of Dance, Drama & Theatre Arts',
          'Department of Visual & Technological Arts',
        ],
        degrees: [
          { title: 'Bachelor of Fine Arts in Music', department: 'Department of Carnatic Music' },
          { title: 'Bachelor of Fine Arts in Dance', department: 'Department of Dance, Drama & Theatre Arts' },
          {
            title: 'Bachelor of Fine Arts in Drama & Theatre',
            department: 'Department of Dance, Drama & Theatre Arts',
          },
          {
            title: 'Bachelor of Fine Arts in Visual & Technological Arts',
            department: 'Department of Visual & Technological Arts',
          },
        ],
        verification: 'incomplete',
        notes: 'Degree list is from a 2022 university page; durations not stated.',
      },
    ],
  },

  // ===========================================================================
  // South Eastern University of Sri Lanka
  // ===========================================================================
  {
    name: 'South Eastern University of Sri Lanka',
    website: 'https://www.seu.ac.lk/',
    faculties: [
      {
        name: 'Faculty of Applied Sciences',
        sourceUrl: 'https://www.seu.ac.lk/fas/Programme%20of%20Study.html',
        departments: [
          'Department of Biological Sciences',
          'Department of Chemical Sciences',
          'Department of Computer Science',
          'Department of Mathematical Sciences',
          'Department of Physical Sciences',
        ],
        degrees: [
          { title: 'Bachelor of Science (General Degree)', years: 3 },
          { title: 'Bachelor of Science in Applied Sciences Honours Degree', years: 4 },
          {
            title: 'Bachelor of Science Honours Degree in Computer Science',
            department: 'Department of Computer Science',
            years: 4,
          },
          {
            title: 'Bachelor of Science Honours Degree in Applied Statistics',
            department: 'Department of Mathematical Sciences',
            years: 4,
          },
          {
            title: 'Bachelor of Science Honours Degree in Mathematics',
            department: 'Department of Mathematical Sciences',
            years: 4,
          },
          {
            title: 'Bachelor of Science Honours Degree in Applied Biology',
            department: 'Department of Biological Sciences',
            years: 4,
          },
          {
            title: 'Bachelor of Science Honours Degree in Botany',
            department: 'Department of Biological Sciences',
            years: 4,
          },
          {
            title: 'Bachelor of Science Honours Degree in Physics',
            department: 'Department of Physical Sciences',
            years: 4,
          },
          {
            title: 'Bachelor of Science Honours Degree in Chemistry',
            department: 'Department of Chemical Sciences',
            years: 4,
          },
          { title: 'Bachelor of Science Honours Degree in Applied Geology', years: 4 },
        ],
        verification: 'modules_pending',
      },
      {
        name: 'Faculty of Arts and Culture',
        sourceUrl: 'http://www.seu.ac.lk/fac/program_of_study.php',
        departments: [
          'Department of Social Sciences',
          'Department of Languages',
          'Department of Geography',
          'Department of Political Science',
          'Department of Economics and Statistics',
          'Department of English Language Teaching',
          'Department of Sociology',
          'Department of Information Technology',
        ],
        degrees: [
          {
            title: 'Bachelor of Arts (General) Degree',
            years: 3,
            curriculumUrl: 'http://www.seu.ac.lk/fac/program_of_study.php',
          },
          {
            title: 'Bachelor of Arts (Special) Degree',
            years: 4,
            curriculumUrl: 'http://www.seu.ac.lk/fac/program_of_study.php',
          },
        ],
        verification: 'modules_pending',
      },
      {
        name: 'Faculty of Engineering',
        sourceUrl: 'http://fe.seu.ac.lk/index.php',
        departments: [],
        degrees: [],
        verification: 'incomplete',
        notes: 'The faculty site refused the connection; departments and degrees not confirmed.',
      },
      {
        name: 'Faculty of Islamic Studies and Arabic Language',
        sourceUrl: 'http://www.seu.ac.lk/fia/index.php',
        departments: ['Department of Islamic Studies', 'Department of Arabic Language'],
        degrees: [
          { title: 'Bachelor of Arts (General Degree)' },
          {
            title: 'Bachelor of Arts (Honours Degree in Arabic Field)',
            department: 'Department of Arabic Language',
          },
          {
            title: 'Bachelor of Arts (Honours Degree in Islamic Field)',
            department: 'Department of Islamic Studies',
          },
        ],
        verification: 'incomplete',
        notes: 'Durations not stated.',
      },
      {
        name: 'Faculty of Management and Commerce',
        sourceUrl: 'http://www.seu.ac.lk/fmc/program_of_study.php',
        departments: [
          'Department of Accountancy and Finance',
          'Department of Management',
          'Department of Management and IT',
          'Department of Marketing Management',
        ],
        degrees: [
          {
            title: 'Bachelor of Business Administration (BBA)',
            years: 4,
            curriculumUrl: 'http://www.seu.ac.lk/fmc/program_of_study.php',
          },
          {
            title: 'Bachelor of Commerce (B.Com)',
            years: 4,
            curriculumUrl: 'http://www.seu.ac.lk/fmc/program_of_study.php',
          },
          {
            title: 'Bachelor of Science in Management Information Technology',
            department: 'Department of Management and IT',
            curriculumUrl: 'http://www.seu.ac.lk/fmc/program_of_study.php',
          },
        ],
        verification: 'incomplete',
        notes: 'B.Sc. in MIT duration not stated.',
      },
      {
        name: 'Faculty of Technology',
        sourceUrl: 'http://www.seu.ac.lk/ft/index.php',
        departments: [
          'Department of Biosystems Technology',
          'Department of Information and Communication Technology',
        ],
        degrees: [
          {
            title: 'Bachelor of Biosystems Technology',
            department: 'Department of Biosystems Technology',
          },
          {
            title: 'Bachelor of Information and Communication Technology',
            department: 'Department of Information and Communication Technology',
          },
        ],
        verification: 'incomplete',
        notes: 'Durations not stated.',
      },
    ],
  },

  // ===========================================================================
  // Sabaragamuwa University of Sri Lanka
  // ===========================================================================
  {
    name: 'Sabaragamuwa University of Sri Lanka',
    website: 'https://www.sab.ac.lk/',
    faculties: [
      {
        name: 'Faculty of Agricultural Sciences',
        sourceUrl: 'https://www.sab.ac.lk/agri/degree-programs',
        departments: [
          'Department of Agribusiness Management',
          'Department of Export Agriculture',
          'Department of Livestock Production',
        ],
        degrees: [
          { title: 'B.Sc. in Agricultural Sciences and Management', years: 4 },
          {
            title: 'B.Sc. in Food Business Management',
            department: 'Department of Agribusiness Management',
            years: 4,
          },
        ],
        verification: 'modules_pending',
      },
      {
        name: 'Faculty of Applied Sciences',
        sourceUrl: 'https://www.sab.ac.lk/app/degree-programmes',
        departments: [
          'Department of Food Science and Technology',
          'Department of Natural Resources',
          'Department of Physical Sciences and Technologies',
          'Department of Sports Sciences and Physical Education',
        ],
        degrees: [
          { title: 'Bachelor of Science Honours Degree in Food Science and Technology' },
          {
            title:
              'Bachelor of Science (Applied Sciences) in Environmental Sciences and Natural Resource Management',
          },
          {
            title:
              'Bachelor of Science Honours Degree in Environmental Sciences and Natural Resource Management',
          },
          { title: 'Bachelor of Science (Applied Sciences) in Physical Sciences' },
          { title: 'Bachelor of Science Honours Degree in Applied Physics' },
          { title: 'Bachelor of Science Honours Degree in Chemical Technology' },
          { title: 'Bachelor of Science Honours Degree in Computer Science and Technology' },
          { title: 'Bachelor of Science Honours Degree in Physical Education' },
          { title: 'Bachelor of Science Honours Degree in Sport Sciences and Management' },
        ],
        verification: 'incomplete',
        notes: 'Durations and department mapping not stated.',
      },
      {
        name: 'Faculty of Computing',
        sourceUrl: 'https://www.sab.ac.lk/computing/',
        departments: [
          'Department of Computing & Information Systems',
          'Department of Software Engineering',
          'Department of Data Science',
        ],
        degrees: [
          {
            title: 'BSc. Honours Degree in Computing & Information Systems',
            department: 'Department of Computing & Information Systems',
            curriculumUrl: 'https://www.sab.ac.lk/computing/undergraduate/bsc-is-curriculum',
          },
          {
            title: 'BSc. Honours Degree in Software Engineering',
            department: 'Department of Software Engineering',
          },
          {
            title: 'BSc. Honours Degree in Data Science',
            department: 'Department of Data Science',
          },
        ],
        verification: 'incomplete',
        notes: 'Durations not stated.',
      },
      {
        name: 'Faculty of Geomatics',
        sourceUrl: 'https://www.sab.ac.lk/geo/degree-programs',
        departments: ['Department of Surveying and Geodesy', 'Department of Remote Sensing and GIS'],
        degrees: [{ title: 'Bachelor of Science Honours in Surveying Sciences', years: 4 }],
        verification: 'modules_pending',
      },
      {
        name: 'Faculty of Management Studies',
        sourceUrl: 'https://www.sab.ac.lk/mgmt/',
        departments: [
          'Department of Accountancy and Finance',
          'Department of Business Management',
          'Department of Marketing Management',
          'Department of Tourism Management',
        ],
        degrees: [],
        verification: 'incomplete',
        notes: 'The faculty offers seven degree programmes, but their titles were not on the pages read.',
      },
      {
        name: 'Faculty of Medicine',
        sourceUrl: 'https://www.sab.ac.lk/med/undergraduate-programs',
        departments: [
          'Department of Anatomy',
          'Department of Biochemistry',
          'Department of Community Medicine',
          'Department of Forensic Medicine & Toxicology',
          'Department of Medicine',
          'Department of Microbiology',
          'Department of Obstetrics and Gynaecology',
          'Department of Paediatrics',
          'Department of Parasitology',
          'Department of Pathology',
          'Department of Pharmacology',
          'Department of Physiology',
          'Department of Primary Care & Family Medicine',
          'Department of Psychiatry',
          'Department of Surgery',
        ],
        degrees: [{ title: 'MBBS Degree Programme' }],
        verification: 'incomplete',
        notes: 'Duration not stated.',
      },
      {
        name: 'Faculty of Social Sciences and Languages',
        sourceUrl: 'https://www.sab.ac.lk/fssl/undergraduate',
        departments: [
          'Department of Economics and Statistics',
          'Department of English Language Teaching',
          'Department of Geography and Environmental Management',
          'Department of Languages',
          'Department of Social Sciences',
          'Department of Information Technology',
        ],
        degrees: [
          { title: 'Bachelor of Arts General Degree', years: 3 },
          {
            title: 'Bachelor of Arts Honours in Economics',
            department: 'Department of Economics and Statistics',
            years: 4,
          },
          {
            title: 'Bachelor of Arts Honours in Statistics',
            department: 'Department of Economics and Statistics',
            years: 4,
          },
          {
            title: 'Bachelor of Arts Honours in Information and Communication Technology',
            department: 'Department of Economics and Statistics',
            years: 4,
          },
          {
            title: 'Bachelor of Arts Honours in Geography',
            department: 'Department of Geography and Environmental Management',
            years: 4,
          },
          ...[
            'Sinhala',
            'Tamil',
            'English',
            'German',
            'Japanese',
            'Chinese',
            'Hindi',
            'Translation Studies',
          ].map((subject) => ({
            title: `Bachelor of Arts Honours in ${subject}`,
            department: 'Department of Languages',
            years: 4,
          })),
          {
            title: 'Bachelor of Arts Honours in Political Science',
            department: 'Department of Social Sciences',
            years: 4,
          },
          {
            title: 'Bachelor of Arts Honours in Sociology',
            department: 'Department of Social Sciences',
            years: 4,
          },
        ],
        verification: 'modules_pending',
      },
      {
        name: 'Faculty of Technology',
        sourceUrl: 'https://www.sab.ac.lk/tech/degree-programmes',
        departments: ['Department of Biosystems Technology', 'Department of Engineering Technology'],
        degrees: [
          {
            title: 'Bachelor of Biosystems Technology Honours',
            department: 'Department of Biosystems Technology',
            years: 4,
          },
          {
            title: 'Bachelor of Engineering Technology Honours',
            department: 'Department of Engineering Technology',
            years: 4,
          },
        ],
        verification: 'modules_pending',
      },
    ],
  },

  // ===========================================================================
  // Wayamba University of Sri Lanka
  // ===========================================================================
  {
    name: 'Wayamba University of Sri Lanka',
    website: 'https://wyb.ac.lk/',
    faculties: [
      {
        name: 'Faculty of Agriculture and Plantation Management',
        sourceUrl: 'https://fapm.wyb.ac.lk/',
        departments: [
          'Department of Agribusiness Management',
          'Department of Biosystems Engineering',
          'Department of Biotechnology',
          'Department of Horticulture and Landscape Gardening',
          'Department of Plantation Management',
        ],
        degrees: [
          { title: 'Bachelor of Science Honours in Agriculture', years: 4 },
          { title: 'Bachelor of Biosystems Technology Honours' },
        ],
        verification: 'incomplete',
        notes: 'B.BST duration not stated.',
      },
      {
        name: 'Faculty of Applied Sciences',
        sourceUrl: 'https://fas.wyb.ac.lk/degree-programs/',
        departments: [
          'Department of Computing & Information Systems',
          'Department of Electronics',
          'Department of Industrial Management',
          'Department of Mathematical Sciences',
        ],
        degrees: [
          { title: 'B.Sc. (General) Degree', years: 3 },
          { title: 'B.Sc. (Joint Major) Degree', years: 4 },
          { title: 'B.Sc. (Hons) Degree in Applied Electronics', years: 4 },
          { title: 'B.Sc. (Hons) Degree in Computer Science', years: 4 },
          { title: 'B.Sc. (Hons) Degree in Industrial Management', years: 4 },
          { title: 'B.Sc. (Hons) Degree in Mathematics with Statistics', years: 4 },
        ],
        verification: 'modules_pending',
        notes: 'The page does not map degrees to departments, so all are faculty-wide.',
      },
      {
        name: 'Faculty of Business Studies and Finance',
        sourceUrl: 'https://fbsf.wyb.ac.lk/',
        departments: [
          'Department of Accountancy',
          'Department of Banking and Finance',
          'Department of Business Management',
          'Department of Insurance and Valuation',
        ],
        degrees: [
          { title: 'B.Sc. in Accountancy and Business Finance' },
          { title: 'B.Sc. Banking and Finance (Special)', department: 'Department of Banking and Finance' },
          {
            title: 'B.Sc. (Honours) in Insurance & Finance',
            department: 'Department of Insurance and Valuation',
          },
        ],
        verification: 'incomplete',
        notes: 'Durations not stated.',
      },
      {
        name: 'Faculty of Livestock, Fisheries and Nutrition',
        sourceUrl: 'https://flfn.wyb.ac.lk/',
        departments: [
          'Department of Nutrition and Dietetics',
          'Department of Aquaculture & Fisheries',
          'Department of Food Science & Technology',
          'Department of Livestock and Avian Sciences',
        ],
        degrees: [
          { title: 'B.Sc. in Food Science and Nutrition' },
          { title: 'B.Sc. in Food Production and Technology Management' },
        ],
        verification: 'incomplete',
        notes: 'Durations not stated.',
      },
      {
        name: 'Faculty of Medicine',
        sourceUrl: 'https://fom.wyb.ac.lk/undergraduate/',
        departments: [
          'Department of Anatomy',
          'Department of Biochemistry',
          'Department of Community Medicine and Family Medicine',
          'Department of Forensic Medicine',
          'Department of Medical Education',
          'Department of Medicine',
          'Department of Microbiology',
          'Department of Obstetrics and Gynaecology',
          'Department of Parasitology',
          'Department of Pathology',
          'Department of Paediatrics',
          'Department of Pharmacology',
          'Department of Physiology',
          'Department of Psychiatry',
          'Department of Surgery',
        ],
        degrees: [{ title: 'MBBS Degree Program', years: 5 }],
        verification: 'modules_pending',
      },
      {
        name: 'Faculty of Technology',
        sourceUrl: 'https://fot.wyb.ac.lk/',
        departments: [
          'Department of Construction Technology',
          'Department of Electrotechnology',
          'Department of Mechanical and Manufacturing Technology',
          'Department of Nano Science Technology',
        ],
        degrees: [
          {
            title: 'BET (Honours) in Construction Technology',
            department: 'Department of Construction Technology',
            years: 4,
          },
          {
            title: 'BET (Honours) in Electrotechnology',
            department: 'Department of Electrotechnology',
            years: 4,
          },
          {
            title: 'BET (Honours) in Mechanical and Manufacturing Technology',
            department: 'Department of Mechanical and Manufacturing Technology',
            years: 4,
          },
          {
            title: 'BET (Honours) in Material and Nano Science Technology',
            department: 'Department of Nano Science Technology',
            years: 4,
          },
        ],
        verification: 'incomplete',
        notes: 'Full degree titles come from page links; 4 years is from the dean\'s message.',
      },
    ],
  },

  // ===========================================================================
  // Uva Wellassa University of Sri Lanka
  // ===========================================================================
  {
    name: 'Uva Wellassa University of Sri Lanka',
    website: 'https://www.uwu.ac.lk/',
    faculties: [
      {
        name: 'Faculty of Animal Science and Export Agriculture',
        sourceUrl: 'https://www.uwu.ac.lk/academic/faculties/animal-science-and-export-agriculture/',
        departments: [
          'Department of Animal Science',
          'Department of Export Agriculture',
          'Department of Food Science and Technology',
        ],
        degrees: [
          { title: 'Bachelor of Science Honours in Animal Production and Food Technology' },
          { title: 'Bachelor of Science Honours in Aquatic Resources Technology' },
          { title: 'Bachelor of Science Honours in Export Agriculture' },
          { title: 'Bachelor of Science Honours in Tea Technology and Value Addition' },
          { title: 'Bachelor of Science Honours in Palm & Latex Technology and Value Addition' },
          { title: 'Bachelor of Science Honours in Plantation Management and Technology' },
        ],
        verification: 'incomplete',
        notes: 'Durations and department mapping not stated.',
      },
      {
        name: 'Faculty of Applied Sciences',
        sourceUrl: 'https://fas.uwu.ac.lk/degree-programmes/',
        departments: [
          'Department of Applied Earth Sciences',
          'Department of Computer Science & Informatics',
          'Department of Science & Technology',
        ],
        degrees: [
          {
            title: 'Bachelor of Science in Computer Science and Technology',
            department: 'Department of Computer Science & Informatics',
            years: 4,
          },
          {
            title: 'Bachelor of Science in Industrial Information Technology',
            department: 'Department of Computer Science & Informatics',
            years: 4,
          },
          {
            title: 'Bachelor of Technology in Science and Technology',
            department: 'Department of Science & Technology',
            years: 4,
          },
          {
            title: 'Bachelor of Science in Mineral Resources and Technology',
            department: 'Department of Applied Earth Sciences',
            years: 4,
          },
        ],
        verification: 'modules_pending',
      },
      {
        name: 'Faculty of Management',
        sourceUrl: 'https://www.uwu.ac.lk/academic/faculties/management/',
        departments: [
          'Department of Management Sciences',
          'Department of Public Administration',
          'Department of English Language Teaching',
          'Department of Tourism Studies',
        ],
        degrees: [
          {
            title: 'Entrepreneurship and Management Degree Program',
            department: 'Department of Management Sciences',
          },
          {
            title: 'BBM in Hospitality, Tourism and Events Management',
            department: 'Department of Tourism Studies',
            years: 4,
          },
        ],
        verification: 'incomplete',
        notes: 'Entrepreneurship and Management duration not stated.',
      },
      {
        name: 'Faculty of Medicine',
        sourceUrl: 'https://med.uwu.ac.lk/academic-departments/',
        departments: [
          'Department of Anatomy',
          'Department of Biochemistry',
          'Department of Physiology',
          'Department of Medical Education',
          'Department of Microbiology',
          'Department of Parasitology',
          'Department of Pathology',
          'Department of Pharmacology',
          'Department of Public Health',
          'Department of Forensic Medicine',
          'Department of Family Medicine',
          'Department of Medicine',
          'Department of Surgery',
          'Department of Obstetrics & Gynaecology',
          'Department of Paediatrics',
          'Department of Psychiatry',
        ],
        degrees: [],
        verification: 'incomplete',
        notes: 'No undergraduate degree is named on the pages read.',
      },
      {
        name: 'Faculty of Technological Studies',
        sourceUrl: 'https://www.uwu.ac.lk/academic/faculties/fts/',
        departments: [
          'Department of Biosystems Technology',
          'Department of Engineering Technology',
          'Department of Information and Communication Technology',
        ],
        degrees: [
          {
            title: 'Bachelor of Engineering Technology Honours in Mechanical Engineering Technology',
            department: 'Department of Engineering Technology',
            years: 4,
          },
          {
            title: 'Bachelor of Biosystems Technology Honours',
            department: 'Department of Biosystems Technology',
            years: 4,
          },
          {
            title: 'Bachelor of Information and Communication Technology Honours',
            department: 'Department of Information and Communication Technology',
            years: 4,
          },
        ],
        verification: 'modules_pending',
      },
    ],
  },

  // ===========================================================================
  // University of the Visual and Performing Arts
  // ===========================================================================
  {
    name: 'University of the Visual and Performing Arts',
    website: 'https://vpa.ac.lk/',
    faculties: [
      {
        name: 'Faculty of Dance and Drama',
        sourceUrl: 'https://vpa.ac.lk/faculty-of-dance-and-drama-departments/',
        departments: [
          'Department of Kandyan Dance',
          'Department of Sabaragamu Dance',
          'Department of Indian and Asian Dance',
          'Department of Theater, Ballet and Modern Dance',
          'Department of Low Country Dance',
          'Department of History and Theory of Dance and Drama',
          'Department of Instrumental Music',
        ],
        degrees: [
          {
            title: 'Bachelor of Performing Arts (Honours) - Kandyan Dance',
            department: 'Department of Kandyan Dance',
            years: 4,
          },
          {
            title: 'Bachelor of Performing Arts (Special) Degree - Bharatanatyam',
            department: 'Department of Indian and Asian Dance',
            years: 4,
          },
          {
            title: 'Bachelor of Performing Arts (Special) Degree - Kathak',
            department: 'Department of Indian and Asian Dance',
            years: 4,
          },
          {
            title: 'Bachelor of Performing Arts (Honours) Degree in Acting',
            department: 'Department of Theater, Ballet and Modern Dance',
            years: 4,
          },
          {
            title: 'Bachelor of Performing Arts (Honours) Degree in Script Writing and Directing',
            department: 'Department of Theater, Ballet and Modern Dance',
            years: 4,
          },
          {
            title: 'Bachelor of Performing Arts (Honours) Degree in Oriental Ballet and Modern Dance',
            department: 'Department of Theater, Ballet and Modern Dance',
            years: 4,
          },
        ],
        verification: 'incomplete',
        notes:
          'The faculty mentions 13 study areas; degree titles for the other departments were not listed.',
      },
      {
        name: 'Faculty of Music',
        sourceUrl: 'https://vpa.ac.lk/faculty-of-music-2/',
        departments: [
          'Department of North Indian Music',
          'Department of South Indian Music',
          'Department of Western Music',
          'Department of Musicology',
          'Department of Ethnomusicology',
          'Department of Applied Music & Mass Communication',
        ],
        degrees: [
          { title: 'Bachelor of Performing Arts Honours Degree in Music', years: 4 },
          {
            title: 'Bachelor of Performing Arts Degree in Western Music',
            department: 'Department of Western Music',
          },
        ],
        verification: 'modules_pending',
      },
      {
        name: 'Faculty of Visual Arts',
        sourceUrl: 'https://vpa.ac.lk/faculty-of-visual-arts/',
        departments: [
          'Department of Painting',
          'Department of Ceramics',
          'Department of Multimedia Arts',
          'Department of Multi Disciplinary Design',
          'Department of Sculpture',
          'Department of Printmaking',
          'Department of Textile & Wearable Arts',
          'Department of History & Art Theory',
          'Department of Visual Communication Design',
        ],
        degrees: [
          {
            title: 'Bachelor of Visual Arts (Special Painting)',
            department: 'Department of Painting',
            years: 4,
          },
          {
            title: 'Bachelor of Visual Arts (Special Ceramics)',
            department: 'Department of Ceramics',
            years: 4,
          },
          {
            title: 'Bachelor of Visual Arts (Special Multi-Disciplinary Design)',
            department: 'Department of Multi Disciplinary Design',
            years: 4,
          },
          {
            title: 'Bachelor of Visual Arts (Special Visual Communication Design)',
            department: 'Department of Visual Communication Design',
            years: 4,
          },
          {
            title: 'Bachelor of Visual Arts (Special Print-Making)',
            department: 'Department of Printmaking',
            years: 4,
          },
          {
            title: 'Bachelor of Visual Arts (Special Sculpture)',
            department: 'Department of Sculpture',
            years: 4,
          },
          {
            title: 'Bachelor of Visual Arts (Special Textile & Wearable Arts)',
            department: 'Department of Textile & Wearable Arts',
            years: 4,
          },
          {
            title: 'Bachelor of Visual Arts (Special History and Theory of Arts)',
            department: 'Department of History & Art Theory',
            years: 4,
          },
        ],
        verification: 'incomplete',
        notes: 'The Multimedia Arts degree title is not listed.',
      },
    ],
  },

  // ===========================================================================
  // Gampaha Wickramarachchi University of Indigenous Medicine
  // ===========================================================================
  {
    name: 'Gampaha Wickramarachchi University of Indigenous Medicine',
    website: 'https://gwu.ac.lk/',
    faculties: [
      {
        name: 'Faculty of Indigenous Medicine',
        sourceUrl: 'https://gwu.ac.lk/index.php/indigenous-medicine',
        departments: [
          'Department of Ayurveda Basic Principles',
          'Department of Cikitsa',
          'Department of Desheeya Cikitsa',
          'Department of Dravyaguna Vignana',
          'Department of Kaumarabhruthya and Streeroga',
          'Department of Languages',
          'Department of Rogavijnana',
          'Department of Shalyashalakya',
        ],
        degrees: [],
        verification: 'incomplete',
        notes: 'BAMS is mentioned, but no page gives the full degree title or duration.',
      },
      {
        name: 'Faculty of Indigenous Health Sciences and Technology',
        sourceUrl: 'https://gwu.ac.lk/index.php/indigenous-health-sciences-and-technology',
        departments: [
          'Department of Indigenous Health Sciences',
          'Department of Technology',
          'Department of Indigenous Medical Resources',
        ],
        degrees: [
          {
            title: 'Bachelor of Science Honours in Yoga and Parapsychology',
            department: 'Department of Indigenous Health Sciences',
          },
          {
            title: 'Bachelor of Science Honours in Health Tourism and Hospitality Management',
            department: 'Department of Indigenous Health Sciences',
          },
          {
            title: 'Bachelor of Health Science Honours in Biomedical Technology',
            department: 'Department of Technology',
          },
          {
            title: 'Bachelor of Health Science Honours in Health Information and Communication Technology',
            department: 'Department of Technology',
          },
          {
            title: 'Bachelor of Science Honours in Indigenous Medicinal Resources',
            department: 'Department of Indigenous Medical Resources',
          },
          {
            title: 'Bachelor of Health Science Honours in Indigenous Pharmaceutical Technology',
            department: 'Department of Indigenous Medical Resources',
          },
        ],
        verification: 'incomplete',
        notes: 'Durations not stated.',
      },
      {
        name: 'Faculty of Indigenous Social Sciences and Management Studies',
        sourceUrl: 'https://gwu.ac.lk/fissms/index.php',
        departments: [
          'Department of Indigenous Social Sciences',
          'Department of Management Studies',
          'Department of Information Technology',
        ],
        degrees: [
          {
            title: 'Bachelor of Science Honours in Social Studies in Indigenous Knowledge',
            department: 'Department of Indigenous Social Sciences',
            years: 4,
          },
        ],
        verification: 'incomplete',
        notes: 'A Health Service Management degree is announced as upcoming and is not listed.',
      },
    ],
  },

  // ===========================================================================
  // University of Vavuniya
  // ===========================================================================
  {
    name: 'University of Vavuniya',
    website: 'https://www.vau.ac.lk/',
    faculties: [
      {
        name: 'Faculty of Applied Science',
        sourceUrl: 'https://fas.vau.ac.lk/?page_id=186',
        departments: ['Department of Bio-science', 'Department of Physical Science'],
        degrees: [
          {
            title: 'Bachelor of Science Honours in Environmental Science',
            department: 'Department of Bio-science',
            years: 4,
          },
          {
            title: 'Bachelor of Science in Applied Mathematics and Computing',
            department: 'Department of Physical Science',
          },
          {
            title: 'Bachelor of Science Honours in Computer Science',
            department: 'Department of Physical Science',
          },
          {
            title: 'Bachelor of Science in Information Technology',
            department: 'Department of Physical Science',
          },
          {
            title: 'Bachelor of Science Honours in Information Technology',
            department: 'Department of Physical Science',
          },
        ],
        verification: 'incomplete',
        notes: 'Physical Science degree durations not stated.',
      },
      {
        name: 'Faculty of Business Studies',
        sourceUrl: 'https://fbs.vau.ac.lk/?page_id=6429',
        departments: [
          'Department of Business Economics',
          'Department of English Language Teaching',
          'Department of Finance and Accountancy',
          'Department of Human Resource Management',
          'Department of Management and Entrepreneurship',
          'Department of Marketing Management',
          'Department of Project Management',
        ],
        degrees: [
          {
            title: 'BBM Honours in Business Economics',
            department: 'Department of Business Economics',
          },
          {
            title: 'BBM Honours in Accounting and Finance',
            department: 'Department of Finance and Accountancy',
          },
          {
            title: 'BBM Honours in Human Resource Management',
            department: 'Department of Human Resource Management',
          },
          {
            title: 'BBM Honours in Marketing Management',
            department: 'Department of Marketing Management',
          },
          {
            title: 'BBM Honours in Project Management',
            department: 'Department of Project Management',
          },
        ],
        verification: 'incomplete',
        notes:
          'Durations not stated. The faculty homepage also mentions Entrepreneurship and Banking & Insurance specialisations.',
      },
      {
        name: 'Faculty of Technological Studies',
        sourceUrl: 'https://fts.vau.ac.lk/dept/index.php/degree/',
        departments: ['Department of Information and Communication Technology'],
        degrees: [
          {
            title: 'Bachelor of Information and Communication Technology (Honours)',
            department: 'Department of Information and Communication Technology',
          },
        ],
        verification: 'incomplete',
        notes: 'Duration not stated.',
      },
    ],
  },
];
