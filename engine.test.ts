import { test } from 'vitest';
import assert from 'node:assert/strict';
import { analyzeSkillGap, calculateMatch, normalizeSkill, uniqueSkills, calculateProfileCompletion, uid } from '../src/App';

const stu = (o: any = {}) => ({ id: 's', email: '', name: 'S', avatarInitials: 'S', college: '', degree: '', academicYear: '', technicalSkills: [], nonTechnicalSkills: [], interests: [], experienceLevel: 'Intermediate', preferredDomains: [], preferredRoles: [], weeklyHours: 10, schedules: [], githubUrl: '', linkedinUrl: '', bio: '', onboardingCompleted: true, ...o }) as any;
const proj = (o: any = {}) => ({ id: 'p', title: 'P', description: 'A web app', problemStatement: '', domain: 'Web', requiredTechSkills: [], requiredNonTechSkills: [], experienceLevel: 'Intermediate', teamSize: 4, weeklyCommitment: 10, availabilityRequirements: [], deadline: '', collaborationMode: 'Remote', requiredRoles: [], ownerId: 'o', members: [], status: 'Open', createdAt: '', ...o }) as any;

test('normalizeSkill / uniqueSkills handle case, whitespace, blanks', () => {
  assert.equal(normalizeSkill('  Node.JS  '), 'node.js');
  assert.deepEqual(uniqueSkills(['React', 'react', ' REACT ', '', '  ', 'Node']), ['React', 'Node']);
});

test('skill gap: tech + non-tech required skills are both counted', () => {
  const g = analyzeSkillGap(proj({ requiredTechSkills: ['React'], requiredNonTechSkills: ['Design'] }), []);
  assert.deepEqual(g.allRequiredSkills, ['React', 'Design']);
  assert.equal(g.coveragePercent, 0);
});

test('skill gap: duplicates and case variants count once', () => {
  const g = analyzeSkillGap(proj({ requiredTechSkills: ['React', 'react'], requiredNonTechSkills: ['REACT'] }), []);
  assert.equal(g.allRequiredSkills.length, 1);
});

test('skill gap: aggregates team skills, whitespace/case-insensitive, and coverage is exact', () => {
  const a = stu({ id: 'a', technicalSkills: [' react '] });
  const b = stu({ id: 'b', nonTechnicalSkills: ['DESIGN'] });
  const p = proj({ requiredTechSkills: ['React', 'Python'], requiredNonTechSkills: ['Design'], members: [{ studentId: 'a' }, { studentId: 'b' }] });
  const g = analyzeSkillGap(p, [a, b]);
  assert.deepEqual(g.coveredSkills, ['React', 'Design']);
  assert.deepEqual(g.missingSkills, ['Python']);
  assert.equal(g.coveragePercent, 67);
  assert.deepEqual(g.skillOwners['React'], ['a']);
});

test('skill gap: adding a member increases coverage', () => {
  const a = stu({ id: 'a', technicalSkills: ['React'] });
  const c = stu({ id: 'c', technicalSkills: ['Python'] });
  const p = proj({ requiredTechSkills: ['React', 'Python'], members: [{ studentId: 'a' }] });
  const before = analyzeSkillGap(p, [a, c]).coveragePercent;
  const after = analyzeSkillGap({ ...p, members: [...p.members, { studentId: 'c' }] }, [a, c]).coveragePercent;
  assert.equal(before, 50);
  assert.equal(after, 100);
});

test('skill gap: no required skills => 100% and no crash; unknown member ids ignored', () => {
  assert.equal(analyzeSkillGap(proj({ members: [{ studentId: 'ghost' }] }), []).coveragePercent, 100);
});

test('match: weights sum to 100 for a perfect candidate', () => {
  const p = proj({ requiredTechSkills: ['React', 'Python'], weeklyCommitment: 10, availabilityRequirements: ['Weekends'], domain: 'Web', description: 'web app with react' });
  const s = stu({ technicalSkills: ['react', 'PYTHON'], weeklyHours: 20, schedules: ['weekends'], preferredDomains: ['web'], interests: ['Web'], experienceLevel: 'Advanced' });
  const m = calculateMatch(p, s, [s]);
  assert.deepEqual(m.breakdown, { requiredOverlap: 40, complementaryCoverage: 25, availabilityMatch: 20, interestAlignment: 10, experienceMatch: 5 });
  assert.equal(m.score, 100);
});

test('match: score equals sum of breakdown and is deterministic', () => {
  const p = proj({ requiredTechSkills: ['A', 'B', 'C'], requiredNonTechSkills: ['D'] });
  const s = stu({ technicalSkills: ['A', 'D'] });
  const m1 = calculateMatch(p, s, []);
  const m2 = calculateMatch(p, s, []);
  const b = m1.breakdown;
  assert.equal(m1.score, b.requiredOverlap + b.complementaryCoverage + b.availabilityMatch + b.interestAlignment + b.experienceMatch);
  assert.deepEqual(m1, m2);
});

