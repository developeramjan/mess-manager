import { isSupabaseConfigured } from './config.js';
import { getSupabase, signInWithGoogle, signOutSupabase } from './supabaseClient.js';
import {
  addBazarExpense,
  addDeposit,
  addFixedExpense,
  adminFetchAllExitRequests,
  adminFetchAllMesses,
  adminReviewExitRequest,
  adminReviewMess,
  assignMonthlyManager,
  cancelExitRequest,
  createNotification,
  deleteBazarExpense,
  deleteDeposit,
  deleteFixedExpense,
  deleteNotification,
  disableDemoMode,
  enableDemoMode,
  fetchActiveMessesDirectory,
  fetchMessWorkspaceData,
  fetchMyMesses,
  fetchSessionContext,
  getDemoRole,
  isDemoMode,
  managerAddMember,
  managerRequestRemoveMember,
  managerReviewExitRequest,
  managerReviewMealOffRequest,
  managerReviewMealSubmission,
  markNotificationsRead,
  memberCancelMealOffRequest,
  memberReopenMeals,
  memberRequestExitOrTransfer,
  memberSubmitDailyMeal,
  memberSubmitMealOffRequest,
  registerMess,
  requestJoinMess,
  requestJoinMessById,
  resetDemoDb,
  reviewMemberJoinRequest,
  saveDailyMealsBatch,
  switchDemoRole,
  updateMessInfo,
  updateMessMember,
  updateMyProfile,
} from './api.js';
import { computeMonthlyAccounting } from './calculations.js';
import {
  renderAdminView,
  renderAppShell,
  renderAuthScreen,
  renderBazarView,
  renderDashboardView,
  renderDepositsView,
  renderExpensesView,
  renderHouseRentView,
  renderManagersView,
  renderMealsView,
  renderMembersView,
  renderNoticesView,
  renderOnboardingScreen,
  renderSummaryView,
} from './components.js';
import {
  addDays,
  addMonths,
  copyToClipboard,
  escapeHtml,
  exportToCsv,
  formatDateBn,
  formatMeal,
  formatMoney,
  formatMonthBn,
  getCurrentDhakaMonth,
  getTodayDhakaDate,
  getTomorrowDhakaDate,
  showToast,
} from './utils.js';

// ============================================================================
// APPLICATION STATE
// ============================================================================
const state = {
  user: null,
  profile: null,
  isSuperAdmin: false,
  myMesses: [],
  activeMessId: null,
  workspace: null,
  accounting: null,
  adminMesses: [],
  adminExitRequests: [],
  selectedMonth: getCurrentDhakaMonth(),
  selectedMealDate: getTodayDhakaDate(),
  mealTab: 'daily', // 'daily' | 'submit' | 'off' | 'approvals' | 'matrix'
  liveMealDay: 'today', // 'today' | 'tomorrow'
  noticeBoardTab: 'all', // 'all' | 'members' | 'meals' | 'money' | 'bazar' | 'general'
  depositFilter: 'all', // 'all' | 'meal' | 'fixed'
  activeView: 'dashboard',
  forceOnboarding: false,
  activeMessesDirectory: [],
  onboardingTab: 'browse',
  dirSearch: '',
  dirOnlyAvailable: false,
};

// ============================================================================
// THEME MANAGEMENT
// ============================================================================
function initTheme() {
  const saved = localStorage.getItem('mess_theme');
  const preferred =
    saved || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  document.documentElement.setAttribute('data-theme', preferred);
}

function toggleTheme() {
  const cur = document.documentElement.getAttribute('data-theme');
  const next = cur === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('mess_theme', next);
}

// ============================================================================
// NATIVE MODAL CONTROLLER
// ============================================================================
const modalEl = document.getElementById('app-modal');
const modalTitleEl = document.getElementById('modal-title');
const modalBodyEl = document.getElementById('modal-body');
const modalFooterEl = document.getElementById('modal-footer');

document.getElementById('modal-close-btn')?.addEventListener('click', () => closeModal());
modalEl?.addEventListener('click', (e) => {
  if (e.target === modalEl) closeModal();
});

function openModal(title, bodyHtml, footerHtml = '', wide = false) {
  modalEl.classList.toggle('modal-wide', Boolean(wide));
  modalTitleEl.textContent = title;
  modalBodyEl.innerHTML = bodyHtml;
  if (footerHtml) {
    modalFooterEl.innerHTML = footerHtml;
    modalFooterEl.classList.remove('hidden');
  } else {
    modalFooterEl.innerHTML = '';
    modalFooterEl.classList.add('hidden');
  }
  if (!modalEl.open) modalEl.showModal();
}

function closeModal() {
  if (modalEl?.open) modalEl.close();
}

// ============================================================================
// DEMO BANNER SYNC
// ============================================================================
function syncDemoBanner() {
  const banner = document.getElementById('demo-banner');
  if (!banner) return;
  if (isDemoMode()) {
    banner.classList.remove('hidden');
    document.body.classList.add('has-demo-banner');
    const role = getDemoRole();
    banner.querySelectorAll('[data-demo-role]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.demoRole === role);
    });
  } else {
    banner.classList.add('hidden');
    document.body.classList.remove('has-demo-banner');
  }
}

document.getElementById('demo-banner')?.addEventListener('click', async (e) => {
  const roleBtn = e.target.closest('[data-demo-role]');
  if (roleBtn) {
    switchDemoRole(roleBtn.dataset.demoRole);
    state.forceOnboarding = false;
    if (roleBtn.dataset.demoRole === 'admin') {
      state.activeView = 'admin';
      state.activeMessId = null;
      state.workspace = null;
    } else if (state.activeView === 'admin') {
      state.activeView = 'dashboard';
    }
    await bootstrapApp();
    showToast(`ডেমো রোল পরিবর্তিত: ${roleBtn.textContent}`, 'info');
    return;
  }
  if (e.target.id === 'demo-reset-btn') {
    resetDemoDb();
    await bootstrapApp();
    showToast('ডেমো ডেটা রিসেট করা হয়েছে।', 'success');
    return;
  }
  if (e.target.id === 'demo-exit-btn') {
    disableDemoMode();
    state.user = null;
    state.profile = null;
    state.workspace = null;
    syncDemoBanner();
    render();
  }
});

// ============================================================================
// BOOTSTRAP & DATA LOADING
// ============================================================================
let bootstrapPromise = null;

async function bootstrapApp() {
  if (bootstrapPromise) return bootstrapPromise;
  bootstrapPromise = _doBootstrap().finally(() => {
    bootstrapPromise = null;
  });
  return bootstrapPromise;
}

async function _doBootstrap() {
  syncDemoBanner();
  try {
    const ctx = await fetchSessionContext();
    if (!ctx) {
      state.user = null;
      state.profile = null;
      state.workspace = null;
      render();
      return;
    }

    state.user = ctx.user;
    state.profile = ctx.profile;
    state.isSuperAdmin = ctx.isSuperAdmin;

    // Super Admin is completely separate from mess memberships/seats
    if (state.isSuperAdmin) {
      state.myMesses = [];
      state.forceOnboarding = false;
      [state.adminMesses, state.adminExitRequests] = await Promise.all([
        adminFetchAllMesses(),
        adminFetchAllExitRequests(),
      ]);
      if (state.activeMessId && state.activeView !== 'admin') {
        await loadWorkspace();
      } else {
        state.activeMessId = null;
        state.workspace = null;
        state.accounting = null;
        state.activeView = 'admin';
      }
      render();
      return;
    }

    state.myMesses = await fetchMyMesses(state.user.id);

    const activeEligible = state.myMesses.filter(
      (x) => x.mess.status === 'active' && x.membership.status === 'active'
    );

    if (activeEligible.length > 0) {
      const stillValid = activeEligible.some((x) => x.mess.id === state.activeMessId);
      if (!stillValid) {
        const savedMess = localStorage.getItem('mess_last_active_id');
        const matched = activeEligible.find((x) => x.mess.id === savedMess);
        state.activeMessId = matched ? matched.mess.id : activeEligible[0].mess.id;
      }
      await loadWorkspace();
    } else {
      state.activeMessId = null;
      state.workspace = null;
      state.accounting = null;
    }

    if (!state.activeMessId || state.forceOnboarding) {
      state.activeMessesDirectory = await fetchActiveMessesDirectory(state.user.id);
    }

    render();
  } catch (err) {
    console.error(err);
    showToast(err.message || 'ডেটা লোড করতে সমস্যা হয়েছে।', 'error');
    render();
  }
}

async function loadWorkspace() {
  if (!state.activeMessId || !state.user) return;
  localStorage.setItem('mess_last_active_id', state.activeMessId);

  const ws = await fetchMessWorkspaceData(
    state.activeMessId,
    state.selectedMonth,
    state.user.id
  );
  state.workspace = ws;
  state.accounting = computeMonthlyAccounting({
    mess: ws.mess,
    members: ws.members,
    meals: ws.meals,
    bazar: ws.bazar,
    deposits: ws.deposits,
    fixedExpenses: ws.fixedExpenses,
  });

  // Ensure selectedMealDate falls inside selectedMonth
  if (!state.selectedMealDate.startsWith(state.selectedMonth)) {
    const today = getTodayDhakaDate();
    state.selectedMealDate = today.startsWith(state.selectedMonth)
      ? today
      : `${state.selectedMonth}-01`;
  }
}

// ============================================================================
// MAIN RENDERER
// ============================================================================
function render() {
  const root = document.getElementById('app');
  if (!root) return;

  if (!state.user) {
    root.innerHTML = renderAuthScreen();
    bindGlobalEvents();
    return;
  }

  // If user wants Onboarding OR has no active mess and isn't opening Super Admin
  if (state.forceOnboarding || (!state.workspace && state.activeView !== 'admin')) {
    root.innerHTML = renderOnboardingScreen(state);
    bindGlobalEvents();
    return;
  }

  let viewHtml = '';
  if (state.activeView === 'admin' && state.isSuperAdmin) {
    viewHtml = renderAdminView(state);
  } else if (state.workspace) {
    switch (state.activeView) {
      case 'meals':
        viewHtml = renderMealsView(state);
        break;
      case 'bazar':
        viewHtml = renderBazarView(state);
        break;
      case 'deposits':
        viewHtml = renderDepositsView(state);
        break;
      case 'rent':
        viewHtml = renderHouseRentView(state);
        break;
      case 'expenses':
      case 'bills':
        viewHtml = renderExpensesView(state);
        break;
      case 'summary':
        viewHtml = renderSummaryView(state);
        break;
      case 'members':
        viewHtml = renderMembersView(state);
        break;
      case 'managers':
        viewHtml = renderManagersView(state);
        break;
      case 'notices':
        viewHtml = renderNoticesView(state);
        break;
      case 'dashboard':
      default:
        viewHtml = renderDashboardView(state);
        break;
    }
  } else {
    root.innerHTML = renderOnboardingScreen(state);
    bindGlobalEvents();
    return;
  }

  root.innerHTML = renderAppShell(state, viewHtml);
  bindGlobalEvents();
}

