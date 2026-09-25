/**
 * Realistic structural placeholder content for Phase 1 shells.
 * No business logic — static fixtures so the shell feels like a finished product.
 */

export const student = {
  name: 'Aarav Sharma',
  goal: 'AI Engineer',
  goalTimeline: '10 months',
  goalProgress: 38,
  streakDays: 12,
  focusToday: '2h 45m',
};

export const todayPlan = [
  { id: 't1', title: 'Python: decorators & generators', meta: '45 min · Roadmap · Phase 2', done: true },
  { id: 't2', title: 'Linear algebra: vectors & matrices', meta: '40 min · Study', done: true },
  { id: 't3', title: 'ML: gradient descent intuition', meta: '55 min · Study', done: false, active: true },
  { id: 't4', title: 'Practice: 3 LeetCode easies', meta: '40 min · Practice', done: false },
];

export const skills = [
  { name: 'Python', level: 72, trend: '+6 this month' },
  { name: 'Mathematics', level: 54, trend: '+4 this month' },
  { name: 'Machine Learning', level: 31, trend: '+9 this month' },
  { name: 'SQL', level: 63, trend: '+2 this month' },
];

export const roadmapPhases = [
  { id: 'p1', title: 'Foundations', status: 'Complete', progress: 100, meta: 'Python · Math · Git' },
  { id: 'p2', title: 'Core ML', status: 'In progress', progress: 46, meta: 'Regression · Trees · Evaluation' },
  { id: 'p3', title: 'Deep Learning', status: 'Locked', progress: 0, meta: 'Neural nets · PyTorch' },
  { id: 'p4', title: 'Applied AI & Portfolio', status: 'Locked', progress: 0, meta: 'Projects · Deployment' },
];

export const opportunities = [
  { id: 'o1', title: 'ML Intern · Northwind Labs', match: 92, meta: 'Remote · Python · PyTorch', gap: 'Docker' },
  { id: 'o2', title: 'Backend Intern · Contoso', match: 84, meta: 'Hybrid · Python · PostgreSQL', gap: 'Redis' },
  { id: 'o3', title: 'AI Hackathon · Build Weekend', match: 78, meta: 'In person · Team of 4', gap: 'None' },
];

export const twinInsight = {
  title: 'Consistency is compounding',
  body: 'Your evening sessions complete 2.3× more often than morning ones. DigiTwin will keep weighting your plan toward 19:00–22:00.',
  confidence: 'High confidence · 28 sessions of evidence',
};

export const aiSuggestions = [
  'Why is Core ML my next milestone?',
  'I only have 45 minutes today — what should I do?',
  'Explain gradient descent simply',
  'Is the Northwind internship relevant for me?',
];
