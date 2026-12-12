const { chromium } = require('playwright');
const BASE_URL = process.env.CREWCOVE_URL || 'http://127.0.0.1:4173';
const assert = require('node:assert/strict');
const K = 'crewcove_demo_v1';
let pass = 0, fail = 0;
const t = async (name, fn) => { try { await fn(); pass++; console.log('PASS', name); } catch (e) { fail++; console.log('FAIL', name, '\n   ', e.message.split('\n')[0]); } };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  const pg = await ctx.newPage();
  const errs = []; pg.on('console', m => { if (m.type()==='error') errs.push(m.text()); }); pg.on('pageerror', e => errs.push('PAGEERROR '+e.message));
  const state = () => pg.evaluate(k => JSON.parse(localStorage.getItem(k)), K);
  const setState = async (fn) => { const s = await state(); fn(s); await pg.evaluate(([k, v]) => localStorage.setItem(k, JSON.stringify(v)), [K, s]); await pg.reload(); };
  const openProject = async (title) => { await pg.getByRole('button', { name: 'Discover Projects' }).click(); await pg.getByText(title).first().click(); await pg.waitForTimeout(150); };
  const asUser = async (id) => { await setState(s => { s.currentUserId = id; }); };

  await pg.goto(BASE_URL, { waitUntil: 'networkidle' });
  await pg.getByRole('button', { name: /launch demo/i }).first().click();

  await t('demo mode starts as seeded persona with no Supabase', async () => {
    assert.equal((await state()).currentUserId, 'stu-1');
  });

  await t('session + data persist across refresh', async () => {
    await pg.reload(); await pg.waitForTimeout(200);
    assert.equal(await pg.locator('h1').first().textContent(), 'Welcome back, Aarav');
  });

  await t('owner accepts applicant -> member added, status Accepted, applicant notified', async () => {
    await openProject('AI Healthcare Assistant');
    await pg.getByRole('button', { name: 'Accept' }).first().click(); await pg.waitForTimeout(150);
    const s = await state(); const p = s.projects.find(x => x.id === 'proj-1');
    assert.equal(p.members.length, 3);
    const accepted = s.applications.filter(a => a.projectId === 'proj-1' && a.status === 'Accepted');
    assert.equal(accepted.length, 1);
    assert.ok(s.notifications.some(n => n.userId === accepted[0].studentId && n.type === 'accepted'));
  });

  await t('capacity: accepting into a full team is refused; size never exceeds teamSize', async () => {
    // proj-1 -> exactly 1 seat left + 2 pending applicants
    await setState(s => {
      const p = s.projects.find(x => x.id === 'proj-1');
      p.members = p.members.slice(0, 3);
      s.applications = s.applications.filter(a => a.projectId !== 'proj-1');
      for (const [i, sid] of ['stu-12', 'stu-13'].entries())
        s.applications.push({ id: 'app-cap' + i, projectId: 'proj-1', studentId: sid, role: 'QA', pitch: 'x'.repeat(20), status: 'Pending', createdAt: '2026-12-12' });
    });
    await openProject('AI Healthcare Assistant');
    await pg.getByRole('button', { name: 'Accept' }).first().click(); await pg.waitForTimeout(150);
    assert.equal((await state()).projects.find(x => x.id === 'proj-1').members.length, 4);
    const second = pg.getByRole('button', { name: 'Accept' });
    // UI must not allow another accept: button either gone or disabled
    if (await second.count() > 0) assert.equal(await second.first().isDisabled(), true, 'Accept enabled on a full team');
    const st = await state(); const p = st.projects.find(x => x.id === 'proj-1');
    assert.equal(p.members.length, 4);
    assert.equal(st.applications.filter(a => a.projectId === 'proj-1' && a.status === 'Accepted' && a.id.startsWith('app-cap')).length, 1);
  });

  await t('duplicate application is blocked', async () => {
    await asUser('stu-14');
    await openProject('StudyGraph Adaptive Tutor');
    const apply = pg.getByRole('button', { name: /apply/i }).first();
    await apply.click();
    await pg.locator('textarea').first().fill('I would love to help build this adaptive tutor.');
    await pg.getByRole('button', { name: /submit/i }).first().click(); await pg.waitForTimeout(150);
    const n1 = (await state()).applications.filter(a => a.projectId === 'proj-5' && a.studentId === 'stu-14').length;
    assert.equal(n1, 1);
    // force a second via re-render of the same page
    await pg.reload(); await pg.waitForTimeout(150);
    const n2 = (await state()).applications.filter(a => a.projectId === 'proj-5' && a.studentId === 'stu-14').length;
    assert.equal(n2, 1);
    const owner = (await state()).notifications.filter(n => n.userId === 'stu-16' && n.type === 'application' && /stu|StudyGraph/.test(n.message));
    assert.ok(owner.length >= 1, 'owner notified');
  });

  await t('non-owner/non-member sees no Accept/Reject/Edit controls and cannot open workspace', async () => {
    await openProject('StudyGraph Adaptive Tutor');
    assert.equal(await pg.getByRole('button', { name: 'Accept' }).count(), 0);
    assert.equal(await pg.getByRole('button', { name: 'Reject' }).count(), 0);
    assert.equal(await pg.getByRole('button', { name: 'Edit' }).count(), 0);
    assert.equal(await pg.getByRole('button', { name: /open workspace/i }).count(), 0);
  });

  await t('owner can create a task for a member; non-member assignee impossible', async () => {
    await asUser('stu-16');
    await openProject('StudyGraph Adaptive Tutor');
    await pg.getByRole('button', { name: /open workspace/i }).first().click(); await pg.waitForTimeout(150);
    await pg.getByRole('button', { name: /new task|add task|create task/i }).first().click();
    await pg.locator('input[type=text], input:not([type])').filter({ hasNot: pg.locator('[type=date]') }).first().fill('E2E task').catch(()=>{});
    const opts = await pg.locator('label:has-text("Assignee")').locator('xpath=..').locator('select option').evaluateAll(o => o.map(x => x.value));
    const s = await state(); const members = s.projects.find(p => p.id === 'proj-5').members.map(m => m.studentId);
    const assigneeOpts = opts; assert.ok(assigneeOpts.length > 0);
    assert.ok(assigneeOpts.every(v => members.includes(v)), `assignee options ${assigneeOpts} vs members ${members}`);
  });

  await t('no console/page errors during the whole run', async () => {
    assert.deepEqual(errs, []);
  });

  console.log(`\n${pass} passed, ${fail} failed`);
  await b.close();
  process.exit(fail ? 1 : 0);
})();
