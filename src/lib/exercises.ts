import type { Exercise } from './types';

// [id, name, group, kind, slider max (reps, seconds, or lb)]
const list: [string, string, string, Exercise['kind'], number][] = [
  ['pushup', 'Push-ups', 'Bodyweight', 'bw', 100],
  ['situp', 'Sit-ups', 'Bodyweight', 'bw', 100],
  ['pullup', 'Pull-ups', 'Bodyweight', 'bw', 40],
  ['squat', 'Squats', 'Bodyweight', 'bw', 150],
  ['dip', 'Dips', 'Bodyweight', 'bw', 50],
  ['lunge', 'Lunges', 'Bodyweight', 'bw', 100],
  ['burpee', 'Burpees', 'Bodyweight', 'bw', 60],
  ['jumpjack', 'Jumping jacks', 'Bodyweight', 'bw', 200],
  ['crunch', 'Crunches', 'Bodyweight', 'bw', 100],
  ['legraise', 'Leg raises', 'Bodyweight', 'bw', 50],
  ['chinup', 'Chin-ups', 'Bodyweight', 'bw', 40],
  ['plank', 'Plank', 'Bodyweight', 'time', 300],
  ['bench', 'Bench press', 'Free weights', 'weight', 405],
  ['bbsquat', 'Barbell squat', 'Free weights', 'weight', 495],
  ['deadlift', 'Deadlift', 'Free weights', 'weight', 585],
  ['ohp', 'Overhead press', 'Free weights', 'weight', 275],
  ['curl', 'Bicep curl', 'Free weights', 'weight', 150],
  ['row', 'Barbell row', 'Free weights', 'weight', 315],
  ['latpd', 'Lat pulldown', 'Machines', 'weight', 300],
  ['legpress', 'Leg press', 'Machines', 'weight', 800],
  ['chestpress', 'Chest press', 'Machines', 'weight', 300],
  ['cablerow', 'Seated cable row', 'Machines', 'weight', 300],
  ['legext', 'Leg extension', 'Machines', 'weight', 250],
  ['legcurl', 'Leg curl', 'Machines', 'weight', 250],
  ['shoulderpress', 'Shoulder press machine', 'Machines', 'weight', 250],
  ['pushdown', 'Triceps pushdown', 'Machines', 'weight', 150],
  ['calf', 'Calf raise machine', 'Machines', 'weight', 400],
];

export const EXERCISES: Exercise[] = list.map(([id, name, group, kind, max]) => ({ id, name, group, kind, max }));
export const GROUPS = ['Bodyweight', 'Free weights', 'Machines'];
export const DEFAULT_ROWS = ['pushup', 'situp', 'pullup', 'squat'];
/** Exercises offered as optional baselines in setup, after push-ups. */
export const BASELINE_EXTRAS = ['pullup', 'situp', 'squat', 'dip', 'plank', 'bench', 'bbsquat', 'deadlift', 'ohp', 'latpd', 'legpress', 'chestpress', 'cablerow', 'curl'];
