export function getSampleSubjects() {
  const now = new Date().toISOString();
  return [
    {
      id: 'sample-dsa',
      name: 'Data Structures & Algorithms',
      code: 'CS301',
      conducted: 42,
      attended: 38,
      color: '#6366f1',
      updatedAt: now,
    },
    {
      id: 'sample-dbms',
      name: 'Database Management Systems',
      code: 'CS302',
      conducted: 36,
      attended: 27,
      color: '#3b82f6',
      updatedAt: now,
    },
    {
      id: 'sample-os',
      name: 'Operating Systems',
      code: 'CS303',
      conducted: 38,
      attended: 26,
      color: '#f43f5e',
      updatedAt: now,
    },
    {
      id: 'sample-cn',
      name: 'Computer Networks',
      code: 'CS304',
      conducted: 32,
      attended: 29,
      color: '#10b981',
      updatedAt: now,
    },
    {
      id: 'sample-se',
      name: 'Software Engineering',
      code: 'CS305',
      conducted: 28,
      attended: 20,
      color: '#f59e0b',
      updatedAt: now,
    },
    {
      id: 'sample-ml',
      name: 'Machine Learning Basics',
      code: 'AI306',
      conducted: 24,
      attended: 15,
      color: '#8b5cf6',
      updatedAt: now,
    },
  ];
}
