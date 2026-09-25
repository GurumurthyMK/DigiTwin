/** Static structural fixtures for the Phase 1 shell. No business logic. */

export const student = {
  name: 'Aarav Sharma',
  goal: 'AI Engineer',
  timeline: '10 months',
  progress: 38,
  streak: 12,
};

export const todayPlan = [
  { id: 't1', title: 'Python: decorators & generators', meta: '45 min · Phase 2', done: true },
  { id: 't2', title: 'Linear algebra: vectors', meta: '40 min · Study', done: true },
  { id: 't3', title: 'ML: gradient descent intuition', meta: '55 min · Study', done: false, active: true },
  { id: 't4', title: 'Practice: 3 problems', meta: '40 min · Practice', done: false },
];

export const skills = [
  { name: 'Python', level: 72 },
  { name: 'Mathematics', level: 54 },
  { name: 'Machine Learning', level: 31 },
  { name: 'SQL', level: 63 },
];

export const phases = [
  { id: 'p1', title: 'Foundations', status: 'Complete', progress: 100, meta: 'Python · Math · Git' },
  { id: 'p2', title: 'Core ML', status: 'In progress', progress: 46, meta: 'Regression · Trees · Evaluation' },
  { id: 'p3', title: 'Deep Learning', status: 'Locked', progress: 0, meta: 'Neural nets · PyTorch' },
  { id: 'p4', title: 'Applied AI', status: 'Locked', progress: 0, meta: 'Projects · Deployment' },
];

export const opportunities = [
  { id: 'o1', title: 'ML Intern · Northwind Labs', match: 92, meta: 'Remote · Python · PyTorch', gap: 'Docker' },
  { id: 'o2', title: 'Backend Intern · Contoso', match: 84, meta: 'Hybrid · Python · Postgres', gap: 'Redis' },
  { id: 'o3', title: 'AI Hackathon · Build Weekend', match: 78, meta: 'In person · Team of 4', gap: 'None' },
];

export const insight = {
  title: 'Consistency is compounding',
  body: 'Evening sessions complete 2.3× more often than morning ones. Your plan leans into 19:00–22:00.',
};