test('match: complementary credit is for the TEAM gap, not just any required skill', () => {
  const owner = stu({ id: 'o', technicalSkills: ['React'] });
  const p = proj({ requiredTechSkills: ['React', 'Python'], members: [{ studentId: 'o' }] });
  const reactOnly = stu({ id: 'x', technicalSkills: ['React'] });
  const pythonOnly = stu({ id: 'y', technicalSkills: ['Python'] });
  const mx = calculateMatch(p, reactOnly, [owner, reactOnly, pythonOnly]);
  const my = calculateMatch(p, pythonOnly, [owner, reactOnly, pythonOnly]);
  assert.equal(mx.breakdown.complementaryCoverage, 0);
  assert.equal(my.breakdown.complementaryCoverage, 25);
  assert.deepEqual(my.complementarySkills, ['Python']);
  assert.equal(my.projectedCoveragePercent, 100);
  assert.equal(my.coverageGainPercent, 50);
  assert.ok(my.score > mx.score, 'gap-filler must outrank duplicate skill');
  assert.match(my.explanation, /Python/);
});

test('match: empty / missing data never yields NaN or out-of-range scores', () => {
  for (const hours of [NaN, -5, 0, 1e9, undefined as any]) {
    const m = calculateMatch(proj(), stu({ weeklyHours: hours }), []);
    assert.ok(Number.isFinite(m.score) && m.score >= 0 && m.score <= 100, `hours=${hours} -> ${m.score}`);
    assert.ok(m.breakdown.availabilityMatch >= 0 && m.breakdown.availabilityMatch <= 20);
  }
  const bare = calculateMatch(proj(), { id: 'z' } as any, []);
  assert.ok(Number.isFinite(bare.score));
});

test('match: a student with no skills does not get free skill points when skills are required', () => {
  const m = calculateMatch(proj({ requiredTechSkills: ['React'] }), stu(), []);
  assert.equal(m.breakdown.requiredOverlap, 0);
  assert.equal(m.breakdown.complementaryCoverage, 0);
});

test('match: interests use whole-word matching (Go != good/algorithm) and blank interests are ignored', () => {
  const p = proj({ description: 'A good algorithm playground', domain: 'Education' });
  assert.equal(calculateMatch(p, stu({ interests: ['Go'] }), []).breakdown.interestAlignment, 2);
  assert.equal(calculateMatch(p, stu({ interests: [''] }), []).breakdown.interestAlignment, 2);
  assert.equal(calculateMatch(p, stu({ interests: ['algorithm'] }), []).breakdown.interestAlignment, 7);
  assert.equal(calculateMatch(p, stu({ interests: ['education'], preferredDomains: ['EDUCATION'] }), []).breakdown.interestAlignment, 10);
});

test('match: schedule overlap, flexible wildcard, and hours cap', () => {
  const p = proj({ weeklyCommitment: 10, availabilityRequirements: ['Weekdays', 'Weekends'] });
  assert.equal(calculateMatch(p, stu({ weeklyHours: 10, schedules: ['weekdays', 'weekends'] }), []).breakdown.availabilityMatch, 20);
  assert.equal(calculateMatch(p, stu({ weeklyHours: 10, schedules: ['weekdays'] }), []).breakdown.availabilityMatch, 16);
  assert.equal(calculateMatch(p, stu({ weeklyHours: 10, schedules: ['Flexible'] }), []).breakdown.availabilityMatch, 20);
  assert.equal(calculateMatch(p, stu({ weeklyHours: 5, schedules: ['weekdays', 'weekends'] }), []).breakdown.availabilityMatch, 14);
  assert.equal(calculateMatch(p, stu({ weeklyHours: 100, schedules: ['weekdays', 'weekends'] }), []).breakdown.availabilityMatch, 20);
});

test('match: experience compatibility tiers', () => {
  const p = proj({ experienceLevel: 'Advanced' });
  assert.equal(calculateMatch(p, stu({ experienceLevel: 'Advanced' }), []).breakdown.experienceMatch, 5);
  assert.equal(calculateMatch(p, stu({ experienceLevel: 'Intermediate' }), []).breakdown.experienceMatch, 3);
  assert.equal(calculateMatch(p, stu({ experienceLevel: 'Beginner' }), []).breakdown.experienceMatch, 1);
  assert.equal(calculateMatch(proj({ experienceLevel: 'Beginner' }), stu({ experienceLevel: 'Advanced' }), []).breakdown.experienceMatch, 5);
});

test('profile completion: 0..100 and monotonic', () => {
  const empty = calculateProfileCompletion(stu({ name: '', weeklyHours: 0 }));
  const full = calculateProfileCompletion(stu({ name: 'A', college: 'C', degree: 'D', academicYear: '3', technicalSkills: ['x'], nonTechnicalSkills: ['y'], preferredDomains: ['d'], preferredRoles: ['r'], weeklyHours: 5, bio: 'b', githubUrl: 'g' }));
  assert.equal(empty, 0);
  assert.equal(full, 100);
});

test('uid never collides, even in a tight loop', () => {
  const ids = new Set(Array.from({ length: 5000 }, () => uid('x')));
  assert.equal(ids.size, 5000);
});