// ============================================================================
// MODAL FORMS (BAZAR, DEPOSIT, FIXED BILL, NOTICE, PROFILE, EDIT MEMBER/MESS)
// ============================================================================
function openActionModal(type, extraId = null) {
  const ws = state.workspace;
  const activeMembers = ws ? ws.members.filter((m) => m.status === 'active') : [];
  const today = getTodayDhakaDate();
  const defaultDate = today.startsWith(state.selectedMonth) ? today : `${state.selectedMonth}-01`;

  if (type === 'submit-my-meal') {
    const today = getTodayDhakaDate();
    const myTodaySub = (ws?.mealSubmissions || []).find(
      (s) => s.user_id === state.profile.id && s.meal_date === today
    );
    openModal(
      '📝 আজকে আমার গৃহীত মিল জমা দিন',
      `
      <div class="alert alert-info" style="margin-bottom:14px;">
        <span>ℹ️</span>
        <div style="font-size:0.85rem;">
          আপনি কয়টা মিল খেলেন তা লিখে জমা দিন। ম্যানেজার যাচাই করে অ্যাপ্রুভ (অথবা প্রয়োজনে সংশোধন) করলেই এটি চূড়ান্ত হিসাবে সেভ হবে।
        </div>
      </div>
      <form id="modal-form-submit-my-meal" class="form-grid">
        <div class="form-group">
          <label class="form-label">তারিখ *</label>
          <input class="form-input" type="date" name="mealDate" required max="${today}" value="${today}" />
        </div>
        <div class="form-group">
          <label class="form-label">সকালের মিল</label>
          <input class="form-input" type="number" step="0.5" min="0" max="20" name="breakfast" value="${myTodaySub ? myTodaySub.breakfast : 0.5}" />
        </div>
        <div class="form-group">
          <label class="form-label">দুপুরের মিল</label>
          <input class="form-input" type="number" step="0.5" min="0" max="20" name="lunch" value="${myTodaySub ? myTodaySub.lunch : 1}" />
        </div>
        <div class="form-group">
          <label class="form-label">রাতের মিল</label>
          <input class="form-input" type="number" step="0.5" min="0" max="20" name="dinner" value="${myTodaySub ? myTodaySub.dinner : 1}" />
        </div>
        <div class="form-group">
          <label class="form-label">গেস্ট মিল (যদি থাকে)</label>
          <input class="form-input" type="number" step="0.5" min="0" max="50" name="guestMeal" value="${myTodaySub ? myTodaySub.guest_meal : 0}" />
        </div>
        <div class="form-group">
          <label class="form-label">মন্তব্য (ঐচ্ছিক)</label>
          <input class="form-input" name="note" placeholder="যেমন: রাতে গেস্ট ছিল" value="${escapeHtml(myTodaySub?.note || '')}" />
        </div>
        <div class="form-group full" style="display:flex;flex-direction:row;justify-content:flex-end;gap:10px;">
          <button type="button" class="btn btn-secondary" data-close-modal>বাতিল</button>
          <button type="submit" class="btn btn-primary">📩 অ্যাপ্রুভালের জন্য জমা দিন</button>
        </div>
      </form>
      `
    );
  } else if (type === 'meal-off') {
    const today = getTodayDhakaDate();
    const tomorrow = getTomorrowDhakaDate();
    const dayAfterTomorrow = addDays(tomorrow, 1);
    const defaultResumeDate = addDays(dayAfterTomorrow, 1);
    const myFutureOffs = (ws?.upcomingMealOffs || []).filter(
      (o) => o.user_id === state.profile.id && o.meal_date > today
    );

    const reopenSectionHtml = myFutureOffs.length
      ? `
        <div style="border:1px solid var(--success);border-radius:12px;padding:14px;margin-bottom:16px;background:var(--surface-2);">
          <div style="font-weight:700;margin-bottom:8px;">✅ আপনার অ্যাপ্রুভড বন্ধ মিল চালু করুন (${myFutureOffs.length} দিন)</div>
          <form id="modal-form-reopen-meals" class="stack" style="gap:10px;">
            <label style="display:flex;align-items:center;gap:8px;padding:9px 11px;border-radius:8px;background:var(--success-bg);border:1px solid var(--success);cursor:pointer;font-weight:700;font-size:0.9rem;">
              <input type="checkbox" data-reopen-all style="width:17px;height:17px;accent-color:var(--success);" />
              <span>সব বন্ধ মিল পুনরায় চালু করুন (টিক দিয়ে সেভ দিন)</span>
            </label>
            <div style="display:flex;flex-wrap:wrap;gap:8px;">
              ${myFutureOffs
                .map(
                  (o) => `
                <label style="display:inline-flex;align-items:center;gap:6px;padding:6px 10px;border:1px solid var(--border);border-radius:8px;background:var(--surface);cursor:pointer;font-size:0.84rem;font-weight:600;">
                  <input type="checkbox" name="reopenDates" value="${escapeHtml(o.meal_date)}" style="accent-color:var(--success);" />
                  <span>${formatDateBn(o.meal_date)}</span>
                </label>
              `
                )
                .join('')}
            </div>
            <div>
              <button type="submit" class="btn btn-success btn-sm">💾 মিল চালু সেভ করুন</button>
            </div>
          </form>
        </div>
      `
      : '';

    openModal(
      '🔕 মিল বন্ধের অনুরোধ (ম্যানেজার অ্যাপ্রুভালসহ)',
      `
      <div class="alert alert-important" style="margin-bottom:14px;">
        <span>⏰</span>
        <div style="font-size:0.85rem;">
          চলমান দিন (<strong>${formatDateBn(today)}</strong>) পরিবর্তন করা যাবে না। কতদিন বন্ধ থাকবে এবং <strong>কোন বেলা থেকে চালু হবে</strong> তা সেট করে পাঠান — ম্যানেজার অ্যাপ্রুভ করলে কার্যকর হবে।
        </div>
      </div>
      ${reopenSectionHtml}
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px;">
        <button type="button" class="btn btn-secondary btn-sm" data-off-days="1" data-target-form="modal-form-meal-off">১ দিন</button>
        <button type="button" class="btn btn-primary btn-sm" data-off-days="2" data-target-form="modal-form-meal-off">২ দিন ✓</button>
        <button type="button" class="btn btn-secondary btn-sm" data-off-days="3" data-target-form="modal-form-meal-off">৩ দিন</button>
        <button type="button" class="btn btn-secondary btn-sm" data-off-days="7" data-target-form="modal-form-meal-off">৭ দিন</button>
      </div>
      <form id="modal-form-meal-off" class="form-grid">
        <div class="form-group">
          <label class="form-label">বন্ধ শুরু (সর্বনিম্ন আগামীকাল) *</label>
          <input class="form-input" type="date" name="startDate" required min="${tomorrow}" value="${tomorrow}" />
        </div>
        <div class="form-group">
          <label class="form-label">কোন বেলা থেকে বন্ধ? *</label>
          <select class="form-select" name="startSlot">
            <option value="breakfast" selected>সকাল থেকে</option>
            <option value="lunch">দুপুর থেকে</option>
            <option value="dinner">রাত থেকে</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">বন্ধ শেষ তারিখ *</label>
          <input class="form-input" type="date" name="endDate" required min="${tomorrow}" value="${dayAfterTomorrow}" />
        </div>
        <div class="form-group">
          <label class="form-label">পুনরায় চালু হওয়ার তারিখ *</label>
          <input class="form-input" type="date" name="resumeDate" required min="${tomorrow}" value="${defaultResumeDate}" />
        </div>
        <div class="form-group full">
          <label class="form-label">কোন বেলা থেকে পুনরায় চালু হবে? *</label>
          <select class="form-select" name="resumeSlot">
            <option value="breakfast" selected>সকাল থেকে চালু হবে</option>
            <option value="lunch">দুপুর থেকে চালু হবে (সকাল বন্ধ থাকবে)</option>
            <option value="dinner">রাত থেকে চালু হবে (সকাল ও দুপুর বন্ধ)</option>
          </select>
        </div>
        <div class="form-group full">
          <label class="form-label">কারণ (ঐচ্ছিক)</label>
          <input class="form-input" name="reason" placeholder="যেমন: বাড়ি যাচ্ছি, দাওয়াত আছে..." />
        </div>
        <div class="form-group full" style="display:flex;flex-direction:row;justify-content:flex-end;gap:10px;">
          <button type="button" class="btn btn-secondary" data-close-modal>বাতিল</button>
          <button type="submit" class="btn btn-danger">📩 অনুরোধ পাঠান</button>
        </div>
      </form>
      `
    );
  } else if (type === 'bazar') {
    openModal(
      '🛒 নতুন বাজার খরচ যোগ করুন',
      `
      <form id="modal-form-bazar" class="form-grid">
        <div class="form-group">
          <label class="form-label">তারিখ *</label>
          <input class="form-input" type="date" name="expense_date" required value="${defaultDate}" />
        </div>
        <div class="form-group">
          <label class="form-label">ক্যাটাগরি *</label>
          <select class="form-select" name="category">
            <option value="দৈনিক বাজার">দৈনিক বাজার</option>
            <option value="চাল ও তেল">চাল ও তেল</option>
            <option value="মসলা ও মুদি">মসলা ও মুদি</option>
            <option value="স্পেশাল ফিস্ট">স্পেশাল ফিস্ট</option>
            <option value="অন্যান্য খাবার">অন্যান্য খাবার</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">বাজারকারী সদস্য *</label>
          <select class="form-select" name="shopper_id" required>
            ${activeMembers
              .map(
                (m) =>
                  `<option value="${escapeHtml(m.user_id)}" ${m.user_id === state.profile.id ? 'selected' : ''}>${escapeHtml(m.profile?.full_name || 'সদস্য')}</option>`
              )
              .join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">মোট খরচ (টাকা) *</label>
          <input class="form-input" type="number" step="0.01" min="1" name="amount" required placeholder="যেমন: 1450" />
        </div>
        <div class="form-group full">
          <label class="form-label">কী কী কেনা হয়েছে? *</label>
          <textarea class="form-textarea" name="items_description" required placeholder="যেমন: মাছ ২ কেজি, আলু, পেঁয়াজ, ডিম ২ হালি, সবজি..."></textarea>
        </div>
        <div class="form-group full" style="display:flex;flex-direction:row;justify-content:flex-end;gap:10px;">
          <button type="button" class="btn btn-secondary" data-close-modal>বাতিল</button>
          <button type="submit" class="btn btn-primary">💾 বাজার সেভ করুন</button>
        </div>
      </form>
      `
    );
  } else if (type === 'deposit') {
    const preType = extraId === 'fixed' ? 'fixed' : 'meal';
    openModal(
      '💵 সদস্যের টাকা জমা যোগ করুন',
      `
      <form id="modal-form-deposit" class="form-grid">
        <div class="form-group">
          <label class="form-label">সদস্য *</label>
          <select class="form-select" name="user_id" required>
            ${activeMembers
              .map(
                (m) => `<option value="${escapeHtml(m.user_id)}">${escapeHtml(m.profile?.full_name || 'সদস্য')}</option>`
              )
              .join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">জমার খাত *</label>
          <select class="form-select" name="deposit_type" required>
            <option value="meal" ${preType === 'meal' ? 'selected' : ''}>ম্যানেজারকে জমা</option>
            <option value="fixed" ${preType === 'fixed' ? 'selected' : ''}>বাসা ভাড়া</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">তারিখ *</label>
          <input class="form-input" type="date" name="deposit_date" required value="${defaultDate}" />
        </div>
        <div class="form-group">
          <label class="form-label">মাধ্যম</label>
          <select class="form-select" name="payment_method">
            <option value="নগদ">নগদ</option>
            <option value="বিকাশ">বিকাশ</option>
            <option value="নগদ (MFS)">নগদ (MFS)</option>
            <option value="রকেট">রকেট</option>
            <option value="ব্যাংক">ব্যাংক</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">টাকার পরিমাণ *</label>
          <input class="form-input" type="number" step="0.01" min="1" name="amount" required placeholder="যেমন: 3000" />
        </div>
        <div class="form-group">
          <label class="form-label">নোট (ঐচ্ছিক)</label>
          <input class="form-input" name="note" placeholder="যেমন: ১ম কিস্তি" />
        </div>
        <div class="form-group full" style="display:flex;flex-direction:row;justify-content:flex-end;gap:10px;">
          <button type="button" class="btn btn-secondary" data-close-modal>বাতিল</button>
          <button type="submit" class="btn btn-primary">💾 জমা সেভ করুন</button>
        </div>
      </form>
      `
    );
  } else if (type === 'fixed') {
    const hasKhala = Boolean(ws.mess?.has_khala);
    openModal(
      '⚡ মেসের ইউটিলিটি / অন্যান্য খরচ যোগ করুন',
      `
      <form id="modal-form-fixed" class="form-grid">
        <div class="form-group">
          <label class="form-label">খরচের খাত *</label>
          <select class="form-select" name="category">
            <option value="বিদ্যুৎ বিল">বিদ্যুৎ বিল</option>
            <option value="গ্যাস বিল">গ্যাস বিল</option>
            <option value="পানির বিল">পানির বিল</option>
            <option value="ওয়াইফাই বিল">ওয়াইফাই বিল</option>
            ${hasKhala ? '<option value="বুয়া / খালা বিল">বুয়া / খালা বিল</option>' : ''}
            <option value="ময়লা ও সার্ভিস">ময়লা ও সার্ভিস</option>
            <option value="অন্যান্য বিল">অন্যান্য বিল</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">তারিখ *</label>
          <input class="form-input" type="date" name="expense_date" required value="${defaultDate}" />
        </div>
        <div class="form-group full">
          <label class="form-label">বিবরণ / শিরোনাম *</label>
          <input class="form-input" name="title" required placeholder="যেমন: বিদ্যুৎ মিটার রিচার্জ বা গ্যাস বিল" />
        </div>
        <div class="form-group">
          <label class="form-label">মোট টাকা *</label>
          <input class="form-input" type="number" step="0.01" min="1" name="amount" required placeholder="যেমন: 2500" />
        </div>
        <div class="form-group">
          <label class="form-label">ভাগের ধরন *</label>
          <select class="form-select" name="split_type" id="fixed-split-type">
            <option value="equal">সবার মাঝে সমান ভাগ</option>
            <option value="individual">নির্দিষ্ট একজনের খরচ</option>
          </select>
        </div>
        <div class="form-group full hidden" id="fixed-target-wrap">
          <label class="form-label">কোন সদস্যের খরচ?</label>
          <select class="form-select" name="target_user_id">
            ${activeMembers
              .map(
                (m) => `<option value="${escapeHtml(m.user_id)}">${escapeHtml(m.profile?.full_name || 'সদস্য')} (${escapeHtml(m.room_no || '')})</option>`
              )
              .join('')}
          </select>
        </div>
        <div class="form-group full">
          <label class="form-label">নোট (ঐচ্ছিক)</label>
          <input class="form-input" name="note" placeholder="অতিরিক্ত তথ্য..." />
        </div>
        <div class="form-group full" style="display:flex;flex-direction:row;justify-content:flex-end;gap:10px;">
          <button type="button" class="btn btn-secondary" data-close-modal>বাতিল</button>
          <button type="submit" class="btn btn-primary">💾 খরচ সেভ করুন</button>
        </div>
      </form>
      `
    );
    document.getElementById('fixed-split-type')?.addEventListener('change', (ev) => {
      document
        .getElementById('fixed-target-wrap')
        ?.classList.toggle('hidden', ev.target.value !== 'individual');
    });
  } else if (type === 'notice') {
    const defaultCat = extraId || (state.noticeBoardTab !== 'all' ? state.noticeBoardTab : 'general');
    openModal(
      '🔔 নতুন নোটিশ পোস্ট করুন',
      `
      <form id="modal-form-notice" class="form-grid">
        <div class="form-group full">
          <label class="form-label">কোন বোর্ডে নোটিশটি যাবে? *</label>
          <select class="form-select" name="category">
            <option value="members" ${defaultCat === 'members' ? 'selected' : ''}>👥 নতুন সদস্য বোর্ড</option>
            <option value="meals" ${defaultCat === 'meals' ? 'selected' : ''}>🍛 খাবার ও মিল বোর্ড</option>
            <option value="money" ${defaultCat === 'money' ? 'selected' : ''}>💵 টাকা-পয়সা ও বিল বোর্ড</option>
            <option value="bazar" ${defaultCat === 'bazar' ? 'selected' : ''}>🛒 বাজার বোর্ড</option>
            <option value="general" ${defaultCat === 'general' ? 'selected' : ''}>📢 সাধারণ ও জরুরি বোর্ড</option>
          </select>
        </div>
        <div class="form-group full">
          <label class="form-label">শিরোনাম *</label>
          <input class="form-input" name="title" required placeholder="যেমন: জরুরি: ৫ তারিখের মধ্যে টাকা জমা দিন" />
        </div>
        <div class="form-group">
          <label class="form-label">গুরুত্ব *</label>
          <select class="form-select" name="priority">
            <option value="important">📌 গুরুত্বপূর্ণ</option>
            <option value="urgent">🚨 জরুরি (সবার ড্যাশবোর্ডে হাইলাইট হবে)</option>
            <option value="normal">ℹ️ সাধারণ</option>
          </select>
        </div>
        <div class="form-group" style="justify-content:flex-end;">
          <label style="display:flex;align-items:center;gap:8px;cursor:pointer;padding:8px 0;">
            <input type="checkbox" name="is_pinned" checked />
            <span>ড্যাশবোর্ডের উপরে পিন করে রাখুন</span>
          </label>
        </div>
        <div class="form-group full">
          <label class="form-label">বিস্তারিত বার্তা *</label>
          <textarea class="form-textarea" name="message" required placeholder="মেসের সকল সদস্যের জন্য বিস্তারিত লিখুন..."></textarea>
        </div>
        <div class="form-group full" style="display:flex;flex-direction:row;justify-content:flex-end;gap:10px;">
          <button type="button" class="btn btn-secondary" data-close-modal>বাতিল</button>
          <button type="submit" class="btn btn-primary">📢 নোটিশ প্রকাশ করুন</button>
        </div>
      </form>
      `
    );
  } else if (type === 'profile') {
    const p = state.profile;
    openModal(
      '⚙️ আমার প্রোফাইল আপডেট করুন',
      `
      <form id="modal-form-profile" class="form-grid">
        <div class="form-group full">
          <label class="form-label">পূর্ণ নাম *</label>
          <input class="form-input" name="full_name" required value="${escapeHtml(p?.full_name || '')}" />
        </div>
        <div class="form-group">
          <label class="form-label">মোবাইল নম্বর</label>
          <input class="form-input" name="phone" value="${escapeHtml(p?.phone || '')}" placeholder="017XXXXXXXX" />
        </div>
        <div class="form-group">
          <label class="form-label">রক্তের গ্রুপ</label>
          <select class="form-select" name="blood_group">
            ${['', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
              .map(
                (bg) =>
                  `<option value="${bg}" ${p?.blood_group === bg ? 'selected' : ''}>${bg || 'নির্বাচন করুন'}</option>`
              )
              .join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">নিজ জেলা</label>
          <input class="form-input" name="home_district" value="${escapeHtml(p?.home_district || '')}" placeholder="যেমন: বগুড়া" />
        </div>
        <div class="form-group">
          <label class="form-label">জরুরি যোগাযোগ (পরিবার)</label>
          <input class="form-input" name="emergency_contact" value="${escapeHtml(p?.emergency_contact || '')}" placeholder="01XXXXXXXXX" />
        </div>
        <div class="form-group full" style="display:flex;flex-direction:row;justify-content:flex-end;gap:10px;">
          <button type="button" class="btn btn-secondary" data-close-modal>বাতিল</button>
          <button type="submit" class="btn btn-primary">💾 সেভ করুন</button>
        </div>
      </form>
      `
    );
  } else if (type === 'join-direct' && extraId) {
    const dirMess = state.activeMessesDirectory.find((x) => x.id === extraId);
    if (!dirMess) return;
    openModal(
      `🤝 ${dirMess.name}-এ যোগদানের অনুরোধ`,
      `
      <div class="alert alert-info" style="margin-bottom:14px;">
        <span>🏠</span>
        <div style="font-size:0.86rem;">
          <strong>${escapeHtml(dirMess.name)}</strong><br />
          📍 ${escapeHtml(dirMess.address || '—')} • খালি সিট: <strong>${dirMess.available_seats} টি</strong> (মোট ${dirMess.total_seats})
        </div>
      </div>
      <form id="modal-form-join-direct" data-mess-id="${escapeHtml(dirMess.id)}" class="form-grid">
        <div class="form-group">
          <label class="form-label">পছন্দের রুম / সিট (ঐচ্ছিক)</label>
          <input class="form-input" name="roomNo" placeholder="যেমন: রুম ১০২" />
        </div>
        <div class="form-group">
          <label class="form-label">আপনার মোবাইল নম্বর *</label>
          <input class="form-input" name="phone" required value="${escapeHtml(state.profile?.phone || '')}" placeholder="017XXXXXXXX" />
        </div>
        <div class="form-group full" style="display:flex;flex-direction:row;justify-content:flex-end;gap:10px;">
          <button type="button" class="btn btn-secondary" data-close-modal>বাতিল</button>
          <button type="submit" class="btn btn-primary">📩 অনুরোধ পাঠান</button>
        </div>
      </form>
      `
    );
  } else if (type === 'add-member') {
    const avail = Math.max((ws.mess.total_seats || 0) - activeMembers.length, 0);
    openModal(
      `👤 নতুন সদস্য ম্যানুয়ালি যোগ করুন (খালি সিট: ${avail} টি)`,
      `
      <form id="modal-form-add-member" class="form-grid">
        <div class="form-group full">
          <label class="form-label">সদস্যের পূর্ণ নাম *</label>
          <input class="form-input" name="fullName" required placeholder="যেমন: আব্দুল করিম" />
        </div>
        <div class="form-group">
          <label class="form-label">মোবাইল নম্বর</label>
          <input class="form-input" name="phone" placeholder="017XXXXXXXX" />
        </div>
        <div class="form-group">
          <label class="form-label">রুম / সিট নং</label>
          <input class="form-input" name="roomNo" placeholder="যেমন: রুম ১০২ (সিট বি)" />
        </div>
        <div class="form-group">
          <label class="form-label">রক্তের গ্রুপ (ঐচ্ছিক)</label>
          <select class="form-select" name="bloodGroup">
            ${['', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
              .map((bg) => `<option value="${bg}">${bg || 'নির্বাচন করুন'}</option>`)
              .join('')}
          </select>
        </div>
        <div class="form-group full">
          <label class="form-label">Gmail অ্যাড্রেস (ঐচ্ছিক — থাকলে অটো লিংক হবে)</label>
          <input class="form-input" type="email" name="email" placeholder="example@gmail.com" />
          <small class="text-muted" style="font-size:0.76rem;">ইমেইল দিলে ওই ব্যক্তি Google লগইন করলেই সরাসরি এই মেস ও তার হিসাবের সাথে যুক্ত হয়ে যাবে।</small>
        </div>
        <div class="form-group">
          <label class="form-label">নিজ জেলা (ঐচ্ছিক)</label>
          <input class="form-input" name="homeDistrict" placeholder="যেমন: কুমিল্লা" />
        </div>
        <div class="form-group">
          <label class="form-label">জরুরি যোগাযোগ (ঐচ্ছিক)</label>
          <input class="form-input" name="emergencyContact" placeholder="01XXXXXXXXX" />
        </div>
        <div class="form-group full" style="display:flex;flex-direction:row;justify-content:flex-end;gap:10px;">
          <button type="button" class="btn btn-secondary" data-close-modal>বাতিল</button>
          <button type="submit" class="btn btn-primary">✓ সদস্য যুক্ত করুন</button>
        </div>
      </form>
      `
    );
  } else if (type === 'bulk-add-members') {
    const avail = Math.max((ws.mess.total_seats || 0) - activeMembers.length, 0);
    const initialCount = Math.min(Math.max(avail, 1), 5);
    const buildRowHtml = (idx) => `
      <div class="bulk-row" data-bulk-row>
        <input class="form-input" data-bf="fullName" placeholder="সদস্য ${idx + 1} এর নাম *" />
        <input class="form-input" data-bf="phone" placeholder="মোবাইল" />
        <input class="form-input" data-bf="roomNo" placeholder="রুম/সিট" />
        <button type="button" class="btn btn-ghost btn-sm text-danger" data-remove-bulk-row title="সারি মুছুন">✕</button>
      </div>
    `;
    openModal(
      `👥 একসাথে একাধিক সদস্য যোগ করুন (খালি সিট: ${avail} টি)`,
      `
      <p class="text-muted" style="margin:0 0 12px;font-size:0.86rem;">
        আপনার মেসের সব সদস্যের নাম, মোবাইল ও রুম লিখে এক ক্লিকে যুক্ত করুন (বাসা ভাড়া সবার মাঝে অটোমেটিক সমান ভাগ হবে)। সর্বোচ্চ <strong>${avail} জন</strong> যোগ করা যাবে।
      </p>
      <form id="modal-form-bulk-members" data-max-seats="${avail}" class="stack" style="gap:10px;">
        <div id="bulk-rows-container" class="stack" style="gap:8px;">
          ${Array.from({ length: initialCount }, (_, i) => buildRowHtml(i)).join('')}
        </div>
        <div>
          <button type="button" class="btn btn-secondary btn-sm" id="btn-add-bulk-row">+ আরেকটি সারি যোগ করুন</button>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:6px;">
          <button type="button" class="btn btn-secondary" data-close-modal>বাতিল</button>
          <button type="submit" class="btn btn-primary">✓ সবাইকে যুক্ত করুন</button>
        </div>
      </form>
      `,
      '',
      true
    );
  } else if (type === 'member-exit') {
    openModal(
      '🚪 মেস ছাড়ার (এক্সিট) অনুরোধ',
      `
      <div class="alert alert-important" style="margin-bottom:14px;">
        <span>🔒</span>
        <div style="font-size:0.85rem;">
          অনুরোধ পাঠানোর পর প্রথমে <strong>বর্তমান ম্যানেজার</strong> অনুমতি দেবেন, এরপর <strong>সুপার অ্যাডমিন</strong> চূড়ান্ত অ্যাপ্রুভ করলেই আপনার এক্সিট সম্পন্ন হবে।
        </div>
      </div>
      <form id="modal-form-member-exit" class="form-grid">
        <div class="form-group full">
          <label class="form-label">মেস ছাড়ার কারণ *</label>
          <textarea class="form-textarea" name="reason" required placeholder="যেমন: পড়াশোনা শেষ, অফিস পরিবর্তন বা নতুন বাসায় যাচ্ছি..."></textarea>
        </div>
        <div class="form-group full" style="display:flex;flex-direction:row;justify-content:flex-end;gap:10px;">
          <button type="button" class="btn btn-secondary" data-close-modal>বাতিল</button>
          <button type="submit" class="btn btn-danger">📩 এক্সিট অনুরোধ পাঠান</button>
        </div>
      </form>
      `
    );
  } else if (type === 'mess-transfer' && extraId) {
    const targetMess = state.activeMessesDirectory.find((x) => x.id === extraId);
    const myActiveMess = (state.myMesses || []).find((x) => x.mess.status === 'active' && x.membership.status === 'active');
    if (!targetMess || !myActiveMess) return;
    openModal(
      '🔄 মেস পরিবর্তনের অনুরোধ',
      `
      <div class="alert alert-important" style="margin-bottom:14px;">
        <span>🔒</span>
        <div style="font-size:0.85rem;">
          <strong>${escapeHtml(myActiveMess.mess.name)}</strong> → <strong>${escapeHtml(targetMess.name)}</strong><br />
          বর্তমান ম্যানেজারের অনুমতি ও <strong>সুপার অ্যাডমিনের চূড়ান্ত অ্যাপ্রুভাল</strong> ছাড়া মেস পরিবর্তন হবে না।
        </div>
      </div>
      <form id="modal-form-mess-transfer" data-from-mess="${escapeHtml(myActiveMess.mess.id)}" data-target-mess="${escapeHtml(targetMess.id)}" class="form-grid">
        <div class="form-group full">
          <label class="form-label">মেস পরিবর্তনের কারণ *</label>
          <textarea class="form-textarea" name="reason" required placeholder="কেন মেস পরিবর্তন করতে চান লিখুন..."></textarea>
        </div>
        <div class="form-group full" style="display:flex;flex-direction:row;justify-content:flex-end;gap:10px;">
          <button type="button" class="btn btn-secondary" data-close-modal>বাতিল</button>
          <button type="submit" class="btn btn-primary">📩 পরিবর্তনের অনুরোধ পাঠান</button>
        </div>
      </form>
      `
    );
  } else if (type === 'edit-member' && extraId) {
    const m = ws.members.find((x) => x.id === extraId);
    if (!m) return;
    const isManual = Boolean(m.profile?.is_manual);
    openModal(
      `✏️ সদস্য তথ্য এডিট — ${m.profile?.full_name || ''}`,
      `
      <form id="modal-form-edit-member" data-member-id="${escapeHtml(m.id)}" data-is-manual="${isManual}" class="form-grid">
        ${
          isManual
            ? `
          <div class="form-group full">
            <label class="form-label">পূর্ণ নাম *</label>
            <input class="form-input" name="full_name" required value="${escapeHtml(m.profile?.full_name || '')}" />
          </div>
          <div class="form-group">
            <label class="form-label">মোবাইল নম্বর</label>
            <input class="form-input" name="phone" value="${escapeHtml(m.profile?.phone || '')}" />
          </div>
          <div class="form-group">
            <label class="form-label">Gmail (অটো লিংকের জন্য)</label>
            <input class="form-input" type="email" name="email" value="${escapeHtml(m.profile?.email || '')}" />
          </div>
          <div class="form-group">
            <label class="form-label">রক্তের গ্রুপ</label>
            <select class="form-select" name="blood_group">
              ${['', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
                .map((bg) => `<option value="${bg}" ${m.profile?.blood_group === bg ? 'selected' : ''}>${bg || 'নির্বাচন করুন'}</option>`)
                .join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">জেলা</label>
            <input class="form-input" name="home_district" value="${escapeHtml(m.profile?.home_district || '')}" />
          </div>
          <div class="form-group full">
            <label class="form-label">জরুরি যোগাযোগ</label>
            <input class="form-input" name="emergency_contact" value="${escapeHtml(m.profile?.emergency_contact || '')}" />
          </div>
        `
            : ''
        }
        <div class="form-group">
          <label class="form-label">রুম / সিট নং</label>
          <input class="form-input" name="room_no" value="${escapeHtml(m.room_no || '')}" placeholder="যেমন: রুম ১০১ (সিট এ)" />
        </div>
        ${
          state.isSuperAdmin || m.status !== 'active'
            ? `
          <div class="form-group">
            <label class="form-label">সদস্য স্ট্যাটাস</label>
            <select class="form-select" name="status">
              <option value="active" ${m.status === 'active' ? 'selected' : ''}>অ্যাক্টিভ সদস্য</option>
              <option value="left" ${m.status === 'left' ? 'selected' : ''}>মেস ছেড়ে চলে গেছেন</option>
            </select>
          </div>
        `
            : `<input type="hidden" name="status" value="active" />
               <div class="form-group full"><small class="text-muted">🔒 সক্রিয় সদস্যকে মেস থেকে বাদ দিতে সদস্য তালিকা থেকে 🗑️ অপসারণ অনুরোধ পাঠান (সুপার অ্যাডমিন চূড়ান্ত অ্যাপ্রুভ করবেন)।</small></div>`
        }
        <div class="form-group full" style="display:flex;flex-direction:row;justify-content:flex-end;gap:10px;">
          <button type="button" class="btn btn-secondary" data-close-modal>বাতিল</button>
          <button type="submit" class="btn btn-primary">💾 আপডেট করুন</button>
        </div>
      </form>
      `
    );
  } else if (type === 'edit-mess') {
    const ms = ws.mess;
    openModal(
      '✏️ মেসের তথ্য আপডেট করুন',
      `
      <form id="modal-form-edit-mess" class="form-grid">
        <div class="form-group full">
          <label class="form-label">মেসের নাম *</label>
          <input class="form-input" name="name" required value="${escapeHtml(ms.name)}" />
        </div>
        <div class="form-group full">
          <label class="form-label">ঠিকানা</label>
          <input class="form-input" name="address" value="${escapeHtml(ms.address || '')}" />
        </div>
        <div class="form-group">
          <label class="form-label">যোগাযোগের মোবাইল</label>
          <input class="form-input" name="contact_phone" value="${escapeHtml(ms.contact_phone || '')}" />
        </div>
        <div class="form-group">
          <label class="form-label">মোট সিট সংখ্যা</label>
          <input class="form-input" type="number" min="1" max="500" name="total_seats" value="${ms.total_seats}" />
        </div>
        <div class="form-group full">
          <label class="form-label">মোট মাসিক বাসা ভাড়া (টাকা)</label>
          <input class="form-input" type="number" min="0" step="1" name="total_house_rent" value="${Number(ms.total_house_rent) || 0}" placeholder="যেমন: 27000" />
          <small class="text-muted" style="font-size:0.76rem;">মোট ভাড়া বসালে যতজন সক্রিয় সদস্য থাকবে সবার মাঝে অটোমেটিক সমান ভাগ হয়ে যাবে।</small>
        </div>
        <div class="form-group full">
          <label class="form-label">বিবরণ</label>
          <textarea class="form-textarea" name="description">${escapeHtml(ms.description || '')}</textarea>
        </div>
        <div class="form-group full" style="display:flex;flex-direction:row;justify-content:flex-end;gap:10px;">
          <button type="button" class="btn btn-secondary" data-close-modal>বাতিল</button>
          <button type="submit" class="btn btn-primary">💾 সেভ করুন</button>
        </div>
      </form>
      `
    );
  }

  bindModalFormHandlers();
}

function wireQuickOffDayButtons(scope) {
  const buttons = scope.querySelectorAll('[data-off-days]');
  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const days = Math.max(1, Number(btn.dataset.offDays) || 2);
      const formId = btn.dataset.targetForm;
      const form = document.getElementById(formId);
      if (!form) return;
      const startIn = form.querySelector('[name="startDate"]');
      const endIn = form.querySelector('[name="endDate"]');
      const resumeIn = form.querySelector('[name="resumeDate"]');
      const baseStart = startIn?.value && startIn.value >= getTomorrowDhakaDate()
        ? startIn.value
        : getTomorrowDhakaDate();
      const newEnd = addDays(baseStart, days - 1);
      if (startIn) startIn.value = baseStart;
      if (endIn) {
        endIn.min = baseStart;
        endIn.value = newEnd;
      }
      if (resumeIn) {
        resumeIn.min = newEnd;
        resumeIn.value = addDays(newEnd, 1);
      }
      scope.querySelectorAll(`[data-off-days][data-target-form="${formId}"]`).forEach((b) => {
        const active = b === btn;
        b.classList.toggle('btn-primary', active);
        b.classList.toggle('btn-secondary', !active);
      });
    });
  });
}

function wireReopenForm(formEl, isModal) {
  const masterCb = formEl.querySelector('[data-reopen-all]');
  const itemCbs = () => Array.from(formEl.querySelectorAll('input[name="reopenDates"]'));

  masterCb?.addEventListener('change', () => {
    itemCbs().forEach((cb) => {
      cb.checked = masterCb.checked;
    });
  });

  formEl.addEventListener('change', (e) => {
    if (e.target.name === 'reopenDates' && masterCb) {
      const all = itemCbs();
      masterCb.checked = all.length > 0 && all.every((cb) => cb.checked);
    }
  });

  formEl.addEventListener('submit', async (e) => {
    e.preventDefault();
    const dates = itemCbs().filter((cb) => cb.checked).map((cb) => cb.value);
    if (!dates.length) {
      showToast('চালু করার জন্য অন্তত একটি বক্সে টিক (✓) দিন।', 'warning');
      return;
    }
    try {
      await memberReopenMeals(state.activeMessId, dates);
      if (isModal) closeModal();
      await loadWorkspace();
      render();
      showToast(`${dates.length} দিনের মিল পুনরায় চালু সেভ হয়েছে!`, 'success');
    } catch (err) {
      showToast(err.message || 'মিল চালু করা যায়নি।', 'error');
    }
  });
}

function bindModalFormHandlers() {
  modalBodyEl.querySelectorAll('[data-close-modal]').forEach((b) =>
    b.addEventListener('click', () => closeModal())
  );

  // Modal Submit My Daily Meal
  document.getElementById('modal-form-submit-my-meal')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      await memberSubmitDailyMeal({
        messId: state.activeMessId,
        mealDate: String(fd.get('mealDate')),
        breakfast: Number(fd.get('breakfast')) || 0,
        lunch: Number(fd.get('lunch')) || 0,
        dinner: Number(fd.get('dinner')) || 0,
        guestMeal: Number(fd.get('guestMeal')) || 0,
        note: String(fd.get('note') || ''),
      });
      closeModal();
      await loadWorkspace();
      render();
      showToast('আপনার আজকের মিল জমা হয়েছে! ম্যানেজার অ্যাপ্রুভ করলেই সিস্টেমে সেভ হবে।', 'success');
    } catch (err) {
      showToast(err.message || 'জমা দেওয়া যায়নি।', 'error');
    }
  });

  // Modal Reopen Meals (tick & save)
  const modalReopenForm = document.getElementById('modal-form-reopen-meals');
  if (modalReopenForm) {
    wireReopenForm(modalReopenForm, true);
  }

  // Modal quick duration pills (1, 2, 3, 7 days)
  wireQuickOffDayButtons(modalBodyEl);

  // Modal Meal-Off Request date sync & submit
  const modalMealOffForm = document.getElementById('modal-form-meal-off');
  if (modalMealOffForm) {
    const sIn = modalMealOffForm.querySelector('[name="startDate"]');
    const eIn = modalMealOffForm.querySelector('[name="endDate"]');
    const rIn = modalMealOffForm.querySelector('[name="resumeDate"]');
    sIn?.addEventListener('change', () => {
      if (eIn && eIn.value < sIn.value) eIn.value = sIn.value;
      if (eIn) eIn.min = sIn.value;
      if (rIn && eIn) {
        rIn.min = eIn.value;
        if (rIn.value < eIn.value) rIn.value = addDays(eIn.value, 1);
      }
    });
    eIn?.addEventListener('change', () => {
      if (rIn) {
        rIn.min = eIn.value;
        rIn.value = addDays(eIn.value, 1);
      }
    });
  }
  modalMealOffForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      await memberSubmitMealOffRequest({
        messId: state.activeMessId,
        startDate: String(fd.get('startDate')),
        endDate: String(fd.get('endDate') || fd.get('startDate')),
        startSlot: String(fd.get('startSlot') || 'breakfast'),
        resumeDate: String(fd.get('resumeDate') || addDays(String(fd.get('endDate') || fd.get('startDate')), 1)),
        resumeSlot: String(fd.get('resumeSlot') || 'breakfast'),
        reason: String(fd.get('reason') || ''),
      });
      closeModal();
      await loadWorkspace();
      render();
      showToast('মিল বন্ধের অনুরোধ ম্যানেজারের কাছে পাঠানো হয়েছে! অ্যাপ্রুভ হলেই কার্যকর হবে।', 'success');
    } catch (err) {
      showToast(err.message || 'অনুরোধ পাঠানো যায়নি।', 'error');
    }
  });

  // Bazar submit
  document.getElementById('modal-form-bazar')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const shopperId = fd.get('shopper_id');
    const shopper = state.workspace.members.find((m) => m.user_id === shopperId);
    const expDate = String(fd.get('expense_date'));
    try {
      await addBazarExpense({
        mess_id: state.activeMessId,
        month_key: expDate.slice(0, 7),
        expense_date: expDate,
        shopper_id: shopperId,
        shopper_name: shopper?.profile?.full_name || 'সদস্য',
        category: fd.get('category'),
        items_description: String(fd.get('items_description')).trim(),
        amount: Number(fd.get('amount')),
        created_by: state.user.id,
      });
      closeModal();
      await loadWorkspace();
      render();
      showToast('বাজার খরচ যোগ করা হয়েছে।', 'success');
    } catch (err) {
      showToast(err.message || 'সেভ করতে সমস্যা হয়েছে।', 'error');
    }
  });

  // Deposit submit
  document.getElementById('modal-form-deposit')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const depDate = String(fd.get('deposit_date'));
    try {
      await addDeposit({
        mess_id: state.activeMessId,
        user_id: fd.get('user_id'),
        month_key: depDate.slice(0, 7),
        deposit_date: depDate,
        deposit_type: fd.get('deposit_type'),
        payment_method: fd.get('payment_method'),
        amount: Number(fd.get('amount')),
        note: String(fd.get('note') || '').trim(),
        created_by: state.user.id,
      });
      closeModal();
      await loadWorkspace();
      render();
      showToast('টাকা জমা সফলভাবে যোগ করা হয়েছে।', 'success');
    } catch (err) {
      showToast(err.message || 'সেভ করতে সমস্যা হয়েছে।', 'error');
    }
  });

  // Fixed expense submit
  document.getElementById('modal-form-fixed')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const expDate = String(fd.get('expense_date'));
    const splitType = String(fd.get('split_type'));
    try {
      await addFixedExpense({
        mess_id: state.activeMessId,
        month_key: state.selectedMonth,
        category: fd.get('category'),
        title: String(fd.get('title')).trim(),
        amount: Number(fd.get('amount')),
        split_type: splitType,
        target_user_id: splitType === 'individual' ? fd.get('target_user_id') : null,
        expense_date: expDate,
        note: String(fd.get('note') || '').trim(),
        created_by: state.user.id,
      });
      closeModal();
      await loadWorkspace();
      render();
      showToast('বিল সফলভাবে যোগ করা হয়েছে।', 'success');
    } catch (err) {
      showToast(err.message || 'সেভ করতে সমস্যা হয়েছে।', 'error');
    }
  });

  // Notice submit
  document.getElementById('modal-form-notice')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      await createNotification({
        mess_id: state.activeMessId,
        category: String(fd.get('category') || 'general'),
        title: String(fd.get('title')).trim(),
        message: String(fd.get('message')).trim(),
        priority: fd.get('priority'),
        is_pinned: fd.get('is_pinned') === 'on',
        created_by: state.user.id,
      });
      closeModal();
      await loadWorkspace();
      render();
      showToast('নোটিফিকেশন প্রকাশিত হয়েছে।', 'success');
    } catch (err) {
      showToast(err.message || 'পোস্ট করতে সমস্যা হয়েছে।', 'error');
    }
  });

  // Profile submit
  document.getElementById('modal-form-profile')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      state.profile = await updateMyProfile({
        full_name: String(fd.get('full_name')).trim(),
        phone: String(fd.get('phone') || '').trim(),
        blood_group: String(fd.get('blood_group') || ''),
        home_district: String(fd.get('home_district') || '').trim(),
        emergency_contact: String(fd.get('emergency_contact') || '').trim(),
      });
      closeModal();
      if (state.activeMessId) await loadWorkspace();
      render();
      showToast('প্রোফাইল আপডেট হয়েছে।', 'success');
    } catch (err) {
      showToast(err.message || 'আপডেট করতে সমস্যা হয়েছে।', 'error');
    }
  });

  // Join Direct from Active Mess Directory
  document.getElementById('modal-form-join-direct')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const messId = e.target.dataset.messId;
    const fd = new FormData(e.target);
    try {
      const res = await requestJoinMessById({
        messId,
        roomNo: String(fd.get('roomNo') || '').trim(),
        phone: String(fd.get('phone') || '').trim(),
      });
      closeModal();
      showToast(`${res.mess_name}-এ যোগদানের অনুরোধ পাঠানো হয়েছে!`, 'success');
      await bootstrapApp();
    } catch (err) {
      showToast(err.message || 'অনুরোধ পাঠানো যায়নি।', 'error');
    }
  });

  // Manager Add Single Member
  document.getElementById('modal-form-add-member')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      await managerAddMember({
        messId: state.activeMessId,
        fullName: String(fd.get('fullName')),
        phone: String(fd.get('phone') || ''),
        roomNo: String(fd.get('roomNo') || ''),
        seatRent: Number(fd.get('seatRent')) || 0,
        email: String(fd.get('email') || ''),
        bloodGroup: String(fd.get('bloodGroup') || ''),
        homeDistrict: String(fd.get('homeDistrict') || ''),
        emergencyContact: String(fd.get('emergencyContact') || ''),
      });
      closeModal();
      await loadWorkspace();
      render();
      showToast('নতুন সদস্য সফলভাবে মেসে যুক্ত হয়েছে!', 'success');
    } catch (err) {
      showToast(err.message || 'সদস্য যোগ করা যায়নি।', 'error');
    }
  });

  // Manager Bulk Add Members
  const bulkForm = document.getElementById('modal-form-bulk-members');
  if (bulkForm) {
    const maxSeats = Number(bulkForm.dataset.maxSeats) || 1;
    const container = document.getElementById('bulk-rows-container');
    container?.addEventListener('click', (ev) => {
      const rmBtn = ev.target.closest('[data-remove-bulk-row]');
      if (rmBtn && container.querySelectorAll('[data-bulk-row]').length > 1) {
        rmBtn.closest('[data-bulk-row]').remove();
      }
    });
    document.getElementById('btn-add-bulk-row')?.addEventListener('click', () => {
      const count = container.querySelectorAll('[data-bulk-row]').length;
      if (count >= maxSeats) {
        showToast(`মেসে মাত্র ${maxSeats} টি সিট খালি আছে।`, 'warning');
        return;
      }
      const div = document.createElement('div');
      div.className = 'bulk-row';
      div.setAttribute('data-bulk-row', '');
      div.innerHTML = `
        <input class="form-input" data-bf="fullName" placeholder="সদস্য ${count + 1} এর নাম *" />
        <input class="form-input" data-bf="phone" placeholder="মোবাইল" />
        <input class="form-input" data-bf="roomNo" placeholder="রুম/সিট" />
        <button type="button" class="btn btn-ghost btn-sm text-danger" data-remove-bulk-row title="সারি মুছুন">✕</button>
      `;
      container.appendChild(div);
    });
    bulkForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const rows = [];
      container.querySelectorAll('[data-bulk-row]').forEach((rowEl) => {
        const name = rowEl.querySelector('[data-bf="fullName"]')?.value.trim();
        if (name) {
          rows.push({
            fullName: name,
            phone: rowEl.querySelector('[data-bf="phone"]')?.value.trim() || '',
            roomNo: rowEl.querySelector('[data-bf="roomNo"]')?.value.trim() || '',
            seatRent: Number(rowEl.querySelector('[data-bf="seatRent"]')?.value) || 0,
          });
        }
      });
      if (!rows.length) {
        showToast('অন্তত একজন সদস্যের নাম লিখুন।', 'warning');
        return;
      }
      if (rows.length > maxSeats) {
        showToast(`মেসে মাত্র ${maxSeats} টি সিট খালি আছে, আপনি ${rows.length} জন লিখেছেন।`, 'error');
        return;
      }
      const submitBtn = bulkForm.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;
      let added = 0;
      try {
        for (const r of rows) {
          await managerAddMember({ messId: state.activeMessId, ...r });
          added += 1;
        }
        closeModal();
        await loadWorkspace();
        render();
        showToast(`সফলভাবে ${added} জন সদস্য যুক্ত করা হয়েছে!`, 'success');
      } catch (err) {
        if (added > 0) await loadWorkspace();
        render();
        showToast(`${added > 0 ? `${added} জন যুক্ত হয়েছে। ` : ''}${err.message || 'সমস্যা হয়েছে।'}`, 'error');
      }
    });
  }

  // Member Exit Request submit
  document.getElementById('modal-form-member-exit')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      await memberRequestExitOrTransfer({
        messId: state.activeMessId,
        requestType: 'member_exit',
        reason: String(fd.get('reason') || ''),
      });
      closeModal();
      await loadWorkspace();
      render();
      showToast('মেস ছাড়ার অনুরোধ পাঠানো হয়েছে! ম্যানেজার ও সুপার অ্যাডমিন অ্যাপ্রুভ করলেই কার্যকর হবে।', 'success');
    } catch (err) {
      showToast(err.message || 'অনুরোধ পাঠানো যায়নি।', 'error');
    }
  });

  // Member Mess Transfer Request submit
  document.getElementById('modal-form-mess-transfer')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fromMess = e.target.dataset.fromMess;
    const targetMess = e.target.dataset.targetMess;
    const fd = new FormData(e.target);
    try {
      await memberRequestExitOrTransfer({
        messId: fromMess,
        requestType: 'mess_transfer',
        targetMessId: targetMess,
        reason: String(fd.get('reason') || ''),
      });
      closeModal();
      state.forceOnboarding = false;
      state.activeView = 'members';
      await loadWorkspace();
      render();
      showToast('মেস পরিবর্তনের অনুরোধ পাঠানো হয়েছে! ম্যানেজার ও সুপার অ্যাডমিন অ্যাপ্রুভ করলেই স্থানান্তর হবে।', 'success');
    } catch (err) {
      showToast(err.message || 'অনুরোধ পাঠানো যায়নি।', 'error');
    }
  });

  // Edit member submit
  document.getElementById('modal-form-edit-member')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const memberId = e.target.dataset.memberId;
    const isManual = e.target.dataset.isManual === 'true';
    const fd = new FormData(e.target);
    const payload = {
      room_no: String(fd.get('room_no') || '').trim(),
      seat_rent: Number(fd.get('seat_rent')) || 0,
      status: fd.get('status'),
    };
    if (isManual) {
      payload.full_name = String(fd.get('full_name') || '').trim();
      payload.phone = String(fd.get('phone') || '').trim();
      payload.email = String(fd.get('email') || '').trim();
      payload.blood_group = String(fd.get('blood_group') || '');
      payload.home_district = String(fd.get('home_district') || '').trim();
      payload.emergency_contact = String(fd.get('emergency_contact') || '').trim();
    }
    try {
      await updateMessMember(memberId, payload);
      closeModal();
      await loadWorkspace();
      render();
      showToast('সদস্যের তথ্য আপডেট হয়েছে।', 'success');
    } catch (err) {
      showToast(err.message || 'আপডেট করতে সমস্যা হয়েছে।', 'error');
    }
  });

  // Edit mess submit
  document.getElementById('modal-form-edit-mess')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      await updateMessInfo(state.activeMessId, {
        name: String(fd.get('name')).trim(),
        address: String(fd.get('address') || '').trim(),
        contact_phone: String(fd.get('contact_phone') || '').trim(),
        total_seats: Number(fd.get('total_seats')) || 10,
        total_house_rent: Number(fd.get('total_house_rent')) || 0,
        description: String(fd.get('description') || '').trim(),
      });
      closeModal();
      await loadWorkspace();
      render();
      showToast('মেসের তথ্য আপডেট হয়েছে।', 'success');
    } catch (err) {
      showToast(err.message || 'আপডেট করতে সমস্যা হয়েছে।', 'error');
    }
  });
}

// ============================================================================
// EVENT BINDING AFTER RENDER
// ============================================================================
function bindGlobalEvents() {
  // Auth screen actions
  document.getElementById('btn-google-login')?.addEventListener('click', async () => {
    try {
      await signInWithGoogle();
    } catch (err) {
      showToast(err.message || 'Google লগইন শুরু করা যায়নি।', 'error');
    }
  });

  document.getElementById('btn-start-demo')?.addEventListener('click', async () => {
    enableDemoMode('manager');
    state.activeView = 'dashboard';
    state.forceOnboarding = false;
    await bootstrapApp();
    showToast('লাইভ ডেমো মোড চালু হয়েছে! উপরের বার থেকে রোল বদলে টেস্ট করুন।', 'success');
  });

  // Theme & Logout
  document.getElementById('btn-theme-toggle')?.addEventListener('click', toggleTheme);
  document.getElementById('btn-logout')?.addEventListener('click', async () => {
    if (isDemoMode()) {
      disableDemoMode();
    } else {
      await signOutSupabase();
    }
    state.user = null;
    state.profile = null;
    state.workspace = null;
    state.forceOnboarding = false;
    syncDemoBanner();
    render();
    showToast('সফলভাবে লগআউট হয়েছেন।', 'info');
  });

  // Mobile sidebar drawer
  const sidebar = document.getElementById('sidebar');
  const backdrop = document.getElementById('sidebar-backdrop');
  const closeDrawer = () => {
    sidebar?.classList.remove('open');
    backdrop?.classList.remove('open');
  };
  document.getElementById('btn-mobile-menu')?.addEventListener('click', () => {
    sidebar?.classList.toggle('open');
    backdrop?.classList.toggle('open');
  });
  backdrop?.addEventListener('click', closeDrawer);

  // Navigation items (including deposit sub-menu filter)
  document.querySelectorAll('[data-nav]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const target = btn.dataset.nav;
      state.activeView = target;
      if (btn.dataset.depositFilter) {
        state.depositFilter = btn.dataset.depositFilter;
      }
      state.forceOnboarding = false;
      closeDrawer();
      if (target === 'admin' && state.isSuperAdmin) {
        state.activeMessId = null;
        state.workspace = null;
        state.accounting = null;
        [state.adminMesses, state.adminExitRequests] = await Promise.all([
          adminFetchAllMesses(),
          adminFetchAllExitRequests(),
        ]);
      }
      render();
    });
  });

  // In-page deposit filter tabs
  document.querySelectorAll('[data-deposit-filter-btn]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.depositFilter = btn.dataset.depositFilterBtn;
      render();
    });
  });

  // Super Admin Inspect & Support any Mess
  document.querySelectorAll('[data-inspect-mess]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!state.isSuperAdmin) return;
      state.activeMessId = btn.dataset.inspectMess;
      state.activeView = 'dashboard';
      state.forceOnboarding = false;
      try {
        await loadWorkspace();
        render();
        showToast(`${state.workspace?.mess?.name || 'মেস'} তদারকি মোডে খোলা হয়েছে।`, 'info');
      } catch (err) {
        showToast(err.message || 'মেস লোড করা যায়নি।', 'error');
      }
    });
  });

  // Open onboarding / profile / admin
  document.getElementById('btn-open-onboarding')?.addEventListener('click', async () => {
    state.forceOnboarding = true;
    state.onboardingTab = 'browse';
    closeDrawer();
    try {
      state.activeMessesDirectory = await fetchActiveMessesDirectory(state.user.id);
    } catch (err) {
      console.error(err);
    }
    render();
  });
  document.getElementById('btn-back-to-mess')?.addEventListener('click', () => {
    state.forceOnboarding = false;
    render();
  });
  document.querySelectorAll('[data-onboarding-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.onboardingTab = btn.dataset.onboardingTab;
      render();
    });
  });
  document.getElementById('btn-refresh-directory')?.addEventListener('click', async () => {
    try {
      state.activeMessesDirectory = await fetchActiveMessesDirectory(state.user.id);
      render();
      showToast('অ্যাক্টিভ মেস তালিকা রিফ্রেশ হয়েছে।', 'info');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
  const dirSearchEl = document.getElementById('dir-search-input');
  dirSearchEl?.addEventListener('input', (e) => {
    const pos = e.target.selectionStart;
    state.dirSearch = e.target.value;
    render();
    const nextEl = document.getElementById('dir-search-input');
    if (nextEl) {
      nextEl.focus();
      nextEl.setSelectionRange(pos, pos);
    }
  });
  document.getElementById('dir-only-available')?.addEventListener('change', (e) => {
    state.dirOnlyAvailable = e.target.checked;
    render();
  });
  document.querySelectorAll('[data-join-direct]').forEach((btn) => {
    btn.addEventListener('click', () => openActionModal('join-direct', btn.dataset.joinDirect));
  });
  document.querySelectorAll('[data-request-transfer]').forEach((btn) => {
    btn.addEventListener('click', () => openActionModal('mess-transfer', btn.dataset.requestTransfer));
  });
  document.getElementById('btn-open-transfer')?.addEventListener('click', async () => {
    state.forceOnboarding = true;
    state.onboardingTab = 'browse';
    try {
      state.activeMessesDirectory = await fetchActiveMessesDirectory(state.user.id);
    } catch (err) {
      console.error(err);
    }
    render();
  });

  // Manager initiates Member Removal Request -> Super Admin Final Approval
  document.querySelectorAll('[data-request-remove]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const mName = btn.dataset.memberName || 'সদস্য';
      const reason = prompt(`"${mName}"-কে মেস থেকে অপসারণের কারণ লিখুন (সুপার অ্যাডমিন চূড়ান্ত অ্যাপ্রুভ করবেন):`);
      if (reason === null) return;
      try {
        await managerRequestRemoveMember(btn.dataset.requestRemove, reason);
        await loadWorkspace();
        render();
        showToast('অপসারণের অনুরোধ সুপার অ্যাডমিনের কাছে পাঠানো হয়েছে!', 'success');
      } catch (err) {
        showToast(err.message || 'অনুরোধ পাঠানো যায়নি।', 'error');
      }
    });
  });

  // Manager reviews Member Exit / Transfer (Step 1)
  document.querySelectorAll('[data-review-exit-mgr]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const approve = btn.dataset.approve === 'true';
      const note = prompt(approve ? 'ম্যানেজার নোট (যেমন: সব বকেয়া পরিশোধিত, ঐচ্ছিক):' : 'বাতিলের কারণ (যেমন: বকেয়া বাকি আছে):');
      if (note === null) return;
      try {
        await managerReviewExitRequest(btn.dataset.reviewExitMgr, approve, note);
        await loadWorkspace();
        render();
        showToast(
          approve ? 'অনুমতি দেওয়া হয়েছে — এখন সুপার অ্যাডমিনের চূড়ান্ত অ্যাপ্রুভালের অপেক্ষায়!' : 'অনুরোধ বাতিল করা হয়েছে।',
          'success'
        );
      } catch (err) {
        showToast(err.message || 'সম্পন্ন করা যায়নি।', 'error');
      }
    });
  });

  // Super Admin reviews Removal / Exit / Transfer (Final Step)
  document.querySelectorAll('[data-review-exit-admin]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const approve = btn.dataset.approve === 'true';
      let note = '';
      if (!approve) {
        const res = prompt('বাতিলের কারণ লিখুন (ঐচ্ছিক):');
        if (res === null) return;
        note = res;
      }
      try {
        await adminReviewExitRequest(btn.dataset.reviewExitAdmin, approve, note);
        [state.adminMesses, state.adminExitRequests] = await Promise.all([
          adminFetchAllMesses(),
          adminFetchAllExitRequests(),
        ]);
        if (state.activeMessId) await loadWorkspace();
        render();
        showToast(approve ? 'চূড়ান্ত অ্যাপ্রুভাল সম্পন্ন ও কার্যকর হয়েছে!' : 'অনুরোধ বাতিল করা হয়েছে।', 'success');
      } catch (err) {
        showToast(err.message || 'সম্পন্ন করা যায়নি।', 'error');
      }
    });
  });

  // Cancel own pending Exit / Removal / Transfer Request
  document.querySelectorAll('[data-cancel-exit-req]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!confirm('এই পেন্ডিং অনুরোধটি বাতিল করতে চান?')) return;
      try {
        await cancelExitRequest(btn.dataset.cancelExitReq);
        await loadWorkspace();
        render();
        showToast('অনুরোধ বাতিল করা হয়েছে।', 'info');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });
  document.getElementById('btn-edit-profile')?.addEventListener('click', () => {
    closeDrawer();
    openActionModal('profile');
  });
  document.querySelector('[data-open-admin]')?.addEventListener('click', async () => {
    state.forceOnboarding = false;
    state.activeView = 'admin';
    state.adminMesses = await adminFetchAllMesses();
    render();
  });

  // Mess switcher & Select mess
  document.getElementById('mess-switcher')?.addEventListener('change', async (e) => {
    state.activeMessId = e.target.value;
    state.forceOnboarding = false;
    await loadWorkspace();
    render();
  });
  document.querySelectorAll('[data-select-mess]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      state.activeMessId = btn.dataset.selectMess;
      state.forceOnboarding = false;
      state.activeView = 'dashboard';
      await loadWorkspace();
      render();
    });
  });
  document.getElementById('btn-refresh-status')?.addEventListener('click', async () => {
    await bootstrapApp();
    showToast('স্ট্যাটাস রিফ্রেশ করা হয়েছে।', 'info');
  });

  // Month picker
  const changeMonth = async (newMonth) => {
    state.selectedMonth = newMonth;
    await loadWorkspace();
    render();
  };
  document.getElementById('select-month')?.addEventListener('change', (e) => changeMonth(e.target.value));
  document.getElementById('btn-prev-month')?.addEventListener('click', () => changeMonth(addMonths(state.selectedMonth, -1)));
  document.getElementById('btn-next-month')?.addEventListener('click', () => changeMonth(addMonths(state.selectedMonth, 1)));

  // Action Modals
  document.querySelectorAll('[data-open-modal]').forEach((btn) => {
    btn.addEventListener('click', () =>
      openActionModal(
        btn.dataset.openModal,
        btn.dataset.modalExtra || btn.dataset.noticeDefaultCat || null
      )
    );
  });
  document.querySelectorAll('[data-edit-member]').forEach((btn) => {
    btn.addEventListener('click', () => openActionModal('edit-member', btn.dataset.editMember));
  });

  // Onboarding: Register Mess (toggle Khala bill field + submit)
  const regMessForm = document.getElementById('form-register-mess');
  if (regMessForm) {
    regMessForm.querySelectorAll('input[name="hasKhala"]').forEach((radio) => {
      radio.addEventListener('change', () => {
        const isYes = regMessForm.querySelector('input[name="hasKhala"]:checked')?.value === 'true';
        document.getElementById('reg-khala-bill-wrap')?.classList.toggle('hidden', !isYes);
      });
    });
    regMessForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const hasKhala = fd.get('hasKhala') === 'true';
      try {
        await registerMess({
          name: String(fd.get('name')),
          address: String(fd.get('address')),
          contactPhone: String(fd.get('contactPhone')),
          totalSeats: Number(fd.get('totalSeats')) || 10,
          totalHouseRent: Number(fd.get('totalHouseRent')) || 0,
          hasKhala,
          khalaMonthlyBill: hasKhala ? (Number(fd.get('khalaMonthlyBill')) || 0) : 0,
          description: String(fd.get('description') || ''),
        });
        showToast('মেস রেজিস্ট্রেশন জমা হয়েছে! অ্যাডমিন অ্যাপ্রুভ করলে অ্যাক্টিভ হবে।', 'success');
        await bootstrapApp();
      } catch (err) {
        showToast(err.message || 'রেজিস্ট্রেশন ব্যর্থ হয়েছে।', 'error');
      }
    });
  }

  // Onboarding: Join Mess
  document.getElementById('form-join-mess')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      const res = await requestJoinMess({
        joinCode: String(fd.get('joinCode')),
        roomNo: String(fd.get('roomNo') || ''),
        phone: String(fd.get('phone') || ''),
      });
      showToast(`${res.mess_name}-এ যোগদানের অনুরোধ পাঠানো হয়েছে!`, 'success');
      await bootstrapApp();
    } catch (err) {
      showToast(err.message || 'অনুরোধ পাঠানো যায়নি।', 'error');
    }
  });

  // Live Meal Board (Today / Tomorrow toggle & Copy for Khala)
  document.querySelectorAll('[data-live-meal-day]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.liveMealDay = btn.dataset.liveMealDay;
      render();
    });
  });
  document.getElementById('btn-copy-khala-summary')?.addEventListener('click', async (e) => {
    const txt = e.currentTarget.dataset.copyText;
    const ok = await copyToClipboard(txt);
    showToast(ok ? 'খালার জন্য মিলের হিসাব কপি হয়েছে!' : 'কপি করা যায়নি।', ok ? 'success' : 'error');
  });

  // Meals view handlers
  document.querySelectorAll('[data-meal-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.mealTab = btn.dataset.mealTab;
      render();
    });
  });
  document.getElementById('meal-date-picker')?.addEventListener('change', (e) => {
    state.selectedMealDate = e.target.value;
    render();
  });
  document.getElementById('btn-fill-default-meals')?.addEventListener('click', () => {
    document.querySelectorAll('[data-meal-row]').forEach((tr) => {
      const uid = tr.dataset.mealRow;
      const bIn = tr.querySelector('[data-field="breakfast"]');
      const lIn = tr.querySelector('[data-field="lunch"]');
      const dIn = tr.querySelector('[data-field="dinner"]');
      const bVal = bIn.dataset.slotOff === 'true' ? 0 : 0.5;
      const lVal = lIn.dataset.slotOff === 'true' ? 0 : 1;
      const dVal = dIn.dataset.slotOff === 'true' ? 0 : 1;
      bIn.value = String(bVal);
      lIn.value = String(lVal);
      dIn.value = String(dVal);
      const g = Number(tr.querySelector('[data-field="guest_meal"]').value) || 0;
      const totCell = tr.querySelector(`[data-row-total="${uid}"]`);
      if (totCell) totCell.textContent = formatMeal(bVal + lVal + dVal + g);
    });
    showToast('স্ট্যান্ডার্ড মিল বসানো হয়েছে (যারা আগে মিল বন্ধ রেখেছেন তাদেরগুলো ০ রাখা হয়েছে) — এখন সেভ করুন।', 'info');
  });

  // Quick duration pills & Reopen Meals form (tick & save)
  wireQuickOffDayButtons(document);
  const inlineReopenForm = document.getElementById('form-reopen-meals');
  if (inlineReopenForm) {
    wireReopenForm(inlineReopenForm, false);
  }

  // Dashboard shortcut to Manager Approval Queue
  document.getElementById('btn-goto-meal-approvals')?.addEventListener('click', () => {
    state.activeView = 'meals';
    state.mealTab = 'approvals';
    render();
  });

  // Inline Member Submit Daily Meal form
  document.getElementById('form-submit-my-meal')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      await memberSubmitDailyMeal({
        messId: state.activeMessId,
        mealDate: String(fd.get('mealDate')),
        breakfast: Number(fd.get('breakfast')) || 0,
        lunch: Number(fd.get('lunch')) || 0,
        dinner: Number(fd.get('dinner')) || 0,
        guestMeal: Number(fd.get('guestMeal')) || 0,
        note: String(fd.get('note') || ''),
      });
      await loadWorkspace();
      render();
      showToast('আপনার মিল জমা হয়েছে! ম্যানেজার অ্যাপ্রুভ করলেই সিস্টেমে সেভ হবে।', 'success');
    } catch (err) {
      showToast(err.message || 'জমা দেওয়া যায়নি।', 'error');
    }
  });

  // Inline Member Meal-Off Request form on Meals > Off tab
  const offStartInput = document.getElementById('off-start-date');
  const offEndInput = document.getElementById('off-end-date');
  const offResumeInput = document.getElementById('off-resume-date');
  offStartInput?.addEventListener('change', () => {
    if (offEndInput && offEndInput.value < offStartInput.value) {
      offEndInput.value = offStartInput.value;
    }
    if (offEndInput) offEndInput.min = offStartInput.value;
    if (offResumeInput && offEndInput) {
      offResumeInput.min = offEndInput.value;
      if (offResumeInput.value < offEndInput.value) offResumeInput.value = addDays(offEndInput.value, 1);
    }
  });
  offEndInput?.addEventListener('change', () => {
    if (offResumeInput) {
      offResumeInput.min = offEndInput.value;
      offResumeInput.value = addDays(offEndInput.value, 1);
    }
  });

  document.getElementById('form-member-meal-off')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      await memberSubmitMealOffRequest({
        messId: state.activeMessId,
        startDate: String(fd.get('startDate')),
        endDate: String(fd.get('endDate') || fd.get('startDate')),
        startSlot: String(fd.get('startSlot') || 'breakfast'),
        resumeDate: String(fd.get('resumeDate') || addDays(String(fd.get('endDate') || fd.get('startDate')), 1)),
        resumeSlot: String(fd.get('resumeSlot') || 'breakfast'),
        reason: String(fd.get('reason') || ''),
      });
      await loadWorkspace();
      render();
      showToast('মিল বন্ধের অনুরোধ ম্যানেজারের কাছে পাঠানো হয়েছে! অ্যাপ্রুভ হলেই কার্যকর হবে।', 'success');
    } catch (err) {
      showToast(err.message || 'অনুরোধ পাঠানো যায়নি।', 'error');
    }
  });

  // Member cancels their own pending Meal-Off Request
  document.querySelectorAll('[data-cancel-off-req]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!confirm('এই পেন্ডিং অনুরোধটি বাতিল করতে চান?')) return;
      try {
        await memberCancelMealOffRequest(btn.dataset.cancelOffReq);
        await loadWorkspace();
        render();
        showToast('অনুরোধ বাতিল করা হয়েছে।', 'info');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });

  // Manager approves or rejects a Meal-Off Request
  document.querySelectorAll('[data-review-off-req]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const approve = btn.dataset.approve === 'true';
      let note = '';
      if (!approve) note = prompt('বাতিলের কারণ (ঐচ্ছিক):') || '';
      try {
        await managerReviewMealOffRequest(btn.dataset.reviewOffReq, approve, note);
        await loadWorkspace();
        render();
        showToast(approve ? 'মিল বন্ধের অনুরোধ অ্যাপ্রুভ ও কার্যকর হয়েছে!' : 'অনুরোধ বাতিল করা হয়েছে।', 'success');
      } catch (err) {
        showToast(err.message || 'অ্যাকশন সম্পন্ন করা যায়নি।', 'error');
      }
    });
  });

  // Manager approves OR modifies & saves a Member's Daily Meal Submission
  document.querySelectorAll('[data-review-sub-form]').forEach((formEl) => {
    formEl.addEventListener('submit', async (e) => {
      e.preventDefault();
      const subId = formEl.dataset.reviewSubForm;
      const fd = new FormData(formEl);
      try {
        const res = await managerReviewMealSubmission({
          submissionId: subId,
          decision: 'approve',
          breakfast: Number(fd.get('breakfast')) || 0,
          lunch: Number(fd.get('lunch')) || 0,
          dinner: Number(fd.get('dinner')) || 0,
          guestMeal: Number(fd.get('guestMeal')) || 0,
          managerNote: String(fd.get('managerNote') || ''),
        });
        await loadWorkspace();
        render();
        showToast(
          res?.status === 'modified'
            ? 'মিল সংশোধন করে সিস্টেমে সেভ করা হয়েছে!'
            : 'সদস্যের মিল অ্যাপ্রুভ ও সিস্টেমে সেভ করা হয়েছে!',
          'success'
        );
      } catch (err) {
        showToast(err.message || 'সেভ করা যায়নি।', 'error');
      }
    });
  });

  document.querySelectorAll('[data-reject-sub]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const note = prompt('বাতিলের কারণ লিখুন (ঐচ্ছিক):') || '';
      try {
        await managerReviewMealSubmission({
          submissionId: btn.dataset.rejectSub,
          decision: 'reject',
          managerNote: note,
        });
        await loadWorkspace();
        render();
        showToast('সাবমিশনটি বাতিল করা হয়েছে।', 'info');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });
  document.getElementById('form-daily-meals')?.addEventListener('input', (e) => {
    const tr = e.target.closest('[data-meal-row]');
    if (!tr) return;
    const uid = tr.dataset.mealRow;
    const sum =
      (Number(tr.querySelector('[data-field="breakfast"]')?.value) || 0) +
      (Number(tr.querySelector('[data-field="lunch"]')?.value) || 0) +
      (Number(tr.querySelector('[data-field="dinner"]')?.value) || 0) +
      (Number(tr.querySelector('[data-field="guest_meal"]')?.value) || 0);
    const totCell = tr.querySelector(`[data-row-total="${uid}"]`);
    if (totCell) totCell.textContent = formatMeal(sum);
  });
  document.getElementById('form-daily-meals')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const entries = [];
    e.target.querySelectorAll('[data-meal-row]').forEach((tr) => {
      entries.push({
        user_id: tr.dataset.mealRow,
        breakfast: Number(tr.querySelector('[data-field="breakfast"]').value) || 0,
        lunch: Number(tr.querySelector('[data-field="lunch"]').value) || 0,
        dinner: Number(tr.querySelector('[data-field="dinner"]').value) || 0,
        guest_meal: Number(tr.querySelector('[data-field="guest_meal"]').value) || 0,
        note: tr.querySelector('[data-field="note"]').value.trim(),
      });
    });
    try {
      await saveDailyMealsBatch(
        state.activeMessId,
        state.selectedMonth,
        state.selectedMealDate,
        entries,
        state.user.id
      );
      await loadWorkspace();
      render();
      showToast('দৈনিক মিল সফলভাবে সেভ হয়েছে!', 'success');
    } catch (err) {
      showToast(err.message || 'মিল সেভ করা যায়নি।', 'error');
    }
  });

  // Delete Bazar / Deposit / Fixed / Notice
  document.querySelectorAll('[data-delete-bazar]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!confirm('এই বাজার খরচটি মুছে ফেলতে চান?')) return;
      try {
        await deleteBazarExpense(btn.dataset.deleteBazar);
        await loadWorkspace();
        render();
        showToast('বাজার এন্ট্রি মুছে ফেলা হয়েছে।', 'info');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });

  document.querySelectorAll('[data-delete-deposit]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!confirm('এই জমার এন্ট্রিটি মুছে ফেলতে চান?')) return;
      try {
        await deleteDeposit(btn.dataset.deleteDeposit);
        await loadWorkspace();
        render();
        showToast('জমা এন্ট্রি মুছে ফেলা হয়েছে।', 'info');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });

  document.querySelectorAll('[data-delete-fixed]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!confirm('এই বিলটি মুছে ফেলতে চান?')) return;
      try {
        await deleteFixedExpense(btn.dataset.deleteFixed);
        await loadWorkspace();
        render();
        showToast('বিলটি মুছে ফেলা হয়েছে।', 'info');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });

  document.querySelectorAll('[data-delete-notice]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!confirm('এই নোটিফিকেশনটি মুছে ফেলতে চান?')) return;
      try {
        await deleteNotification(btn.dataset.deleteNotice);
        await loadWorkspace();
        render();
        showToast('নোটিশ মুছে ফেলা হয়েছে।', 'info');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });

  // Part 1: Inline House Rent Save (Single Category -> auto-divides among active members)
  document.getElementById('form-house-rent')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const totalRent = Math.max(0, Number(fd.get('totalHouseRent')) || 0);
    try {
      await updateMessInfo(state.activeMessId, { total_house_rent: totalRent });
      await loadWorkspace();
      render();
      showToast(`মোট বাসা ভাড়া ${formatMoney(totalRent)} সেভ হয়েছে এবং সবার মাঝে ভাগ হয়ে গেছে!`, 'success');
    } catch (err) {
      showToast(err.message || 'বাসা ভাড়া সেভ করা যায়নি।', 'error');
    }
  });

  // Part 2: Inline Khala Active / Inactive Settings
  const khalaForm = document.getElementById('form-khala-settings');
  if (khalaForm) {
    khalaForm.querySelectorAll('input[name="hasKhala"]').forEach((radio) => {
      radio.addEventListener('change', () => {
        const isYes = khalaForm.querySelector('input[name="hasKhala"]:checked')?.value === 'true';
        document.getElementById('khala-bill-input-wrap')?.classList.toggle('hidden', !isYes);
      });
    });
    khalaForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const hasKhala = fd.get('hasKhala') === 'true';
      const bill = hasKhala ? Math.max(0, Number(fd.get('khalaMonthlyBill')) || 0) : 0;
      try {
        await updateMessInfo(state.activeMessId, {
          has_khala: hasKhala,
          khala_monthly_bill: bill,
        });
        await loadWorkspace();
        render();
        showToast(
          hasKhala
            ? `খালা অ্যাক্টিভ করা হয়েছে (মাসিক খরচ: ${formatMoney(bill)})!`
            : 'খালা নাই সেট করা হয়েছে — খালার কোনো হিসাব যুক্ত হবে না।',
          'success'
        );
      } catch (err) {
        showToast(err.message || 'সেটিংস সেভ করা যায়নি।', 'error');
      }
    });
  }

  // Summary Export CSV & Print
  document.getElementById('btn-print-sheet')?.addEventListener('click', () => window.print());
  document.getElementById('btn-export-csv')?.addEventListener('click', () => {
    const headers = [
      'সদস্য', 'রুম', 'মোট মিল', 'মিল রেট', 'মিল খরচ',
      state.accounting.hasKhala ? 'ইউটিলিটি ও খালা' : 'ইউটিলিটি',
      'ম্যানেজারকে জমা', 'ম্যানেজার ব্যালেন্স', 'বাসা ভাড়া', 'বাসা ভাড়া জমা', 'চূড়ান্ত ব্যালেন্স',
    ];
    const rows = state.accounting.memberRows.map((r) => [
      r.name,
      r.roomNo,
      formatMeal(r.mealsCount),
      state.accounting.mealRate.toFixed(2),
      r.mealCost.toFixed(2),
      r.utilityShare.toFixed(2),
      r.managerDeposit.toFixed(2),
      r.managerBalance.toFixed(2),
      r.houseRentShare.toFixed(2),
      r.houseRentDeposit.toFixed(2),
      r.netBalance.toFixed(2),
    ]);
    exportToCsv(`mess-hisab-${state.selectedMonth}.csv`, headers, rows);
    showToast('CSV ফাইল ডাউনলোড শুরু হয়েছে।', 'success');
  });

  // Copy Invite Code
  document.getElementById('btn-copy-invite')?.addEventListener('click', async (e) => {
    const code = e.currentTarget.dataset.code;
    const ok = await copyToClipboard(code);
    showToast(ok ? `ইনভাইট কোড (${code}) কপি হয়েছে!` : 'কপি করা যায়নি।', ok ? 'success' : 'error');
  });

  // Review Member Join Request
  document.querySelectorAll('[data-review-member]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const approve = btn.dataset.approve === 'true';
      try {
        await reviewMemberJoinRequest(btn.dataset.reviewMember, approve);
        await loadWorkspace();
        render();
        showToast(approve ? 'নতুন সদস্য অ্যাপ্রুভ করা হয়েছে!' : 'অনুরোধ বাতিল করা হয়েছে।', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });

  // Assign Monthly Manager
  document.getElementById('form-assign-manager')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const targetMonth = String(fd.get('targetMonth'));
    const newManagerId = String(fd.get('newManagerId'));
    const note = String(fd.get('note') || '').trim();
    const curMonth = getCurrentDhakaMonth();
    if (
      !state.isSuperAdmin &&
      targetMonth === curMonth &&
      newManagerId !== state.user.id &&
      !confirm('আপনি চলতি মাসের ম্যানেজার দায়িত্ব অন্যজনকে হস্তান্তর করছেন। এতে আপনার চলতি মাসের ম্যানেজার ক্ষমতা সাথে সাথে চলে যাবে। নিশ্চিত?')
    ) {
      return;
    }
    try {
      await assignMonthlyManager(state.activeMessId, targetMonth, newManagerId, note);
      await loadWorkspace();
      render();
      showToast(`${formatMonthBn(targetMonth)}-এর ম্যানেজার সফলভাবে নির্ধারণ করা হয়েছে!`, 'success');
    } catch (err) {
      showToast(err.message || 'ম্যানেজার নির্ধারণ করা যায়নি।', 'error');
    }
  });

  // Switch Notice Board Category Tabs
  document.querySelectorAll('[data-notice-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.noticeBoardTab = btn.dataset.noticeTab;
      render();
    });
  });

  // Mark Visible Board Notices Read
  document.getElementById('btn-mark-all-read')?.addEventListener('click', async () => {
    const visible =
      state.noticeBoardTab === 'all'
        ? state.workspace.notifications
        : state.workspace.notifications.filter((n) => (n.category || 'general') === state.noticeBoardTab);
    const unreadIds = visible.filter((n) => !n.isRead).map((n) => n.id);
    try {
      await markNotificationsRead(unreadIds, state.user.id);
      await loadWorkspace();
      render();
      showToast('নোটিফিকেশন পড়া হিসেবে চিহ্নিত হয়েছে।', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  // Super Admin Review Mess
  document.getElementById('btn-reload-admin')?.addEventListener('click', async () => {
    [state.adminMesses, state.adminExitRequests] = await Promise.all([
      adminFetchAllMesses(),
      adminFetchAllExitRequests(),
    ]);
    render();
    showToast('তালিকা রিফ্রেশ হয়েছে।', 'info');
  });

  document.querySelectorAll('[data-admin-review]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const messId = btn.dataset.adminReview;
      const decision = btn.dataset.decision;
      let note = '';
      if (decision === 'rejected' || decision === 'suspended') {
        note = prompt('কারণ বা নোট লিখুন (ঐচ্ছিক):') || '';
      }
      try {
        await adminReviewMess(messId, decision, note);
        state.adminMesses = await adminFetchAllMesses();
        state.myMesses = await fetchMyMesses(state.user.id);
        render();
        showToast(
          decision === 'active' ? 'মেস সফলভাবে অ্যাপ্রুভ ও অ্যাক্টিভ হয়েছে!' : 'মেস স্ট্যাটাস আপডেট হয়েছে।',
          'success'
        );
      } catch (err) {
        showToast(err.message || 'অ্যাকশন সম্পন্ন করা যায়নি।', 'error');
      }
    });
  });
}

// ============================================================================
// INIT APP & AUTH LISTENER
// ============================================================================
initTheme();

async function start() {
  if (isSupabaseConfigured()) {
    const sb = await getSupabase();
    sb.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'TOKEN_REFRESHED') {
        bootstrapApp();
      }
    });
  }
  await bootstrapApp();
}

start();
