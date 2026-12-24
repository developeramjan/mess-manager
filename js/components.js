import { CONFIG, isSupabaseConfigured } from './config.js';
import { computeDayMealLiveSummary } from './calculations.js';
import {
  addDays,
  addMonths,
  escapeHtml,
  formatDateBn,
  formatDateTimeBn,
  formatMeal,
  formatMoney,
  formatMonthBn,
  getCurrentDhakaMonth,
  getDaysInMonth,
  getInitials,
  getMonthOptions,
  getPriorityMeta,
  getStatusBadge,
  getTodayDhakaDate,
  getTomorrowDhakaDate,
} from './utils.js';

function renderAvatar(profile, small = false) {
  const name = profile?.full_name || 'সদস্য';
  const cls = small ? 'avatar avatar-sm' : 'avatar';
  if (profile?.avatar_url) {
    return `<span class="${cls}"><img src="${escapeHtml(profile.avatar_url)}" alt="${escapeHtml(name)}" referrerpolicy="no-referrer" /></span>`;
  }
  return `<span class="${cls}">${escapeHtml(getInitials(name))}</span>`;
}

function canManageMess(state) {
  const mess = state.workspace?.mess;
  if (!mess) return false;
  if (state.isSuperAdmin) return true;
  return mess.status === 'active' && state.workspace.currentManagerId === state.profile?.id;
}

// ============================================================================
// 1. AUTH / LOGIN SCREEN
// ============================================================================
export function renderAuthScreen() {
  const configured = isSupabaseConfigured();
  return `
    <div class="auth-screen">
      <div class="auth-wrapper">
        <section class="auth-hero">
          <div>
            <span class="brand-pill">🏠 ডিজিটাল মেস ম্যানেজমেন্ট</span>
            <h1>${escapeHtml(CONFIG.APP_NAME)}</h1>
            <p>আপনার মেসের দৈনিক মিল, বাজার, টাকা জমা, বাসা ভাড়া ও ইউটিলিটি বিল — সব হিসাব এখন এক জায়গায়, সম্পূর্ণ স্বচ্ছ ও ঝামেলামুক্ত।</p>
            <ul class="feature-list">
              <li><span class="feature-dot">✓</span><span><strong>গুগল দিয়ে ১ ক্লিকে লগইন:</strong> কোনো পাসওয়ার্ড মনে রাখার ঝামেলা নেই।</span></li>
              <li><span class="feature-dot">✓</span><span><strong>অ্যাডমিন অ্যাপ্রুভাল সিস্টেম:</strong> নতুন মেস রেজিস্ট্রেশন অ্যাডমিন অ্যাপ্রুভ করলে অ্যাক্টিভ হবে।</span></li>
              <li><span class="feature-dot">✓</span><span><strong>মাসিক ম্যানেজার রোটেশন:</strong> বর্তমান ম্যানেজার আগে থেকেই পরবর্তী মাসের ম্যানেজার অ্যাসাইন করে রাখতে পারবেন।</span></li>
              <li><span class="feature-dot">✓</span><span><strong>পার্ট বাই পার্ট হিসাব:</strong> মিল রেট, বাজার, জমা, বাসা ভাড়া, বিদ্যুৎ-গ্যাস-ওয়াইফাই-বুয়া বিল সব আলাদাভাবে।</span></li>
              <li><span class="feature-dot">✓</span><span><strong>স্বচ্ছতা ও জরুরি নোটিফিকেশন:</strong> মেসের সবাই সব হিসাব ও গুরুত্বপূর্ণ নোটিশ সরাসরি দেখতে পারবে।</span></li>
            </ul>
          </div>
          <div style="margin-top:24px;font-size:0.82rem;opacity:0.82;">
            GitHub Pages + Supabase দ্বারা চালিত • নিরাপদ ও মোবাইল-বান্ধব
          </div>
        </section>

        <section class="auth-card">
          <div style="margin-bottom:22px;">
            <h2 style="margin:0 0 6px;font-size:1.5rem;">স্বাগতম!</h2>
            <p class="text-muted" style="margin:0;font-size:0.94rem;">
              আপনার গুগল অ্যাকাউন্ট দিয়ে লগইন করে মেসের হিসাব দেখুন অথবা নতুন মেস রেজিস্ট্রেশন করুন।
            </p>
          </div>

          <button type="button" class="google-btn" id="btn-google-login" ${configured ? '' : 'disabled'}>
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            <span>Google দিয়ে লগইন করুন</span>
          </button>

          ${
            !configured
              ? `
            <div class="alert alert-important" style="margin-top:16px;">
              <span>⚙️</span>
              <div>
                <strong>Supabase এখনো সংযুক্ত হয়নি</strong><br />
                <span style="font-size:0.84rem;">
                  <code>js/config.js</code> ফাইলে আপনার Supabase URL এবং Anon Key বসালেই Google Login চালু হয়ে যাবে। তার আগে নিচের বাটনে ক্লিক করে পুরো অ্যাপের <strong>লাইভ ডেমো</strong> ঘুরে দেখতে পারেন!
                </span>
              </div>
            </div>
            <button type="button" class="btn btn-primary" id="btn-start-demo" style="margin-top:14px;width:100%;padding:12px;">
              🚀 লাইভ ডেমো প্রিভিউ দেখুন
            </button>
          `
              : `
            <p class="text-muted" style="margin-top:16px;font-size:0.82rem;text-align:center;">
              লগইন করার পর আপনি নতুন মেস রেজিস্ট্রেশন করতে বা ইনভাইট কোড দিয়ে আপনার মেসে যোগ দিতে পারবেন।
            </p>
          `
          }
        </section>
      </div>
    </div>
  `;
}

// ============================================================================
// 2. ONBOARDING / ACTIVE MESS DIRECTORY / REGISTRATION SCREEN
// ============================================================================
export function renderOnboardingScreen(state) {
  const {
    profile,
    isSuperAdmin,
    myMesses,
    workspace,
    activeMessesDirectory = [],
    onboardingTab = 'browse',
    dirSearch = '',
    dirOnlyAvailable = false,
  } = state;

  const statusCards = (myMesses || [])
    .map(({ mess, membership }) => {
      const st = getStatusBadge(mess.status);
      const memSt = getStatusBadge(membership.status);
      let infoLine = '';
      if (mess.status === 'pending') {
        infoLine = 'আপনার মেস রেজিস্ট্রেশনটি সুপার অ্যাডমিনের অ্যাপ্রুভালের অপেক্ষায় আছে। অ্যাপ্রুভ হলেই আপনি ম্যানেজার হিসেবে সব কার্যক্রম শুরু করতে পারবেন।';
      } else if (mess.status === 'rejected') {
        infoLine = `অ্যাডমিন রেজিস্ট্রেশনটি বাতিল করেছেন। ${mess.admin_note ? 'কারণ: ' + mess.admin_note : ''}`;
      } else if (mess.status === 'suspended') {
        infoLine = `এই মেসটি সাময়িকভাবে স্থগিত রয়েছে। ${mess.admin_note ? 'নোট: ' + mess.admin_note : ''}`;
      } else if (membership.status === 'pending') {
        infoLine = 'আপনার মেসে যোগদানের অনুরোধটি পাঠানো হয়েছে। মেসের বর্তমান ম্যানেজার অ্যাপ্রুভ করলেই আপনি ভেতরে ঢুকতে পারবেন।';
      } else if (membership.status === 'active') {
        infoLine = `আপনি এই মেসের সক্রিয় সদস্য (মোট সিট: ${mess.total_seats} টি)।`;
      }
      return `
        <div class="card">
          <div class="card-header" style="margin-bottom:8px;">
            <div>
              <h3 class="card-title">🏠 ${escapeHtml(mess.name)}</h3>
              <p class="card-subtitle">${escapeHtml(mess.address || 'ঠিকানা যুক্ত হয়নি')}</p>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <span class="badge ${st.cls}">মেস: ${st.label}</span>
              ${membership.status !== 'active' ? `<span class="badge ${memSt.cls}">সদস্যপদ: ${memSt.label}</span>` : ''}
            </div>
          </div>
          <p class="text-muted" style="margin:0 0 12px;font-size:0.9rem;">${escapeHtml(infoLine)}</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            ${
              mess.status === 'active' && membership.status === 'active'
                ? `<button type="button" class="btn btn-primary btn-sm" data-select-mess="${escapeHtml(mess.id)}">এই মেসে প্রবেশ করুন →</button>`
                : `<button type="button" class="btn btn-secondary btn-sm" id="btn-refresh-status">🔄 স্ট্যাটাস রিফ্রেশ করুন</button>`
            }
          </div>
        </div>
      `;
    })
    .join('');

  const myActiveMess = (myMesses || []).find(
    (x) => x.mess.status === 'active' && x.membership.status === 'active'
  );

  // Filter Active Messes Directory
  const q = dirSearch.trim().toLowerCase();
  const filteredDir = activeMessesDirectory.filter((m) => {
    if (dirOnlyAvailable && m.available_seats <= 0) return false;
    if (!q) return true;
    return (
      (m.name || '').toLowerCase().includes(q) ||
      (m.address || '').toLowerCase().includes(q) ||
      (m.manager_name || '').toLowerCase().includes(q) ||
      (m.description || '').toLowerCase().includes(q)
    );
  });

  const browseTabHtml = `
    <div class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">🏘️ চলমান অ্যাক্টিভ মেসসমূহ (${activeMessesDirectory.length} টি)</h2>
          <p class="card-subtitle">আপনার পছন্দের মেসের ঠিকানা, ম্যানেজার ও খালি সিট দেখে সরাসরি যোগদান বা মেস পরিবর্তনের অনুরোধ পাঠান।</p>
        </div>
        <button type="button" class="btn btn-secondary btn-sm" id="btn-refresh-directory">🔄 রিফ্রেশ</button>
      </div>

      ${
        myActiveMess
          ? `
        <div class="alert alert-important" style="margin-bottom:14px;">
          <span>🔒</span>
          <div style="font-size:0.86rem;">
            আপনি বর্তমানে <strong>${escapeHtml(myActiveMess.mess.name)}</strong>-এর সক্রিয় সদস্য। অন্য মেসে যেতে চাইলে বর্তমান ম্যানেজার ও <strong>সুপার অ্যাডমিনের অনুমতি</strong> ছাড়া পরিবর্তন হবে না — নিচের পছন্দের মেস থেকে <strong>মেস পরিবর্তনের অনুরোধ</strong> পাঠান।
          </div>
        </div>
      `
          : ''
      }

      <div style="display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin-bottom:16px;">
        <input
          type="search"
          id="dir-search-input"
          class="form-input"
          style="flex:1;min-width:220px;"
          placeholder="🔍 মেসের নাম, এলাকা বা ঠিকানা দিয়ে খুঁজুন..."
          value="${escapeHtml(dirSearch)}"
        />
        <label style="display:inline-flex;align-items:center;gap:7px;cursor:pointer;font-size:0.9rem;font-weight:600;white-space:nowrap;">
          <input type="checkbox" id="dir-only-available" ${dirOnlyAvailable ? 'checked' : ''} />
          <span>শুধু খালি সিট আছে</span>
        </label>
      </div>

      ${
        filteredDir.length
          ? `
        <div class="directory-grid">
          ${filteredDir
            .map((m) => {
              const isFull = m.available_seats <= 0;
              const pct = Math.min(100, Math.round(((m.occupied_seats || 0) / Math.max(m.total_seats || 1, 1)) * 100));
              let actionBtn = '';
              if (m.my_membership_status === 'active') {
                actionBtn = `<button type="button" class="btn btn-primary btn-sm" style="width:100%;" data-select-mess="${escapeHtml(m.id)}">✓ আপনি সদস্য — প্রবেশ করুন →</button>`;
              } else if (m.my_membership_status === 'pending') {
                actionBtn = `<button type="button" class="btn btn-secondary btn-sm" style="width:100%;" disabled>⏳ আপনার অনুরোধ পেন্ডিং আছে</button>`;
              } else if (isFull) {
                actionBtn = `<button type="button" class="btn btn-secondary btn-sm" style="width:100%;" disabled>🚫 সিট পূর্ণ — যুক্ত হওয়া যাবে না</button>`;
              } else if (myActiveMess) {
                actionBtn = `<button type="button" class="btn btn-secondary btn-sm" style="width:100%;" data-request-transfer="${escapeHtml(m.id)}">🔄 এই মেসে পরিবর্তনের অনুরোধ (${m.available_seats} সিট খালি)</button>`;
              } else {
                actionBtn = `<button type="button" class="btn btn-primary btn-sm" style="width:100%;" data-join-direct="${escapeHtml(m.id)}">🤝 এই মেসে যোগ দিন (${m.available_seats} টি সিট খালি)</button>`;
              }

              return `
                <article class="mess-dir-card ${isFull ? 'is-full' : ''}">
                  <div>
                    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:8px;">
                      <h3 style="margin:0;font-size:1.05rem;">🏠 ${escapeHtml(m.name)}</h3>
                      <span class="badge ${isFull ? 'badge-danger' : 'badge-success'}">
                        ${isFull ? '🚫 সিট পূর্ণ' : `✅ ${m.available_seats} সিট খালি`}
                      </span>
                    </div>
                    <div class="text-muted" style="font-size:0.86rem;display:grid;gap:4px;">
                      <div>📍 ${escapeHtml(m.address || 'ঠিকানা উল্লেখ নেই')}</div>
                      <div>👑 ম্যানেজার: <strong>${escapeHtml(m.manager_name || 'নির্ধারিত নয়')}</strong></div>
                      <div>📞 যোগাযোগ: ${escapeHtml(m.contact_phone || '—')}</div>
                      ${
                        Number(m.total_house_rent) > 0
                          ? `<div>🏠 মোট বাসা ভাড়া: <strong>${formatMoney(m.total_house_rent)}</strong> (পূর্ণ হলে প্রতি সিট ≈ ${formatMoney(Number(m.total_house_rent) / Math.max(m.total_seats || 1, 1))})</div>`
                          : ''
                      }
                    </div>
                    ${m.description ? `<p class="text-muted" style="margin:8px 0 0;font-size:0.84rem;">${escapeHtml(m.description)}</p>` : ''}
                  </div>

                  <div class="stack" style="gap:10px;">
                    <div class="seat-bar-wrap">
                      <div style="display:flex;justify-content:space-between;font-size:0.8rem;font-weight:600;">
                        <span>সিট অবস্থা: ${m.occupied_seats} / ${m.total_seats} জন</span>
                        <span class="${isFull ? 'text-danger' : 'text-success'}">${isFull ? 'কোনো সিট খালি নেই' : `${m.available_seats} টি খালি`}</span>
                      </div>
                      <div class="seat-bar-track">
                        <div class="seat-bar-fill ${isFull ? 'full' : ''}" style="width:${pct}%"></div>
                      </div>
                    </div>
                    ${actionBtn}
                  </div>
                </article>
              `;
            })
            .join('')}
        </div>
      `
          : `
        <div class="empty-state">
          <div class="empty-state-icon">🏘️</div>
          ${
            activeMessesDirectory.length === 0
              ? 'এখনো কোনো অ্যাক্টিভ মেস পাওয়া যায়নি। আপনি চাইলে "নতুন মেস রেজিস্ট্রেশন" ট্যাব থেকে আপনার মেস তৈরি করতে পারেন!'
              : 'আপনার সার্চ বা ফিল্টার অনুযায়ী কোনো মেস পাওয়া যায়নি।'
          }
        </div>
      `
      }
    </div>
  `;

  const registerTabHtml = `
    <div class="card" style="max-width:680px;margin:0 auto;width:100%;">
      <div class="card-header">
        <div>
          <h2 class="card-title">✨ নতুন মেস রেজিস্ট্রেশন করুন</h2>
          <p class="card-subtitle">রেজিস্ট্রেশন করলে সুপার অ্যাডমিন অ্যাপ্রুভ করবেন, এরপর মেস অ্যাক্টিভ হবে এবং আপনি ম্যানেজার হিসেবে সদস্য যুক্ত করতে পারবেন।</p>
        </div>
      </div>
      <form id="form-register-mess" class="form-grid">
        <div class="form-group full">
          <label class="form-label" for="reg-mess-name">মেসের নাম *</label>
          <input class="form-input" id="reg-mess-name" name="name" required placeholder="যেমন: স্বপ্ননীড় ছাত্রাবাস" />
        </div>
        <div class="form-group full">
          <label class="form-label" for="reg-mess-address">মেসের ঠিকানা ও এলাকা *</label>
          <input class="form-input" id="reg-mess-address" name="address" required placeholder="বাসা নং, রোড, এলাকা, শহর" />
        </div>
        <div class="form-group">
          <label class="form-label" for="reg-mess-phone">যোগাযোগের মোবাইল *</label>
          <input class="form-input" id="reg-mess-phone" name="contactPhone" required placeholder="017XXXXXXXX" value="${escapeHtml(profile?.phone || '')}" />
        </div>
        <div class="form-group">
          <label class="form-label" for="reg-mess-seats">মেসের মোট সিট সংখ্যা (ম্যানেজারসহ) *</label>
          <input class="form-input" id="reg-mess-seats" name="totalSeats" type="number" min="1" max="500" required placeholder="যেমন: 10" value="10" />
          <small class="text-muted" style="font-size:0.77rem;">সিট পূর্ণ হয়ে গেলে নতুন কেউ এই মেসে যুক্ত হতে পারবে না।</small>
        </div>
        <div class="form-group full">
          <label class="form-label" for="reg-mess-rent">মোট মাসিক বাসা ভাড়া (টাকা) *</label>
          <input class="form-input" id="reg-mess-rent" name="totalHouseRent" type="number" min="0" step="1" required placeholder="যেমন: 27000" value="0" />
          <small class="text-muted" style="font-size:0.77rem;">পুরো মেসের মোট বাসা ভাড়া দিন — যতজন সদস্য যুক্ত হবে সবার মাঝে অটোমেটিক সমান ভাগ হয়ে সিট ভাড়া হিসাব হবে।</small>
        </div>
        <div class="form-group">
          <label class="form-label">মেসে রান্নার খালা আছে কি না? *</label>
          <div style="display:flex;gap:14px;padding:8px 0;flex-wrap:wrap;">
            <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;font-weight:600;">
              <input type="radio" name="hasKhala" value="true" /> খালা আছে
            </label>
            <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;font-weight:600;">
              <input type="radio" name="hasKhala" value="false" checked /> খালা নাই
            </label>
          </div>
        </div>
        <div class="form-group hidden" id="reg-khala-bill-wrap">
          <label class="form-label" for="reg-khala-bill">মাসিক খালার খরচ (টাকা)</label>
          <input class="form-input" id="reg-khala-bill" name="khalaMonthlyBill" type="number" min="0" step="1" value="0" placeholder="যেমন: 2500" />
        </div>
        <div class="form-group full">
          <label class="form-label" for="reg-mess-desc">মেস সম্পর্কে তথ্য (খাবার, রুম সুবিধা ইত্যাদি)</label>
          <textarea class="form-textarea" id="reg-mess-desc" name="description" placeholder="রুমের ধরন, খাবার নিয়ম, মিল সিস্টেম বা আশপাশের তথ্য..."></textarea>
        </div>
        <div class="form-group full">
          <button type="submit" class="btn btn-primary" style="width:100%;">📩 রেজিস্ট্রেশন জমা দিন</button>
        </div>
      </form>
    </div>
  `;

  const codeTabHtml = `
    <div class="card" style="max-width:560px;margin:0 auto;width:100%;">
      <div class="card-header">
        <div>
          <h2 class="card-title">🔑 ইনভাইট কোড দিয়ে মেসে যোগ দিন</h2>
          <p class="card-subtitle">মেসের ম্যানেজারের দেওয়া ইনভাইট কোড ব্যবহার করে সরাসরি যোগদানের অনুরোধ পাঠান (সিট খালি থাকা সাপেক্ষে)।</p>
        </div>
      </div>
      <form id="form-join-mess" class="form-grid">
        <div class="form-group full">
          <label class="form-label" for="join-code">মেস ইনভাইট কোড *</label>
          <input class="form-input" id="join-code" name="joinCode" required placeholder="যেমন: MS-7K4P9X" style="text-transform:uppercase;letter-spacing:0.06em;font-weight:700;" />
        </div>
        <div class="form-group">
          <label class="form-label" for="join-room">রুম / সিট নং</label>
          <input class="form-input" id="join-room" name="roomNo" placeholder="যেমন: রুম ১০২ (সিট এ)" />
        </div>
        <div class="form-group">
          <label class="form-label" for="join-phone">আপনার মোবাইল নম্বর</label>
          <input class="form-input" id="join-phone" name="phone" placeholder="017XXXXXXXX" value="${escapeHtml(profile?.phone || '')}" />
        </div>
        <div class="form-group full">
          <button type="submit" class="btn btn-primary" style="width:100%;">🤝 যোগদানের অনুরোধ পাঠান</button>
        </div>
      </form>
    </div>
  `;

  return `
    <div style="min-height:100dvh;background:var(--bg);padding-bottom:48px;">
      <header class="topbar">
        <div class="topbar-left">
          <div class="brand-logo" style="width:34px;height:34px;font-size:1rem;">মে</div>
          <h1 class="topbar-title">${escapeHtml(CONFIG.APP_NAME)}</h1>
        </div>
        <div class="topbar-right">
          ${
            workspace
              ? `<button type="button" class="btn btn-secondary btn-sm" id="btn-back-to-mess">← আমার মেসে ফিরুন</button>`
              : ''
          }
          ${
            isSuperAdmin
              ? `<button type="button" class="btn btn-primary btn-sm" data-open-admin="true">🛡️ সুপার অ্যাডমিন প্যানেল</button>`
              : ''
          }
          <button type="button" class="btn-icon" id="btn-theme-toggle" title="থিম পরিবর্তন">🌓</button>
          <div class="user-chip">
            ${renderAvatar(profile, true)}
            <span style="font-size:0.88rem;font-weight:600;">${escapeHtml(profile?.full_name || '')}</span>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" id="btn-logout">লগআউট</button>
        </div>
      </header>

      <div class="onboarding-container stack">
        ${
          statusCards
            ? `<div class="stack"><h2 style="margin:0;font-size:1.12rem;">আপনার মেস স্ট্যাটাস</h2>${statusCards}</div>`
            : ''
        }

        <div style="display:flex;justify-content:center;">
          <div class="tabs" style="flex-wrap:wrap;">
            <button type="button" class="tab-btn ${onboardingTab === 'browse' ? 'active' : ''}" data-onboarding-tab="browse">🏘️ অ্যাক্টিভ মেস খুঁজুন (${activeMessesDirectory.length})</button>
            <button type="button" class="tab-btn ${onboardingTab === 'register' ? 'active' : ''}" data-onboarding-tab="register">✨ নতুন মেস রেজিস্ট্রেশন</button>
            <button type="button" class="tab-btn ${onboardingTab === 'code' ? 'active' : ''}" data-onboarding-tab="code">🔑 ইনভাইট কোড</button>
          </div>
        </div>

        ${onboardingTab === 'register' ? registerTabHtml : onboardingTab === 'code' ? codeTabHtml : browseTabHtml}
      </div>
    </div>
  `;
}

// ============================================================================
// 3. MAIN APPLICATION SHELL (3-PART GROUPED SIDEBAR WITH SUB-MENUS)
// ============================================================================
const PAGE_TITLES = {
  dashboard: 'ড্যাশবোর্ড',
  deposits: 'টাকা জমা',
  meals: 'দৈনিক মিল হিসাব',
  bazar: 'বাজার ও খাবার খরচ',
  rent: 'বাসা ভাড়া (সমান ভাগ)',
  expenses: 'বিদ্যুৎ, গ্যাস ও মেস খরচ',
  summary: 'মাসিক চূড়ান্ত হিসাব',
  members: 'সদস্য ও মেসের তথ্য',
  managers: 'ম্যানেজার রোটেশন',
  notices: 'নোটিশ বোর্ডসমূহ',
  admin: 'সুপার অ্যাডমিন — মেস অ্যাপ্রুভাল প্যানেল',
};

export function renderAppShell(state, contentHtml) {
  const {
    profile,
    isSuperAdmin,
    workspace,
    selectedMonth,
    activeView,
    depositFilter = 'all',
    myMesses,
    activeMessId,
  } = state;

  const mess = workspace?.mess;
  const isCurrentManager = Boolean(
    !isSuperAdmin && mess && mess.status === 'active' && workspace.currentManagerId === profile.id
  );
  const canManage = canManageMess(state);
  const unreadCount = (workspace?.notifications || []).filter((n) => !n.isRead).length;
  const pendingMembersCount =
    (workspace?.members || []).filter((m) => m.status === 'pending').length +
    (workspace?.exitRequests || []).filter((r) => r.status === 'pending_manager').length;
  const pendingMealApprovalsCount =
    (workspace?.mealOffRequests || []).filter((r) => r.status === 'pending').length +
    (workspace?.mealSubmissions || []).filter((s) => s.status === 'pending').length;
  const manageTotalBadge = unreadCount + (canManage ? pendingMembersCount : 0);
  const adminTotalBadge = isSuperAdmin
    ? (state.adminMesses || []).filter((m) => m.status === 'pending').length +
      (state.adminExitRequests || []).filter((r) => r.status === 'pending_admin').length
    : 0;

  const curMonth = getCurrentDhakaMonth();
  const monthOptions = getMonthOptions(curMonth);
  if (!monthOptions.some((o) => o.value === selectedMonth)) {
    monthOptions.push({ value: selectedMonth, label: formatMonthBn(selectedMonth) });
    monthOptions.sort((a, b) => a.value.localeCompare(b.value));
  }

  const activeMessesList = (myMesses || []).filter(
    (x) => x.mess.status === 'active' && x.membership.status === 'active'
  );

  const messMenuHtml = mess
    ? `
      <!-- Top Standalone Dashboard -->
      <button type="button" class="nav-item ${activeView === 'dashboard' ? 'active' : ''}" data-nav="dashboard">
        <span>📊</span>
        <span>ড্যাশবোর্ড</span>
      </button>

      <!-- PART 1: জমার অংশ -->
      <details open class="nav-group group-income">
        <summary class="nav-group-summary">
          <span class="nav-group-title"><span>💵</span><span>জমার অংশ</span></span>
          <span class="nav-group-chevron">▶</span>
        </summary>
        <div class="nav-submenu">
          <button type="button" class="nav-subitem ${activeView === 'deposits' && depositFilter === 'meal' ? 'active' : ''}" data-nav="deposits" data-deposit-filter="meal">
            <span>🤝</span><span>ম্যানেজারকে জমা</span>
          </button>
          <button type="button" class="nav-subitem ${activeView === 'deposits' && depositFilter === 'fixed' ? 'active' : ''}" data-nav="deposits" data-deposit-filter="fixed">
            <span>🏠</span><span>বাসা ভাড়া জমা</span>
          </button>
          <button type="button" class="nav-subitem ${activeView === 'deposits' && depositFilter === 'all' ? 'active' : ''}" data-nav="deposits" data-deposit-filter="all">
            <span>📋</span><span>সকল জমার তালিকা</span>
          </button>
        </div>
      </details>

      <!-- PART 2: খরচের অংশ -->
      <details open class="nav-group group-expense">
        <summary class="nav-group-summary">
          <span class="nav-group-title">
            <span>🧾</span><span>খরচের অংশ</span>
            ${canManage && pendingMealApprovalsCount > 0 ? `<span class="badge badge-danger" style="padding:1px 6px;font-size:0.68rem;">${pendingMealApprovalsCount}</span>` : ''}
          </span>
          <span class="nav-group-chevron">▶</span>
        </summary>
        <div class="nav-submenu">
          <button type="button" class="nav-subitem ${activeView === 'meals' ? 'active' : ''}" data-nav="meals">
            <span>🍛</span><span>দৈনিক মিল হিসাব</span>
            ${canManage && pendingMealApprovalsCount > 0 ? `<span class="nav-badge">${pendingMealApprovalsCount}</span>` : ''}
          </button>
          <button type="button" class="nav-subitem ${activeView === 'bazar' ? 'active' : ''}" data-nav="bazar">
            <span>🛒</span><span>বাজার ও খাবার খরচ</span>
          </button>
          <button type="button" class="nav-subitem ${activeView === 'rent' ? 'active' : ''}" data-nav="rent">
            <span>🏠</span><span>বাসা ভাড়া (সমান ভাগ)</span>
          </button>
          <button type="button" class="nav-subitem ${activeView === 'expenses' ? 'active' : ''}" data-nav="expenses">
            <span>⚡</span><span>বিদ্যুৎ, গ্যাস ও মেস খরচ</span>
          </button>
          <button type="button" class="nav-subitem ${activeView === 'summary' ? 'active' : ''}" data-nav="summary">
            <span>📑</span><span>মাসিক চূড়ান্ত হিসাব</span>
          </button>
        </div>
      </details>

      <!-- PART 3: পরিচালনা অংশ (মেস ম্যানেজার / অ্যাডমিন পরিচালনা) -->
      <details open class="nav-group group-manage">
        <summary class="nav-group-summary">
          <span class="nav-group-title">
            <span>⚙️</span><span>${isSuperAdmin ? 'অ্যাডমিন পরিচালনা' : 'মেস পরিচালনা'}</span>
            ${manageTotalBadge > 0 ? `<span class="badge badge-danger" style="padding:1px 6px;font-size:0.68rem;">${manageTotalBadge}</span>` : ''}
          </span>
          <span class="nav-group-chevron">▶</span>
        </summary>
        <div class="nav-submenu">
          <button type="button" class="nav-subitem ${activeView === 'members' ? 'active' : ''}" data-nav="members">
            <span>👥</span><span>সদস্য ও মেসের তথ্য</span>
            ${canManage && pendingMembersCount > 0 ? `<span class="nav-badge">${pendingMembersCount}</span>` : ''}
          </button>
          <button type="button" class="nav-subitem ${activeView === 'managers' ? 'active' : ''}" data-nav="managers">
            <span>👑</span><span>ম্যানেজার রোটেশন</span>
          </button>
          <button type="button" class="nav-subitem ${activeView === 'notices' ? 'active' : ''}" data-nav="notices">
            <span>🔔</span><span>নোটিশ বোর্ড</span>
            ${unreadCount > 0 ? `<span class="nav-badge">${unreadCount}</span>` : ''}
          </button>
          ${
            !isSuperAdmin
              ? `
            <button type="button" class="nav-subitem" id="btn-open-onboarding">
              <span>➕</span><span>নতুন মেস / যোগ দিন</span>
            </button>
          `
              : ''
          }
          <button type="button" class="nav-subitem" id="btn-edit-profile">
            <span>👤</span><span>আমার প্রোফাইল</span>
          </button>
        </div>
      </details>
    `
    : `
      <details open class="nav-group group-manage">
        <summary class="nav-group-summary">
          <span class="nav-group-title"><span>⚙️</span><span>অ্যাডমিন পরিচালনা</span></span>
          <span class="nav-group-chevron">▶</span>
        </summary>
        <div class="nav-submenu">
          <button type="button" class="nav-subitem" id="btn-edit-profile">
            <span>👤</span><span>আমার প্রোফাইল</span>
          </button>
        </div>
      </details>
    `;

  const adminNavHtml = isSuperAdmin
    ? `
      <button type="button" class="nav-item ${activeView === 'admin' ? 'active' : ''}" data-nav="admin" style="margin-bottom:4px;">
        <span>🛡️</span>
        <span>মেস অ্যাপ্রুভাল প্যানেল</span>
        ${adminTotalBadge > 0 ? `<span class="nav-badge">${adminTotalBadge}</span>` : ''}
      </button>
    `
    : '';

  const pageTitle =
    activeView === 'deposits'
      ? depositFilter === 'meal'
        ? 'জমার অংশ — ম্যানেজারকে জমা'
        : depositFilter === 'fixed'
          ? 'জমার অংশ — বাসা ভাড়া জমা'
          : 'জমার অংশ — সকল তালিকা'
      : PAGE_TITLES[activeView] || 'ড্যাশবোর্ড';

  return `
    <div class="app-shell">
      <div class="sidebar-backdrop" id="sidebar-backdrop"></div>
      <aside class="sidebar" id="sidebar">
        <div class="sidebar-brand">
          <div class="brand-logo">${isSuperAdmin ? '🛡️' : 'মে'}</div>
          <div class="brand-text">
            <strong>${escapeHtml(mess?.name || CONFIG.APP_NAME)}</strong>
            <span>${isSuperAdmin ? (mess ? '🛡️ সুপার অ্যাডমিন (তদারকি)' : '🛡️ সুপার অ্যাডমিন') : isCurrentManager ? '👑 বর্তমান ম্যানেজার' : '👤 মেস সদস্য'}</span>
          </div>
        </div>

        <nav class="sidebar-nav" aria-label="প্রধান মেনু">
          ${adminNavHtml}
          ${messMenuHtml}
        </nav>

        <div class="sidebar-footer">
          ${
            activeMessesList.length > 1
              ? `
            <select class="form-select" id="mess-switcher" style="font-size:0.84rem;padding:6px 8px;" aria-label="মেস পরিবর্তন">
              ${activeMessesList
                .map(
                  (x) =>
                    `<option value="${escapeHtml(x.mess.id)}" ${x.mess.id === activeMessId ? 'selected' : ''}>🏠 ${escapeHtml(x.mess.name)}</option>`
                )
                .join('')}
            </select>
          `
              : ''
          }
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <div class="user-chip" style="min-width:0;">
              ${renderAvatar(profile, true)}
              <div style="min-width:0;">
                <div style="font-size:0.84rem;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(profile?.full_name || '')}</div>
                <div style="font-size:0.74rem;color:var(--text-soft);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(profile?.email || '')}</div>
              </div>
            </div>
            <button type="button" class="btn-icon" id="btn-logout" title="লগআউট" aria-label="লগআউট">🚪</button>
          </div>
        </div>
      </aside>

      <div class="main-area">
        <header class="topbar">
          <div class="topbar-left">
            <button type="button" class="btn-icon mobile-menu-btn" id="btn-mobile-menu" aria-label="মেনু">☰</button>
            <h1 class="topbar-title">${escapeHtml(pageTitle)}</h1>
          </div>
          <div class="topbar-right">
            ${
              mess && activeView !== 'admin'
                ? `
              <div class="month-picker" title="মাস পরিবর্তন করুন">
                <button type="button" class="btn-ghost btn-sm" id="btn-prev-month" style="padding:3px 7px;" aria-label="আগের মাস">◀</button>
                <select id="select-month" aria-label="মাস নির্বাচন">
                  ${monthOptions
                    .map(
                      (o) =>
                        `<option value="${o.value}" ${o.value === selectedMonth ? 'selected' : ''}>${o.label}</option>`
                    )
                    .join('')}
                </select>
                <button type="button" class="btn-ghost btn-sm" id="btn-next-month" style="padding:3px 7px;" aria-label="পরের মাস">▶</button>
              </div>
              <button type="button" class="btn-icon" data-nav="notices" title="নোটিফিকেশন" aria-label="নোটিফিকেশন">
                🔔
                ${unreadCount > 0 ? `<span style="position:absolute;top:-4px;right:-4px;background:var(--danger);color:#fff;font-size:0.68rem;font-weight:700;padding:1px 5px;border-radius:99px;">${unreadCount}</span>` : ''}
              </button>
            `
                : ''
            }
            <button type="button" class="btn-icon" id="btn-theme-toggle" title="থিম পরিবর্তন (ডার্ক/লাইট)" aria-label="থিম পরিবর্তন">🌓</button>
          </div>
        </header>

        <main class="main-content">
          ${
            isSuperAdmin && mess && activeView !== 'admin'
              ? `
            <div class="alert alert-info no-print" style="margin-bottom:16px;align-items:center;justify-content:space-between;flex-wrap:wrap;">
              <div style="display:flex;align-items:center;gap:10px;">
                <span style="font-size:1.2rem;">🛡️</span>
                <div>
                  <strong>সুপার অ্যাডমিন তদারকি ও সাপোর্ট মোড — ${escapeHtml(mess.name)}</strong><br />
                  <span style="font-size:0.84rem;">আপনি এই মেসের সদস্য বা ম্যানেজার নন এবং কোনো সিট দখল করেননি — তবে সব হিসাব তদারকি ও যেকোনো সমস্যা সমাধান করতে পারবেন।</span>
                </div>
              </div>
              <button type="button" class="btn btn-secondary btn-sm" data-nav="admin">← সব মেসের তালিকায় ফিরুন</button>
            </div>
          `
              : ''
          }
          ${contentHtml}
        </main>
      </div>

      ${
        mess
          ? `
        <nav class="mobile-bottom-nav" aria-label="দ্রুত নেভিগেশন">
          <button type="button" class="${activeView === 'dashboard' ? 'active' : ''}" data-nav="dashboard"><span>📊</span>হোম</button>
          <button type="button" class="${activeView === 'deposits' ? 'active' : ''}" data-nav="deposits" data-deposit-filter="all"><span>💵</span>জমা</button>
          <button type="button" class="${activeView === 'meals' ? 'active' : ''}" data-nav="meals"><span>🍛</span>মিল</button>
          <button type="button" class="${activeView === 'bazar' || activeView === 'expenses' || activeView === 'rent' ? 'active' : ''}" data-nav="bazar"><span>🧾</span>খরচ</button>
          <button type="button" class="${activeView === 'notices' ? 'active' : ''}" data-nav="notices"><span>🔔</span>নোটিশ${unreadCount > 0 ? ` (${unreadCount})` : ''}</button>
        </nav>
      `
          : ''
      }
    </div>
  `;
}

// ============================================================================
// REUSABLE: TODAY / TOMORROW LIVE MEAL COUNT BOARD (খালার রান্নার হিসাব)
// ============================================================================
function renderLiveMealBoard(state) {
  const { workspace, liveMealDay = 'today' } = state;
  if (!workspace) return '';

  const today = getTodayDhakaDate();
  const tomorrow = getTomorrowDhakaDate();
  const targetDate = liveMealDay === 'tomorrow' ? tomorrow : today;
  const dayLabel = liveMealDay === 'tomorrow' ? 'আগামীকাল' : 'আজকে (চলমান)';

  const liveMeals = workspace.liveMeals || [];
  const mealsForTarget = liveMeals.filter((m) => m.meal_date === targetDate);
  const summary = computeDayMealLiveSummary(workspace.members, mealsForTarget);

  const offDetails = [];
  if (summary.breakfastOffNames.length) {
    offDetails.push(`🌅 সকাল বন্ধ (${summary.breakfastOff}): ${summary.breakfastOffNames.join(', ')}`);
  }
  if (summary.lunchOffNames.length) {
    offDetails.push(`☀️ দুপুর বন্ধ (${summary.lunchOff}): ${summary.lunchOffNames.join(', ')}`);
  }
  if (summary.dinnerOffNames.length) {
    offDetails.push(`🌙 রাত বন্ধ (${summary.dinnerOff}): ${summary.dinnerOffNames.join(', ')}`);
  }

  const copySummaryText =
    `${workspace.mess.name} — ${dayLabel} (${formatDateBn(targetDate)}) চলমান মিল:\n` +
    `• সকাল: ${formatMeal(summary.breakfastOn)} টি\n` +
    `• দুপুর: ${formatMeal(summary.lunchOn)} টি\n` +
    `• রাত: ${formatMeal(summary.dinnerOn)} টি` +
    (summary.guestTotal > 0 ? `\n• গেস্ট মিল: +${formatMeal(summary.guestTotal)} টি` : '');

  return `
    <section class="card live-meal-card">
      <div class="card-header" style="margin-bottom:12px;">
        <div>
          <h2 class="card-title">🍳 ${dayLabel} চলমান মিল — খালার হিসাব (${formatDateBn(targetDate)})</h2>
          <p class="card-subtitle">খালা আসলে যেকোনো সদস্য এখান থেকে দেখে সরাসরি বলে দিতে পারবেন আজ সকালে, দুপুরে ও রাতে কতটা মিল হবে।</p>
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <div class="tabs">
            <button type="button" class="tab-btn ${liveMealDay === 'today' ? 'active' : ''}" data-live-meal-day="today">আজকে</button>
            <button type="button" class="tab-btn ${liveMealDay === 'tomorrow' ? 'active' : ''}" data-live-meal-day="tomorrow">আগামীকাল</button>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" id="btn-copy-khala-summary" data-copy-text="${escapeHtml(copySummaryText)}">📋 কপি করুন</button>
        </div>
      </div>

      <div class="live-meal-grid">
        <div class="live-meal-box breakfast">
          <span class="text-muted" style="font-size:0.86rem;font-weight:600;">🌅 সকালের মিল</span>
          <div class="live-meal-count">${formatMeal(summary.breakfastOn)} টি <span style="font-size:0.86rem;font-weight:600;color:var(--success);">চালু</span></div>
          <div class="text-muted" style="font-size:0.8rem;">মোট সদস্য ${summary.totalMembers} • বন্ধ: <strong class="${summary.breakfastOff > 0 ? 'text-danger' : ''}">${summary.breakfastOff} জন</strong></div>
        </div>

        <div class="live-meal-box lunch">
          <span class="text-muted" style="font-size:0.86rem;font-weight:600;">☀️ দুপুরের মিল</span>
          <div class="live-meal-count">${formatMeal(summary.lunchOn)} টি <span style="font-size:0.86rem;font-weight:600;color:var(--success);">চালু</span></div>
          <div class="text-muted" style="font-size:0.8rem;">মোট সদস্য ${summary.totalMembers} • বন্ধ: <strong class="${summary.lunchOff > 0 ? 'text-danger' : ''}">${summary.lunchOff} জন</strong></div>
        </div>

        <div class="live-meal-box dinner">
          <span class="text-muted" style="font-size:0.86rem;font-weight:600;">🌙 রাতের মিল</span>
          <div class="live-meal-count">${formatMeal(summary.dinnerOn)} টি <span style="font-size:0.86rem;font-weight:600;color:var(--success);">চালু</span></div>
          <div class="text-muted" style="font-size:0.8rem;">মোট সদস্য ${summary.totalMembers} • বন্ধ: <strong class="${summary.dinnerOff > 0 ? 'text-danger' : ''}">${summary.dinnerOff} জন</strong></div>
        </div>
      </div>

      ${
        summary.guestTotal > 0 || offDetails.length
          ? `
        <div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--border);display:flex;flex-direction:column;gap:4px;font-size:0.84rem;">
          ${summary.guestTotal > 0 ? `<div><span class="badge badge-primary">👥 অতিরিক্ত গেস্ট মিল: +${formatMeal(summary.guestTotal)} টি</span></div>` : ''}
          ${offDetails.map((line) => `<div class="text-muted">${escapeHtml(line)}</div>`).join('')}
        </div>
      `
          : `<div class="text-muted" style="margin-top:10px;font-size:0.82rem;">✅ ${dayLabel} সব সক্রিয় সদস্যের (${summary.totalMembers} জন) ৩ বেলা মিল চালু আছে।</div>`
      }
    </section>
  `;
}

// ============================================================================
// 4. VIEW: DASHBOARD
// ============================================================================
export function renderDashboardView(state) {
  const { workspace, accounting, profile, selectedMonth, isSuperAdmin } = state;
  const curMonth = getCurrentDhakaMonth();
  const nextMonth = addMonths(curMonth, 1);
  const canManage = canManageMess(state);

  const memberMap = new Map(workspace.members.map((m) => [m.user_id, m]));
  const currentManagerMember = memberMap.get(workspace.currentManagerId);
  const nextManagerRow = workspace.monthlyManagers.find((m) => m.month_key === nextMonth);
  const myRow = accounting.memberRows.find((r) => r.userId === profile.id);

  const pinnedNotices = workspace.notifications
    .filter((n) => n.is_pinned || n.priority === 'urgent')
    .slice(0, 3);

  const pinnedHtml = pinnedNotices.length
    ? `
      <div class="stack" style="gap:10px;margin-bottom:18px;">
        ${pinnedNotices
          .map((n) => {
            const p = getPriorityMeta(n.priority);
            const alertCls = n.priority === 'urgent' ? 'alert-urgent' : n.priority === 'important' ? 'alert-important' : 'alert-info';
            return `
              <div class="alert ${alertCls}">
                <span style="font-size:1.2rem;">${p.icon}</span>
                <div style="flex:1;">
                  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                    <strong>${escapeHtml(n.title)}</strong>
                    <span class="badge ${p.cls}">${p.label}</span>
                    <span class="text-muted" style="font-size:0.78rem;">${formatDateTimeBn(n.created_at)}</span>
                  </div>
                  <div style="margin-top:3px;font-size:0.9rem;">${escapeHtml(n.message)}</div>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    `
    : '';

  const pendingOffReqs = (workspace.mealOffRequests || []).filter((r) => r.status === 'pending').length;
  const pendingMealSubs = (workspace.mealSubmissions || []).filter((s) => s.status === 'pending').length;
  const managerPendingBanner =
    canManage && (pendingOffReqs > 0 || pendingMealSubs > 0)
      ? `
      <div class="alert alert-important" style="margin-bottom:16px;align-items:center;justify-content:space-between;flex-wrap:wrap;">
        <div style="display:flex;align-items:center;gap:10px;">
          <span style="font-size:1.25rem;">⏳</span>
          <div>
            <strong>ম্যানেজার অ্যাপ্রুভাল অপেক্ষায় আছে:</strong>
            ${pendingMealSubs > 0 ? ` <strong>${pendingMealSubs} টি</strong> দৈনিক মিল সাবমিশন` : ''}
            ${pendingMealSubs > 0 && pendingOffReqs > 0 ? ' এবং ' : ''}
            ${pendingOffReqs > 0 ? ` <strong>${pendingOffReqs} টি</strong> মিল বন্ধের অনুরোধ` : ''}।
          </div>
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="btn-goto-meal-approvals">✅ এখনই যাচাই করুন →</button>
      </div>
    `
      : '';

  return `
    ${pinnedHtml}
    ${managerPendingBanner}
    ${renderLiveMealBoard(state)}

    <!-- Manager & Month Banner -->
    <div class="card" style="margin-bottom:18px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px;">
      <div style="display:flex;flex-wrap:wrap;gap:18px;align-items:center;">
        <div>
          <div class="text-muted" style="font-size:0.8rem;">নির্বাচিত মাস</div>
          <div style="font-size:1.15rem;font-weight:700;">📅 ${formatMonthBn(selectedMonth)}</div>
        </div>
        <div style="border-left:1px solid var(--border);padding-left:16px;">
          <div class="text-muted" style="font-size:0.8rem;">বর্তমান মাসের ম্যানেজার (${formatMonthBn(curMonth)})</div>
          <div style="font-weight:700;">👑 ${escapeHtml(currentManagerMember?.profile?.full_name || 'নির্ধারিত নয়')}</div>
        </div>
        <div style="border-left:1px solid var(--border);padding-left:16px;">
          <div class="text-muted" style="font-size:0.8rem;">পরবর্তী মাসের ম্যানেজার (${formatMonthBn(nextMonth)})</div>
          <div style="font-weight:700;">
            ${
              nextManagerRow
                ? `🗓️ ${escapeHtml(nextManagerRow.manager?.full_name || memberMap.get(nextManagerRow.manager_user_id)?.profile?.full_name || 'নির্ধারিত')}`
                : `<span class="text-warning">এখনো নির্ধারণ করা হয়নি</span>`
            }
          </div>
        </div>
      </div>

      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        ${
          !isSuperAdmin
            ? `
          <button type="button" class="btn btn-primary btn-sm" data-open-modal="submit-my-meal">📝 আজকের মিল জমা দিন</button>
          <button type="button" class="btn btn-secondary btn-sm" data-open-modal="meal-off">🔕 মিল বন্ধের অনুরোধ</button>
        `
            : ''
        }
        ${
          canManage
            ? `
          <button type="button" class="btn btn-secondary btn-sm" data-open-modal="bazar">+ বাজার খরচ</button>
          <button type="button" class="btn btn-secondary btn-sm" data-open-modal="deposit">+ টাকা জমা</button>
          <button type="button" class="btn btn-secondary btn-sm" data-nav="managers">👑 ম্যানেজার পরিচালনা</button>
        `
            : `<button type="button" class="btn btn-secondary btn-sm" data-nav="summary">📑 পুরো হিসাব দেখুন</button>`
        }
      </div>
    </div>

    <!-- Side-by-Side: জমার অংশ (Left) vs খরচের অংশ (Right) -->
    <div class="grid-2" style="margin-bottom:20px;">
      <section class="card" style="border-top:4px solid var(--success);">
        <div class="card-header" style="margin-bottom:12px;">
          <h2 class="card-title">💵 জমার অংশ (${formatMonthBn(selectedMonth)})</h2>
          <button type="button" class="btn btn-ghost btn-sm" data-nav="deposits" data-deposit-filter="all">বিস্তারিত →</button>
        </div>
        <div class="kpi-grid" style="margin-bottom:0;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));">
          <div class="kpi-card">
            <span class="kpi-label">ম্যানেজারকে জমা</span>
            <span class="kpi-value text-success">${formatMoney(accounting.totalManagerDeposits)}</span>
            <span class="kpi-sub">হাতে ক্যাশ: <strong class="${accounting.managerCashInHand >= 0 ? 'text-success' : 'text-danger'}">${formatMoney(accounting.managerCashInHand)}</strong></span>
          </div>
          <div class="kpi-card">
            <span class="kpi-label">বাসা ভাড়া জমা</span>
            <span class="kpi-value text-success">${formatMoney(accounting.totalHouseRentDeposits)}</span>
            <span class="kpi-sub">ভাড়া ব্যালেন্স: <strong class="${accounting.houseRentCashInHand >= 0 ? 'text-success' : 'text-danger'}">${formatMoney(accounting.houseRentCashInHand)}</strong></span>
          </div>
          <div class="kpi-card">
            <span class="kpi-label">সর্বমোট জমা</span>
            <span class="kpi-value">${formatMoney(accounting.totalDeposits)}</span>
            <span class="kpi-sub">সদস্য: ${accounting.activeMemberCount} জন</span>
          </div>
        </div>
      </section>

      <section class="card" style="border-top:4px solid #ea580c;">
        <div class="card-header" style="margin-bottom:12px;">
          <h2 class="card-title">🧾 খরচের অংশ (${formatMonthBn(selectedMonth)})</h2>
          <button type="button" class="btn btn-ghost btn-sm" data-nav="summary">চূড়ান্ত হিসাব →</button>
        </div>
        <div class="kpi-grid" style="margin-bottom:0;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));">
          <div class="kpi-card">
            <span class="kpi-label">বাজার (${formatMeal(accounting.totalMeals)} মিল)</span>
            <span class="kpi-value">${formatMoney(accounting.totalBazar)}</span>
            <span class="kpi-sub">মিল রেট: <strong style="color:var(--primary);">${formatMoney(accounting.mealRate)}</strong></span>
          </div>
          <div class="kpi-card">
            <span class="kpi-label">বিদ্যুৎ/গ্যাস${accounting.hasKhala ? '/খালা' : ''}</span>
            <span class="kpi-value">${formatMoney(accounting.totalUtilityAndKhala)}</span>
            <span class="kpi-sub">জনপ্রতি: ${formatMoney(accounting.utilityEqualPerActive)} ${accounting.hasKhala ? '• খালা অ্যাক্টিভ' : '• খালা নাই'}</span>
          </div>
          <div class="kpi-card">
            <span class="kpi-label">মোট বাসা ভাড়া</span>
            <span class="kpi-value">${formatMoney(accounting.totalHouseRent)}</span>
            <span class="kpi-sub">জনপ্রতি: <strong>${formatMoney(accounting.houseRentPerMember)}</strong></span>
          </div>
        </div>
      </section>
    </div>

    <div class="grid-2">
      <!-- My Personal Accounting Card (or Admin Supervision Summary) -->
      ${
        isSuperAdmin
          ? `
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">🛡️ মেস তদারকি সারাংশ</h2>
              <p class="card-subtitle">${escapeHtml(workspace.mess.name)} • ${escapeHtml(workspace.mess.address || '—')}</p>
            </div>
            <span class="badge ${getStatusBadge(workspace.mess.status).cls}">${getStatusBadge(workspace.mess.status).label}</span>
          </div>
          <div class="table-wrap">
            <table class="data-table" style="min-width:100%;">
              <tbody>
                <tr><td>মোট সিট / সক্রিয় সদস্য</td><td class="num fw-700">${accounting.activeMemberCount} / ${workspace.mess.total_seats} জন</td></tr>
                <tr><td>খালি সিট</td><td class="num fw-700 text-success">${Math.max(workspace.mess.total_seats - accounting.activeMemberCount, 0)} টি</td></tr>
                <tr><td>যোগাযোগের নম্বর</td><td class="num">${escapeHtml(workspace.mess.contact_phone || '—')}</td></tr>
                <tr><td>ইনভাইট কোড</td><td class="num"><code>${escapeHtml(workspace.mess.join_code)}</code></td></tr>
                <tr><td>বর্তমান ম্যানেজার</td><td class="num fw-700">${escapeHtml(currentManagerMember?.profile?.full_name || 'নির্ধারিত নয়')}</td></tr>
                <tr><td>পেন্ডিং যোগদান অনুরোধ</td><td class="num">${workspace.members.filter((m) => m.status === 'pending').length} জন</td></tr>
              </tbody>
            </table>
          </div>
          <div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-secondary btn-sm" data-nav="members">👥 সদস্য ও সিট ঠিক করুন</button>
            <button type="button" class="btn btn-secondary btn-sm" data-nav="managers">👑 ম্যানেজার পরিবর্তন/ঠিক করুন</button>
            <button type="button" class="btn btn-secondary btn-sm" data-nav="summary">📑 চূড়ান্ত হিসাব দেখুন</button>
          </div>
        </div>
      `
          : `
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">👤 আমার ব্যক্তিগত হিসাব (${formatMonthBn(selectedMonth)})</h2>
              <p class="card-subtitle">${escapeHtml(profile.full_name)} • ${escapeHtml(myRow?.roomNo || 'সদস্য')}</p>
            </div>
            ${
              myRow
                ? `<span class="badge ${myRow.netBalance >= -0.01 ? 'badge-success' : 'badge-danger'}" style="font-size:0.86rem;padding:5px 12px;">
                    ${myRow.netBalance >= -0.01 ? 'ফেরত পাবেন' : 'বকেয়া আছে'}: ${formatMoney(Math.abs(myRow.netBalance))}
                  </span>`
                : ''
            }
          </div>
          ${
            myRow
              ? `
            <div class="table-wrap">
              <table class="data-table" style="min-width:100%;">
                <tbody>
                  <tr><td>আমার মোট মিল</td><td class="num fw-700">${formatMeal(myRow.mealsCount)} টি</td></tr>
                  <tr><td>মিল খরচ (${formatMeal(myRow.mealsCount)} × ${formatMoney(accounting.mealRate)})</td><td class="num">${formatMoney(myRow.mealCost)}</td></tr>
                  <tr><td>বিদ্যুৎ, গ্যাস${accounting.hasKhala ? ', খালা' : ''} ও মেস খরচ</td><td class="num">${formatMoney(myRow.utilityShare)}</td></tr>
                  <tr><td>ম্যানেজারকে জমা</td><td class="num text-success">${formatMoney(myRow.managerDeposit)}</td></tr>
                  <tr><td>ম্যানেজার হিসাব ব্যালেন্স (+/-)</td><td class="num fw-700 ${myRow.managerBalance >= -0.01 ? 'text-success' : 'text-danger'}">${formatMoney(myRow.managerBalance, true)}</td></tr>
                  <tr><td>বাসা ভাড়া (মোট ভাড়া ÷ ${accounting.activeMemberCount} জন)</td><td class="num">${formatMoney(myRow.houseRentShare)}</td></tr>
                  <tr><td>বাসা ভাড়া জমা</td><td class="num text-success">${formatMoney(myRow.houseRentDeposit)}</td></tr>
                  <tr><td>বাসা ভাড়া ব্যালেন্স (+/-)</td><td class="num fw-700 ${myRow.houseRentBalance >= -0.01 ? 'text-success' : 'text-danger'}">${formatMoney(myRow.houseRentBalance, true)}</td></tr>
                </tbody>
                <tfoot>
                  <tr>
                    <td>সর্বমোট চূড়ান্ত ব্যালেন্স</td>
                    <td class="num ${myRow.netBalance >= -0.01 ? 'text-success' : 'text-danger'}">${formatMoney(myRow.netBalance, true)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          `
              : `<p class="text-muted">এই মাসে আপনার কোনো হিসাব এখনো যুক্ত হয়নি।</p>`
          }
        </div>
      `
      }

      <!-- Recent Bazar & Fixed Breakdown -->
      <div class="stack">
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">🛒 সাম্প্রতিক বাজার</h2>
            <button type="button" class="btn btn-ghost btn-sm" data-nav="bazar">সব দেখুন →</button>
          </div>
          ${
            workspace.bazar.length
              ? `
            <div class="stack" style="gap:10px;">
              ${workspace.bazar
                .slice(0, 4)
                .map(
                  (b) => `
                <div style="display:flex;justify-content:space-between;gap:12px;padding-bottom:10px;border-bottom:1px solid var(--border);">
                  <div>
                    <div style="font-weight:600;font-size:0.92rem;">${escapeHtml(b.items_description)}</div>
                    <div class="text-muted" style="font-size:0.8rem;">${formatDateBn(b.expense_date)} • ${escapeHtml(b.shopper_name || 'সদস্য')} • <span class="badge badge-muted">${escapeHtml(b.category)}</span></div>
                  </div>
                  <div class="fw-700" style="white-space:nowrap;">${formatMoney(b.amount)}</div>
                </div>
              `
                )
                .join('')}
            </div>
          `
              : `<div class="empty-state" style="padding:20px;">এই মাসে এখনো কোনো বাজার এন্ট্রি হয়নি।</div>`
          }
        </div>

        <div class="card">
          <div class="card-header">
            <h2 class="card-title">⚡ বিদ্যুৎ, গ্যাস ও মেস খরচ</h2>
            <button type="button" class="btn btn-ghost btn-sm" data-nav="expenses">বিস্তারিত →</button>
          </div>
          ${
            accounting.fixedByCategory.length
              ? `
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;">
              ${accounting.fixedByCategory
                .map(
                  ([cat, amt]) => `
                <div style="background:var(--surface-2);border:1px solid var(--border);border-radius:10px;padding:10px 12px;">
                  <div class="text-muted" style="font-size:0.8rem;">${escapeHtml(cat)}</div>
                  <div class="fw-700" style="font-size:1.05rem;">${formatMoney(amt)}</div>
                </div>
              `
                )
                .join('')}
            </div>
          `
              : `<div class="empty-state" style="padding:18px;">এই মাসে এখনো কোনো ফিক্সড/ইউটিলিটি বিল যোগ করা হয়নি।</div>`
          }
        </div>
      </div>
    </div>
  `;
}

// ============================================================================
// 5. VIEW: DAILY MEALS, SELF-SUBMISSION, MEAL-OFF REQUESTS & MANAGER APPROVALS
// ============================================================================
function formatOffSlots(rec) {
  const parts = [];
  if (rec.off_breakfast) parts.push('সকাল');
  if (rec.off_lunch) parts.push('দুপুর');
  if (rec.off_dinner) parts.push('রাত');
  return parts.length === 3 ? 'পুরো দিন' : parts.join(', ');
}

function slotLabelBn(slot) {
  if (slot === 'breakfast') return 'সকাল';
  if (slot === 'lunch') return 'দুপুর';
  if (slot === 'dinner') return 'রাত';
  return slot || '';
}

function renderReqStatusBadge(status) {
  const map = {
    pending: { label: '⏳ ম্যানেজার অ্যাপ্রুভাল পেন্ডিং', cls: 'badge-warning' },
    approved: { label: '✅ অ্যাপ্রুভড', cls: 'badge-success' },
    modified: { label: '✏️ ম্যানেজার সংশোধন করে সেভ করেছেন', cls: 'badge-info' },
    rejected: { label: '❌ বাতিল', cls: 'badge-danger' },
    cancelled: { label: 'বাতিল করা হয়েছে', cls: 'badge-muted' },
  };
  const m = map[status] || { label: status, cls: 'badge-muted' };
  return `<span class="badge ${m.cls}">${m.label}</span>`;
}

export function renderMealsView(state) {
  const { workspace, selectedMonth, selectedMealDate, mealTab, profile, isSuperAdmin } = state;
  const isCurrentManager = canManageMess(state);
  const activeMembers = workspace.members.filter((m) => m.status === 'active');
  const memberMap = new Map(workspace.members.map((m) => [m.user_id, m]));
  const today = getTodayDhakaDate();
  const tomorrow = getTomorrowDhakaDate();
  const dayAfterTomorrow = addDays(tomorrow, 1);
  const defaultResumeDate = addDays(dayAfterTomorrow, 1);

  const upcomingOffs = workspace.upcomingMealOffs || [];
  const mealOffRequests = workspace.mealOffRequests || [];
  const mealSubmissions = workspace.mealSubmissions || [];

  const pendingOffRequests = mealOffRequests.filter((r) => r.status === 'pending');
  const pendingSubmissions = mealSubmissions.filter((s) => s.status === 'pending');
  const totalPendingApprovals = pendingOffRequests.length + pendingSubmissions.length;

  // Map existing meals & pending submissions for selectedMealDate
  const dayMealsMap = new Map();
  for (const m of workspace.meals) {
    if (m.meal_date === selectedMealDate) dayMealsMap.set(m.user_id, m);
  }
  const dayPendingSubMap = new Map();
  for (const s of pendingSubmissions) {
    if (s.meal_date === selectedMealDate) dayPendingSubMap.set(s.user_id, s);
  }

  // Monthly matrix data
  const days = getDaysInMonth(selectedMonth);
  const matrixMap = new Map();
  const memberMonthTotals = new Map();
  const dayTotals = new Map();

  for (const m of workspace.meals) {
    const s =
      (Number(m.breakfast) || 0) +
      (Number(m.lunch) || 0) +
      (Number(m.dinner) || 0) +
      (Number(m.guest_meal) || 0);
    matrixMap.set(`${m.user_id}_${m.meal_date}`, s);
    memberMonthTotals.set(m.user_id, (memberMonthTotals.get(m.user_id) || 0) + s);
    dayTotals.set(m.meal_date, (dayTotals.get(m.meal_date) || 0) + s);
  }

  const dailyViewHtml = `
    <div class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">🍛 দৈনিক মিল এন্ট্রি ও তালিকা</h2>
          <p class="card-subtitle">ম্যানেজার এখান থেকে সরাসরি মিল লিখতে বা অ্যাপ্রুভাল কিউ থেকে সদস্যদের জমা দেওয়া মিল যাচাই করতে পারবেন।</p>
        </div>
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
          <label class="form-label" for="meal-date-picker" style="margin:0;">তারিখ:</label>
          <input type="date" id="meal-date-picker" class="form-input" style="width:auto;" value="${escapeHtml(selectedMealDate)}" min="${selectedMonth}-01" max="${days[days.length - 1]}" />
          ${
            isCurrentManager
              ? `<button type="button" class="btn btn-secondary btn-sm" id="btn-fill-default-meals">⚡ সবার স্ট্যান্ডার্ড মিল (বন্ধ বাদে)</button>`
              : ''
          }
        </div>
      </div>

      <form id="form-daily-meals">
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>সদস্য</th>
                <th class="center">সকাল</th>
                <th class="center">দুপুর</th>
                <th class="center">রাত</th>
                <th class="center">গেস্ট মিল</th>
                <th class="center">আজকের মোট</th>
                <th>নোট</th>
              </tr>
            </thead>
            <tbody>
              ${activeMembers
                .map((m) => {
                  const rec = dayMealsMap.get(m.user_id) || {
                    breakfast: 0, lunch: 0, dinner: 0, guest_meal: 0, note: '',
                    is_member_off: false, off_breakfast: false, off_lunch: false, off_dinner: false,
                  };
                  const pendingSub = dayPendingSubMap.get(m.user_id);
                  const rowSum =
                    (Number(rec.breakfast) || 0) +
                    (Number(rec.lunch) || 0) +
                    (Number(rec.dinner) || 0) +
                    (Number(rec.guest_meal) || 0);
                  const dis = isCurrentManager ? '' : 'disabled';
                  const offStyle = 'border-color:var(--danger);background:var(--danger-bg);';
                  return `
                    <tr data-meal-row="${escapeHtml(m.user_id)}">
                      <td>
                        <div class="user-chip">
                          ${renderAvatar(m.profile, true)}
                          <div>
                            <div style="font-weight:600;">
                              ${escapeHtml(m.profile?.full_name || 'সদস্য')}
                              ${rec.is_member_off ? `<span class="badge badge-danger" style="margin-left:4px;">🔕 বন্ধ (${escapeHtml(formatOffSlots(rec))})</span>` : ''}
                              ${pendingSub ? `<span class="badge badge-warning" style="margin-left:4px;">📝 পেন্ডিং সাবমিশন</span>` : ''}
                            </div>
                            <div class="text-muted" style="font-size:0.76rem;">${escapeHtml(m.room_no || '')}</div>
                          </div>
                        </div>
                      </td>
                      <td class="center"><input type="number" step="0.5" min="0" max="20" class="meal-num-input" data-field="breakfast" data-slot-off="${rec.off_breakfast ? 'true' : 'false'}" style="${rec.off_breakfast ? offStyle : ''}" value="${rec.breakfast}" ${dis} /></td>
                      <td class="center"><input type="number" step="0.5" min="0" max="20" class="meal-num-input" data-field="lunch" data-slot-off="${rec.off_lunch ? 'true' : 'false'}" style="${rec.off_lunch ? offStyle : ''}" value="${rec.lunch}" ${dis} /></td>
                      <td class="center"><input type="number" step="0.5" min="0" max="20" class="meal-num-input" data-field="dinner" data-slot-off="${rec.off_dinner ? 'true' : 'false'}" style="${rec.off_dinner ? offStyle : ''}" value="${rec.dinner}" ${dis} /></td>
                      <td class="center"><input type="number" step="0.5" min="0" max="50" class="meal-num-input" data-field="guest_meal" value="${rec.guest_meal}" ${dis} /></td>
                      <td class="center fw-700" data-row-total="${escapeHtml(m.user_id)}">${formatMeal(rowSum)}</td>
                      <td><input type="text" class="form-input" data-field="note" placeholder="ঐচ্ছিক নোট" value="${escapeHtml(rec.note || '')}" style="padding:6px 8px;min-width:120px;" ${dis} /></td>
                    </tr>
                  `;
                })
                .join('')}
            </tbody>
          </table>
        </div>

        ${
          isCurrentManager
            ? `
          <div style="margin-top:16px;display:flex;justify-content:flex-end;gap:10px;">
            <button type="submit" class="btn btn-primary">💾 ${formatDateBn(selectedMealDate)}-এর মিল সেভ করুন</button>
          </div>
        `
            : `<p class="text-muted" style="margin-top:12px;font-size:0.85rem;">💡 আপনি "আমার মিল জমা" ট্যাব থেকে আজকে কয়টা মিল খেলেন তা লিখে জমা দিতে পারবেন — ম্যানেজার অ্যাপ্রুভ করলেই সিস্টেমে সেভ হবে।</p>`
        }
      </form>
    </div>
  `;

  // TAB 2: MEMBER DAILY MEAL SELF-SUBMISSION
  const mySubmissions = mealSubmissions.filter((s) => s.user_id === profile.id);
  const myTodaySub = mySubmissions.find((s) => s.meal_date === today);
  const submitTabHtml = `
    <div class="stack">
      ${
        !isSuperAdmin
          ? `
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">📝 আজকে আমার গৃহীত মিল জমা দিন</h2>
              <p class="card-subtitle">আপনি আজকে কোন বেলায় কয়টা মিল খেলেন তা লিখে জমা দিন। ম্যানেজার যাচাই করে অ্যাপ্রুভ বা সংশোধন করলেই সিস্টেমে চূড়ান্তভাবে সেভ হবে।</p>
            </div>
          </div>
          <form id="form-submit-my-meal" class="form-grid">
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
              <label class="form-label">অতিরিক্ত গেস্ট মিল (যদি থাকে)</label>
              <input class="form-input" type="number" step="0.5" min="0" max="50" name="guestMeal" value="${myTodaySub ? myTodaySub.guest_meal : 0}" />
            </div>
            <div class="form-group">
              <label class="form-label">মন্তব্য (ঐচ্ছিক)</label>
              <input class="form-input" name="note" placeholder="যেমন: রাতে ১ জন মেহমান ছিল" value="${escapeHtml(myTodaySub?.note || '')}" />
            </div>
            <div class="form-group full">
              <button type="submit" class="btn btn-primary">📩 ম্যানেজারের অ্যাপ্রুভালের জন্য জমা দিন</button>
            </div>
          </form>
        </div>
      `
          : ''
      }

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">📜 ${isSuperAdmin ? 'সকল সদস্যের মিল সাবমিশন ইতিহাস' : 'আমার জমা দেওয়া মিলের স্ট্যাটাস'}</h2>
            <p class="card-subtitle">ম্যানেজার অ্যাপ্রুভ না করা পর্যন্ত এগুলো পেন্ডিং অবস্থায় থাকবে এবং মূল হিসাবে যোগ হবে না।</p>
          </div>
        </div>
        ${
          (isSuperAdmin ? mealSubmissions : mySubmissions).length
            ? `
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>তারিখ</th>
                  ${isSuperAdmin ? '<th>সদস্য</th>' : ''}
                  <th>জমা দেওয়া মিল</th>
                  <th>চূড়ান্ত সেভ (ম্যানেজার)</th>
                  <th>স্ট্যাটাস</th>
                  <th>ম্যানেজার নোট</th>
                </tr>
              </thead>
              <tbody>
                ${(isSuperAdmin ? mealSubmissions : mySubmissions)
                  .map((s) => {
                    const subTot = (Number(s.breakfast) || 0) + (Number(s.lunch) || 0) + (Number(s.dinner) || 0) + (Number(s.guest_meal) || 0);
                    const appTot = s.approved_breakfast != null
                      ? (Number(s.approved_breakfast) || 0) + (Number(s.approved_lunch) || 0) + (Number(s.approved_dinner) || 0) + (Number(s.approved_guest) || 0)
                      : null;
                    const mem = memberMap.get(s.user_id);
                    return `
                      <tr>
                        <td style="white-space:nowrap;font-weight:700;">${formatDateBn(s.meal_date)}</td>
                        ${isSuperAdmin ? `<td class="fw-700">${escapeHtml(mem?.profile?.full_name || 'সদস্য')}</td>` : ''}
                        <td>
                          <strong>${formatMeal(subTot)} টি</strong>
                          <div class="text-muted" style="font-size:0.78rem;">সকাল ${formatMeal(s.breakfast)} • দুপুর ${formatMeal(s.lunch)} • রাত ${formatMeal(s.dinner)}${Number(s.guest_meal) > 0 ? ` • গেস্ট ${formatMeal(s.guest_meal)}` : ''}</div>
                        </td>
                        <td>
                          ${
                            appTot != null
                              ? `<strong class="text-success">${formatMeal(appTot)} টি</strong>
                                 <div class="text-muted" style="font-size:0.78rem;">সকাল ${formatMeal(s.approved_breakfast)} • দুপুর ${formatMeal(s.approved_lunch)} • রাত ${formatMeal(s.approved_dinner)}${Number(s.approved_guest) > 0 ? ` • গেস্ট ${formatMeal(s.approved_guest)}` : ''}</div>`
                              : `<span class="text-muted">অপেক্ষমাণ</span>`
                          }
                        </td>
                        <td>${renderReqStatusBadge(s.status)}</td>
                        <td class="text-muted">${escapeHtml(s.manager_note || s.note || '—')}</td>
                      </tr>
                    `;
                  })
                  .join('')}
              </tbody>
            </table>
          </div>
        `
            : `<div class="empty-state" style="padding:24px;">এখনো কোনো মিল সাবমিশন জমা হয়নি।</div>`
        }
      </div>
    </div>
  `;

  // TAB 3: MEAL-OFF REQUESTS (Days + Resume Slot -> Manager Approval) & REOPEN
  const myFutureOffs = upcomingOffs.filter((o) => o.user_id === profile.id && o.meal_date > today);
  const mealOffTabHtml = `
    <div class="stack">
      <div class="alert alert-important">
        <span style="font-size:1.25rem;">⏰</span>
        <div>
          <strong>মিল বন্ধ ও পুনরায় চালুর নিয়ম</strong><br />
          চলমান দিন (<strong>${formatDateBn(today)}</strong>)-এর মিল বন্ধ করা যাবে না। আগামী ১, ২ বা ৩ দিন (বা পছন্দের তারিখ) বন্ধ রাখতে এবং <strong>কোন বেলা থেকে আবার চালু হবে</strong> তা সেট করে অনুরোধ পাঠান — ম্যানেজার অ্যাপ্রুভ করলেই কার্যকর হবে।
        </div>
      </div>

      ${
        !isSuperAdmin && myFutureOffs.length
          ? `
        <div class="card" style="border-color:var(--success);">
          <div class="card-header">
            <div>
              <h2 class="card-title">✅ আমার অ্যাপ্রুভড বন্ধ মিল পুনরায় চালু করুন (${myFutureOffs.length} দিন)</h2>
              <p class="card-subtitle">আগেই ফিরে আসলে নিচে টিক (✓) দিয়ে সেভ দিলেই মিল পুনরায় চালু হয়ে যাবে।</p>
            </div>
          </div>
          <form id="form-reopen-meals" class="stack" style="gap:12px;">
            <label style="display:flex;align-items:center;gap:10px;padding:11px 14px;border-radius:10px;background:var(--success-bg);border:1px solid var(--success);cursor:pointer;font-weight:700;">
              <input type="checkbox" data-reopen-all style="width:18px;height:18px;accent-color:var(--success);" />
              <span>সব বন্ধ থাকা মিল পুনরায় চালু করুন (${myFutureOffs.length} দিন)</span>
            </label>
            <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:8px;">
              ${myFutureOffs
                .map(
                  (o) => `
                <label style="display:flex;align-items:center;gap:8px;padding:9px 12px;border:1px solid var(--border);border-radius:8px;cursor:pointer;background:var(--surface-2);">
                  <input type="checkbox" name="reopenDates" value="${escapeHtml(o.meal_date)}" style="width:16px;height:16px;accent-color:var(--success);" />
                  <div>
                    <div style="font-weight:700;font-size:0.9rem;">${formatDateBn(o.meal_date)}</div>
                    <div class="text-muted" style="font-size:0.78rem;">বন্ধ: ${escapeHtml(formatOffSlots(o))}</div>
                  </div>
                </label>
              `
                )
                .join('')}
            </div>
            <div>
              <button type="submit" class="btn btn-success">💾 টিক দেওয়া মিল চালু সেভ করুন</button>
            </div>
          </form>
        </div>
      `
          : ''
      }

      ${
        !isSuperAdmin
          ? `
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">🔕 মিল বন্ধের অনুরোধ পাঠান (ম্যানেজার অ্যাপ্রুভালসহ)</h2>
              <p class="card-subtitle">কতদিন বন্ধ থাকবে এবং কোন তারিখ ও কোন বেলা থেকে আবার মিল চালু হবে তা নির্ধারণ করুন।</p>
            </div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px;">
            <button type="button" class="btn btn-secondary btn-sm" data-off-days="1" data-target-form="form-member-meal-off">আগামী ১ দিন</button>
            <button type="button" class="btn btn-primary btn-sm" data-off-days="2" data-target-form="form-member-meal-off">আগামী ২ দিন ✓</button>
            <button type="button" class="btn btn-secondary btn-sm" data-off-days="3" data-target-form="form-member-meal-off">আগামী ৩ দিন</button>
            <button type="button" class="btn btn-secondary btn-sm" data-off-days="5" data-target-form="form-member-meal-off">৫ দিন</button>
            <button type="button" class="btn btn-secondary btn-sm" data-off-days="7" data-target-form="form-member-meal-off">৭ দিন</button>
          </div>
          <form id="form-member-meal-off" class="form-grid">
            <div class="form-group">
              <label class="form-label">মিল বন্ধ শুরু (সর্বনিম্ন আগামীকাল) *</label>
              <input class="form-input" type="date" id="off-start-date" name="startDate" required min="${tomorrow}" value="${tomorrow}" />
            </div>
            <div class="form-group">
              <label class="form-label">কোন বেলা থেকে বন্ধ শুরু? *</label>
              <select class="form-select" name="startSlot">
                <option value="breakfast" selected>সকাল থেকে বন্ধ</option>
                <option value="lunch">দুপুর থেকে বন্ধ</option>
                <option value="dinner">রাত থেকে বন্ধ</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">মিল বন্ধ শেষ তারিখ *</label>
              <input class="form-input" type="date" id="off-end-date" name="endDate" required min="${tomorrow}" value="${dayAfterTomorrow}" />
            </div>
            <div class="form-group">
              <label class="form-label">পুনরায় চালু হওয়ার তারিখ *</label>
              <input class="form-input" type="date" id="off-resume-date" name="resumeDate" required min="${tomorrow}" value="${defaultResumeDate}" />
            </div>
            <div class="form-group">
              <label class="form-label">কোন বেলা থেকে মিল পুনরায় চালু হবে? *</label>
              <select class="form-select" name="resumeSlot">
                <option value="breakfast" selected>সকাল থেকে চালু হবে</option>
                <option value="lunch">দুপুর থেকে চালু হবে (সকাল বন্ধ থাকবে)</option>
                <option value="dinner">রাত থেকে চালু হবে (সকাল ও দুপুর বন্ধ)</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">কারণ (ঐচ্ছিক)</label>
              <input class="form-input" id="off-reason" name="reason" placeholder="যেমন: বাড়ি যাচ্ছি, দাওয়াত আছে..." />
            </div>
            <div class="form-group full">
              <button type="submit" class="btn btn-danger">📩 মিল বন্ধের অনুরোধ ম্যানেজারের কাছে পাঠান</button>
            </div>
          </form>
        </div>
      `
          : ''
      }

      <!-- Recent Meal-Off Requests Status -->
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">📋 মিল বন্ধের অনুরোধসমূহ (${mealOffRequests.length} টি)</h2>
            <p class="card-subtitle">ম্যানেজার অ্যাপ্রুভ করলেই মিল বন্ধ সিস্টেমে কার্যকর হবে।</p>
          </div>
        </div>
        ${
          mealOffRequests.length
            ? `
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>সদস্য</th>
                  <th>বন্ধের সময়কাল</th>
                  <th>পুনরায় চালু হবে</th>
                  <th>কারণ</th>
                  <th>স্ট্যাটাস</th>
                  <th class="center">অ্যাকশন</th>
                </tr>
              </thead>
              <tbody>
                ${mealOffRequests
                  .map((r) => {
                    const mem = memberMap.get(r.user_id);
                    const isMine = r.user_id === profile.id;
                    return `
                      <tr>
                        <td class="fw-700">${escapeHtml(mem?.profile?.full_name || 'সদস্য')}</td>
                        <td>
                          <strong>${formatDateBn(r.start_date)}</strong> (${slotLabelBn(r.start_slot)}) → <strong>${formatDateBn(r.end_date)}</strong>
                        </td>
                        <td><span class="badge badge-primary">${formatDateBn(r.resume_date)} • ${slotLabelBn(r.resume_slot)} থেকে</span></td>
                        <td class="text-muted">${escapeHtml(r.reason || '—')}</td>
                        <td>
                          ${renderReqStatusBadge(r.status)}
                          ${r.manager_note ? `<div class="text-muted" style="font-size:0.76rem;margin-top:2px;">নোট: ${escapeHtml(r.manager_note)}</div>` : ''}
                        </td>
                        <td class="center">
                          ${
                            r.status === 'pending' && isMine
                              ? `<button type="button" class="btn btn-ghost btn-sm text-danger" data-cancel-off-req="${escapeHtml(r.id)}">বাতিল</button>`
                              : r.status === 'pending' && isCurrentManager
                                ? `<button type="button" class="btn btn-primary btn-sm" data-meal-tab="approvals">যাচাই করুন →</button>`
                                : '—'
                          }
                        </td>
                      </tr>
                    `;
                  })
                  .join('')}
              </tbody>
            </table>
          </div>
        `
            : `<div class="empty-state" style="padding:24px;">এখনো কোনো মিল বন্ধের অনুরোধ নেই।</div>`
        }
      </div>
    </div>
  `;

  // TAB 4: MANAGER APPROVAL QUEUE (Daily Meal Submissions + Meal-Off Requests)
  const approvalsTabHtml = `
    <div class="stack">
      <!-- Pending Daily Meal Submissions (Approve OR Modify & Save!) -->
      <div class="card" style="${pendingSubmissions.length ? 'border-color:var(--primary);' : ''}">
        <div class="card-header">
          <div>
            <h2 class="card-title">📝 সদস্যদের জমা দেওয়া দৈনিক মিল যাচাই (${pendingSubmissions.length} টি পেন্ডিং)</h2>
            <p class="card-subtitle">মিলের সংখ্যা সঠিক হলে সরাসরি অ্যাপ্রুভ করুন, অথবা ভুল থাকলে সংখ্যা পরিবর্তন করে (যেমন ২ না ৩) সংশোধন করে সেভ দিন।</p>
          </div>
        </div>
        ${
          pendingSubmissions.length
            ? `
          <div class="stack" style="gap:12px;">
            ${pendingSubmissions
              .map((s) => {
                const mem = memberMap.get(s.user_id);
                const subTot = (Number(s.breakfast) || 0) + (Number(s.lunch) || 0) + (Number(s.dinner) || 0) + (Number(s.guest_meal) || 0);
                return `
                  <form class="card" style="padding:14px;background:var(--surface-2);box-shadow:none;" data-review-sub-form="${escapeHtml(s.id)}">
                    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
                      <div>
                        <strong>${escapeHtml(mem?.profile?.full_name || 'সদস্য')}</strong>
                        <span class="badge badge-primary" style="margin-left:6px;">${formatDateBn(s.meal_date)}</span>
                        <span class="text-muted" style="font-size:0.82rem;margin-left:6px;">সদস্য জমা দিয়েছেন: <strong>${formatMeal(subTot)} টি</strong></span>
                      </div>
                      ${s.note ? `<span class="text-muted" style="font-size:0.82rem;">সদস্যের নোট: "${escapeHtml(s.note)}"</span>` : ''}
                    </div>
                    <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end;">
                      <label class="form-group" style="width:82px;">
                        <span class="form-label">সকাল</span>
                        <input type="number" step="0.5" min="0" max="20" class="form-input" name="breakfast" value="${s.breakfast}" style="padding:6px 8px;" />
                      </label>
                      <label class="form-group" style="width:82px;">
                        <span class="form-label">দুপুর</span>
                        <input type="number" step="0.5" min="0" max="20" class="form-input" name="lunch" value="${s.lunch}" style="padding:6px 8px;" />
                      </label>
                      <label class="form-group" style="width:82px;">
                        <span class="form-label">রাত</span>
                        <input type="number" step="0.5" min="0" max="20" class="form-input" name="dinner" value="${s.dinner}" style="padding:6px 8px;" />
                      </label>
                      <label class="form-group" style="width:82px;">
                        <span class="form-label">গেস্ট</span>
                        <input type="number" step="0.5" min="0" max="50" class="form-input" name="guestMeal" value="${s.guest_meal}" style="padding:6px 8px;" />
                      </label>
                      <label class="form-group" style="flex:1;min-width:160px;">
                        <span class="form-label">ম্যানেজার নোট (সংশোধন করলে লিখুন)</span>
                        <input type="text" class="form-input" name="managerNote" placeholder="যেমন: ২টা না ৩টা নিয়েছ" style="padding:6px 8px;" />
                      </label>
                      <div style="display:flex;gap:6px;">
                        <button type="submit" class="btn btn-success btn-sm">✅ অ্যাপ্রুভ / সেভ</button>
                        <button type="button" class="btn btn-danger btn-sm" data-reject-sub="${escapeHtml(s.id)}">✕ বাতিল</button>
                      </div>
                    </div>
                  </form>
                `;
              })
              .join('')}
          </div>
        `
            : `<div class="empty-state" style="padding:22px;">কোনো পেন্ডিং দৈনিক মিল সাবমিশন নেই 🎉</div>`
        }
      </div>

      <!-- Pending Meal-Off Requests -->
      <div class="card" style="${pendingOffRequests.length ? 'border-color:var(--warning);' : ''}">
        <div class="card-header">
          <div>
            <h2 class="card-title">🔕 পেন্ডিং মিল বন্ধের অনুরোধ (${pendingOffRequests.length} টি)</h2>
            <p class="card-subtitle">অ্যাপ্রুভ করলে নির্ধারিত দিনগুলো এবং চালু হওয়ার বেলা অনুযায়ী মিল অটোমেটিক বন্ধ/চালু সেট হয়ে যাবে।</p>
          </div>
        </div>
        ${
          pendingOffRequests.length
            ? `
          <div class="stack" style="gap:10px;">
            ${pendingOffRequests
              .map((r) => {
                const mem = memberMap.get(r.user_id);
                return `
                  <div style="border:1px solid var(--border);border-radius:10px;padding:14px;background:var(--surface-2);display:flex;flex-wrap:wrap;justify-content:space-between;gap:12px;align-items:center;">
                    <div>
                      <div style="font-weight:700;font-size:1rem;">${escapeHtml(mem?.profile?.full_name || 'সদস্য')}</div>
                      <div style="font-size:0.88rem;margin-top:3px;">
                        বন্ধ: <strong>${formatDateBn(r.start_date)} (${slotLabelBn(r.start_slot)})</strong> থেকে <strong>${formatDateBn(r.end_date)}</strong> পর্যন্ত
                      </div>
                      <div style="font-size:0.88rem;margin-top:2px;">
                        পুনরায় চালু হবে: <span class="badge badge-primary">${formatDateBn(r.resume_date)} • ${slotLabelBn(r.resume_slot)} থেকে</span>
                      </div>
                      ${r.reason ? `<div class="text-muted" style="font-size:0.83rem;margin-top:3px;">কারণ: ${escapeHtml(r.reason)}</div>` : ''}
                    </div>
                    <div style="display:flex;gap:8px;flex-wrap:wrap;">
                      <button type="button" class="btn btn-success btn-sm" data-review-off-req="${escapeHtml(r.id)}" data-approve="true">✅ অ্যাপ্রুভ করুন</button>
                      <button type="button" class="btn btn-danger btn-sm" data-review-off-req="${escapeHtml(r.id)}" data-approve="false">✕ বাতিল</button>
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>
        `
            : `<div class="empty-state" style="padding:22px;">কোনো পেন্ডিং মিল বন্ধের অনুরোধ নেই 🎉</div>`
        }
      </div>
    </div>
  `;

  // TAB 5: MONTHLY MATRIX
  const matrixViewHtml = `
    <div class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">📅 পুরো মাসের মিল শীট (${formatMonthBn(selectedMonth)})</h2>
          <p class="card-subtitle">সব সদস্যের তারিখ অনুযায়ী চূড়ান্ত অনুমোদিত মোট মিল এক নজরে।</p>
        </div>
      </div>
      <div class="table-wrap">
        <table class="data-table" style="font-size:0.83rem;">
          <thead>
            <tr>
              <th style="position:sticky;left:0;background:var(--surface-2);z-index:2;">তারিখ</th>
              ${activeMembers.map((m) => `<th class="center">${escapeHtml((m.profile?.full_name || 'সদস্য').split(' ')[0])}</th>`).join('')}
              <th class="center">দৈনিক মোট</th>
            </tr>
          </thead>
          <tbody>
            ${days
              .map((dt) => {
                const dtTotal = dayTotals.get(dt) || 0;
                return `
                  <tr>
                    <td style="position:sticky;left:0;background:var(--surface);font-weight:600;white-space:nowrap;">${formatDateBn(dt)}</td>
                    ${activeMembers
                      .map((m) => {
                        const val = matrixMap.get(`${m.user_id}_${dt}`) || 0;
                        return `<td class="center ${val === 0 ? 'text-muted' : 'fw-700'}">${val > 0 ? formatMeal(val) : '—'}</td>`;
                      })
                      .join('')}
                    <td class="center fw-700" style="color:var(--primary);">${dtTotal > 0 ? formatMeal(dtTotal) : '—'}</td>
                  </tr>
                `;
              })
              .join('')}
          </tbody>
          <tfoot>
            <tr>
              <td style="position:sticky;left:0;background:var(--surface-2);">মাসিক মোট</td>
              ${activeMembers.map((m) => `<td class="center">${formatMeal(memberMonthTotals.get(m.user_id) || 0)}</td>`).join('')}
              <td class="center" style="color:var(--primary);">${formatMeal(Array.from(dayTotals.values()).reduce((a, b) => a + b, 0))}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  `;

  let activeTabHtml = dailyViewHtml;
  if (mealTab === 'submit') activeTabHtml = submitTabHtml;
  else if (mealTab === 'off') activeTabHtml = mealOffTabHtml;
  else if (mealTab === 'approvals' && isCurrentManager) activeTabHtml = approvalsTabHtml;
  else if (mealTab === 'matrix') activeTabHtml = matrixViewHtml;

  return `
    ${renderLiveMealBoard(state)}
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:16px;">
      <div class="tabs" style="flex-wrap:wrap;">
        <button type="button" class="tab-btn ${mealTab === 'daily' ? 'active' : ''}" data-meal-tab="daily">দৈনিক এন্ট্রি</button>
        ${
          !isSuperAdmin
            ? `<button type="button" class="tab-btn ${mealTab === 'submit' ? 'active' : ''}" data-meal-tab="submit">📝 আমার মিল জমা</button>`
            : ''
        }
        <button type="button" class="tab-btn ${mealTab === 'off' ? 'active' : ''}" data-meal-tab="off">🔕 মিল বন্ধ / চালু</button>
        ${
          isCurrentManager
            ? `<button type="button" class="tab-btn ${mealTab === 'approvals' ? 'active' : ''}" data-meal-tab="approvals">✅ অ্যাপ্রুভাল কিউ ${totalPendingApprovals > 0 ? `(${totalPendingApprovals})` : ''}</button>`
            : ''
        }
        <button type="button" class="tab-btn ${mealTab === 'matrix' ? 'active' : ''}" data-meal-tab="matrix">পুরো মাসের শীট</button>
      </div>
    </div>
    ${activeTabHtml}
  `;
}

// ============================================================================
// 6. VIEW: BAZAR & FOOD EXPENSES
// ============================================================================
export function renderBazarView(state) {
  const { workspace, accounting, selectedMonth } = state;
  const isCurrentManager = canManageMess(state);

  return `
    <div class="kpi-grid">
      <div class="kpi-card">
        <span class="kpi-label">মোট বাজার খরচ <span>🛒</span></span>
        <span class="kpi-value">${formatMoney(accounting.totalBazar)}</span>
        <span class="kpi-sub">${formatMonthBn(selectedMonth)}</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">মোট বাজার সংখ্যা <span>🧾</span></span>
        <span class="kpi-value">${workspace.bazar.length} বার</span>
        <span class="kpi-sub">গড় প্রতি বাজার: ${formatMoney(workspace.bazar.length ? accounting.totalBazar / workspace.bazar.length : 0)}</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">বর্তমান মিল রেট <span>⚖️</span></span>
        <span class="kpi-value" style="color:var(--primary);">${formatMoney(accounting.mealRate)}</span>
        <span class="kpi-sub">মোট ${formatMeal(accounting.totalMeals)} মিল</span>
      </div>
    </div>

    <div class="grid-2" style="grid-template-columns:2fr 1fr;">
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">🛒 বাজার ও খাওয়া-দাওয়া খরচের তালিকা</h2>
            <p class="card-subtitle">তারিখ অনুযায়ী প্রতিদিনের বাজার ও খরচের বিস্তারিত।</p>
          </div>
          ${
            isCurrentManager
              ? `<button type="button" class="btn btn-primary btn-sm" data-open-modal="bazar">+ নতুন বাজার যোগ করুন</button>`
              : ''
          }
        </div>
        ${
          workspace.bazar.length
            ? `
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>তারিখ</th>
                  <th>বাজারকারী</th>
                  <th>ক্যাটাগরি</th>
                  <th>পণ্যের বিবরণ</th>
                  <th class="num">টাকা</th>
                  ${isCurrentManager ? '<th class="center">অ্যাকশন</th>' : ''}
                </tr>
              </thead>
              <tbody>
                ${workspace.bazar
                  .map(
                    (b) => `
                  <tr>
                    <td style="white-space:nowrap;">${formatDateBn(b.expense_date)}</td>
                    <td style="font-weight:600;">${escapeHtml(b.shopper_name || 'সদস্য')}</td>
                    <td><span class="badge badge-info">${escapeHtml(b.category)}</span></td>
                    <td>${escapeHtml(b.items_description)}</td>
                    <td class="num fw-700">${formatMoney(b.amount)}</td>
                    ${
                      isCurrentManager
                        ? `<td class="center"><button type="button" class="btn btn-ghost btn-sm text-danger" data-delete-bazar="${escapeHtml(b.id)}" title="মুছুন">🗑️</button></td>`
                        : ''
                    }
                  </tr>
                `
                  )
                  .join('')}
              </tbody>
              <tfoot>
                <tr>
                  <td colspan="4">মোট বাজার খরচ</td>
                  <td class="num">${formatMoney(accounting.totalBazar)}</td>
                  ${isCurrentManager ? '<td></td>' : ''}
                </tr>
              </tfoot>
            </table>
          </div>
        `
            : `<div class="empty-state"><div class="empty-state-icon">🛒</div>এই মাসে কোনো বাজারের হিসাব যোগ করা হয়নি।</div>`
        }
      </div>

      <!-- Bazar Duty Summary per Member -->
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">📋 কে কতবার বাজার করেছে</h2>
            <p class="card-subtitle">বাজার ডিউটির স্বচ্ছ রেকর্ড</p>
          </div>
        </div>
        <div class="stack" style="gap:10px;">
          ${accounting.memberRows
            .map(
              (r) => `
            <div style="display:flex;align-items:center;justify-content:space-between;padding:9px 12px;border:1px solid var(--border);border-radius:10px;">
              <div class="user-chip">
                ${renderAvatar(r.member.profile, true)}
                <div>
                  <div style="font-weight:600;font-size:0.9rem;">${escapeHtml(r.name)}</div>
                  <div class="text-muted" style="font-size:0.78rem;">মোট বাজার: ${formatMoney(r.bazarSpent)}</div>
                </div>
              </div>
              <span class="badge badge-primary">${r.bazarTrips} বার</span>
            </div>
          `
            )
            .join('')}
        </div>
      </div>
    </div>
  `;
}

// ============================================================================
// 7. VIEW: DEPOSITS (জমার অংশ — ম্যানেজারকে জমা / বাসা ভাড়া জমা / সকল জমা)
// ============================================================================
export function renderDepositsView(state) {
  const { workspace, accounting, depositFilter = 'all' } = state;
  const isCurrentManager = canManageMess(state);
  const memberMap = new Map(workspace.members.map((m) => [m.user_id, m]));

  const filteredDeposits =
    depositFilter === 'all'
      ? workspace.deposits
      : workspace.deposits.filter((d) =>
          depositFilter === 'fixed' ? d.deposit_type === 'fixed' : d.deposit_type !== 'fixed'
        );

  const filteredTotal = filteredDeposits.reduce((s, d) => s + (Number(d.amount) || 0), 0);
  const titleLabel =
    depositFilter === 'meal'
      ? '🤝 ম্যানেজারকে জমা'
      : depositFilter === 'fixed'
        ? '🏠 বাসা ভাড়া জমা'
        : '💵 সকল জমার তালিকা';

  return `
    <div class="kpi-grid">
      <div class="kpi-card">
        <span class="kpi-label">ম্যানেজারকে জমা <span>🤝</span></span>
        <span class="kpi-value text-success">${formatMoney(accounting.totalManagerDeposits)}</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">বাসা ভাড়া জমা <span>🏠</span></span>
        <span class="kpi-value text-success">${formatMoney(accounting.totalHouseRentDeposits)}</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">সর্বমোট জমা <span>💵</span></span>
        <span class="kpi-value">${formatMoney(accounting.totalDeposits)}</span>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">${titleLabel} (${filteredDeposits.length} টি)</h2>
          <p class="card-subtitle">শুধুমাত্র ২টি খাত: <strong>ম্যানেজারকে জমা</strong> এবং <strong>বাসা ভাড়া</strong>।</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <div class="tabs">
            <button type="button" class="tab-btn ${depositFilter === 'meal' ? 'active' : ''}" data-deposit-filter-btn="meal">🤝 ম্যানেজারকে জমা</button>
            <button type="button" class="tab-btn ${depositFilter === 'fixed' ? 'active' : ''}" data-deposit-filter-btn="fixed">🏠 বাসা ভাড়া</button>
            <button type="button" class="tab-btn ${depositFilter === 'all' ? 'active' : ''}" data-deposit-filter-btn="all">সকল</button>
          </div>
          ${
            isCurrentManager
              ? `<button type="button" class="btn btn-primary btn-sm" data-open-modal="deposit" data-modal-extra="${depositFilter === 'fixed' ? 'fixed' : 'meal'}">+ টাকা জমা যোগ করুন</button>`
              : ''
          }
        </div>
      </div>

      ${
        filteredDeposits.length
          ? `
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>তারিখ</th>
                <th>সদস্য</th>
                <th>জমার খাত</th>
                <th>মাধ্যম</th>
                <th>নোট</th>
                <th class="num">পরিমাণ</th>
                ${isCurrentManager ? '<th class="center">অ্যাকশন</th>' : ''}
              </tr>
            </thead>
            <tbody>
              ${filteredDeposits
                .map((d) => {
                  const mem = memberMap.get(d.user_id);
                  const isMeal = d.deposit_type !== 'fixed';
                  return `
                    <tr>
                      <td style="white-space:nowrap;">${formatDateBn(d.deposit_date)}</td>
                      <td style="font-weight:600;">${escapeHtml(mem?.profile?.full_name || 'সদস্য')}</td>
                      <td><span class="badge ${isMeal ? 'badge-primary' : 'badge-info'}">${isMeal ? 'ম্যানেজারকে জমা' : 'বাসা ভাড়া'}</span></td>
                      <td>${escapeHtml(d.payment_method)}</td>
                      <td class="text-muted">${escapeHtml(d.note || '—')}</td>
                      <td class="num fw-700 text-success">${formatMoney(d.amount)}</td>
                      ${
                        isCurrentManager
                          ? `<td class="center"><button type="button" class="btn btn-ghost btn-sm text-danger" data-delete-deposit="${escapeHtml(d.id)}" title="মুছুন">🗑️</button></td>`
                          : ''
                      }
                    </tr>
                  `;
                })
                .join('')}
            </tbody>
            <tfoot>
              <tr>
                <td colspan="5">মোট (${titleLabel})</td>
                <td class="num text-success">${formatMoney(filteredTotal)}</td>
                ${isCurrentManager ? '<td></td>' : ''}
              </tr>
            </tfoot>
          </table>
        </div>
      `
          : `<div class="empty-state"><div class="empty-state-icon">💵</div>এই খাতে এখনো কোনো টাকা জমা এন্ট্রি হয়নি।</div>`
      }
    </div>
  `;
}

// ============================================================================
// 8A. VIEW: HOUSE RENT ONLY (বাসা ভাড়া — একক খাত, সবার মাঝে সমান ভাগ)
// ============================================================================
export function renderHouseRentView(state) {
  const { workspace, accounting } = state;
  const mess = workspace.mess;
  const isCurrentManager = canManageMess(state);
  const totalHouseRent = Number(mess.total_house_rent) || 0;

  return `
    <div class="stack">
      <section class="card" style="border-color:var(--primary);">
        <div class="card-header">
          <div>
            <h2 class="card-title">🏠 বাসা ভাড়া (একক খাত — সবার মাঝে সমান ভাগ)</h2>
            <p class="card-subtitle">মোট বাসা ভাড়া এখানে বসিয়ে দিলে যতজন সক্রিয় সদস্য যুক্ত থাকবে সবার অংশে অটোমেটিক সমান ভাগ হয়ে যাবে।</p>
          </div>
          <span class="badge badge-primary" style="font-size:0.88rem;padding:5px 12px;">
            জনপ্রতি ভাড়া: ${formatMoney(accounting.houseRentPerMember)}
          </span>
        </div>

        <div class="kpi-grid" style="margin-bottom:${isCurrentManager ? '14px' : '0'};">
          <div class="kpi-card">
            <span class="kpi-label">মোট মাসিক বাসা ভাড়া <span>🏠</span></span>
            <span class="kpi-value">${formatMoney(totalHouseRent)}</span>
          </div>
          <div class="kpi-card">
            <span class="kpi-label">জনপ্রতি বাসা ভাড়া (${accounting.activeMemberCount} জন) <span>👥</span></span>
            <span class="kpi-value" style="color:var(--primary);">${formatMoney(accounting.houseRentPerMember)}</span>
          </div>
          <div class="kpi-card">
            <span class="kpi-label">বাসা ভাড়া জমা হয়েছে <span>💵</span></span>
            <span class="kpi-value text-success">${formatMoney(accounting.totalHouseRentDeposits)}</span>
            <span class="kpi-sub">ব্যালেন্স: ${formatMoney(accounting.houseRentCashInHand, true)}</span>
          </div>
        </div>

        ${
          isCurrentManager
            ? `
          <form id="form-house-rent" style="display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end;padding-top:12px;border-top:1px solid var(--border);">
            <div class="form-group" style="flex:1;min-width:220px;">
              <label class="form-label" for="input-total-house-rent">মোট মাসিক বাসা ভাড়া (টাকা)</label>
              <input class="form-input" id="input-total-house-rent" name="totalHouseRent" type="number" min="0" step="1" required value="${totalHouseRent}" placeholder="যেমন: 27000" />
            </div>
            <button type="submit" class="btn btn-primary">💾 মোট বাসা ভাড়া সেভ করুন</button>
          </form>
        `
            : ''
        }
      </section>

      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">👥 সদস্য অনুযায়ী বাসা ভাড়ার হিসাব</h2>
            <p class="card-subtitle">প্রত্যেক সদস্যের সমান ভাগ বাসা ভাড়া, জমা ও বকেয়া অবস্থা।</p>
          </div>
          ${
            isCurrentManager
              ? `<button type="button" class="btn btn-secondary btn-sm" data-open-modal="deposit" data-modal-extra="fixed">+ বাসা ভাড়া জমা নিন</button>`
              : ''
          }
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>সদস্য</th>
                <th>রুম / সিট</th>
                <th class="num">বাসা ভাড়া (সমান ভাগ)</th>
                <th class="num">বাসা ভাড়া জমা</th>
                <th class="num">ব্যালেন্স (+/-)</th>
                <th class="center">অবস্থা</th>
              </tr>
            </thead>
            <tbody>
              ${accounting.memberRows
                .map(
                  (r) => `
                <tr>
                  <td class="fw-700">${escapeHtml(r.name)}</td>
                  <td class="text-muted">${escapeHtml(r.roomNo || '—')}</td>
                  <td class="num">${formatMoney(r.houseRentShare)}</td>
                  <td class="num text-success">${formatMoney(r.houseRentDeposit)}</td>
                  <td class="num fw-700 ${r.houseRentBalance >= -0.01 ? 'text-success' : 'text-danger'}">${formatMoney(r.houseRentBalance, true)}</td>
                  <td class="center">
                    ${
                      Math.abs(r.houseRentBalance) < 0.5
                        ? `<span class="badge badge-success">পরিশোধিত</span>`
                        : r.houseRentBalance > 0
                          ? `<span class="badge badge-info">অগ্রিম আছে</span>`
                          : `<span class="badge badge-danger">বকেয়া আছে</span>`
                    }
                  </td>
                </tr>
              `
                )
                .join('')}
            </tbody>
            <tfoot>
              <tr>
                <td colspan="2">সর্বমোট</td>
                <td class="num">${formatMoney(accounting.totalHouseRent)}</td>
                <td class="num text-success">${formatMoney(accounting.totalHouseRentDeposits)}</td>
                <td class="num">${formatMoney(accounting.houseRentCashInHand, true)}</td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>
    </div>
  `;
}

// ============================================================================
// 8B. VIEW: UTILITIES & OPTIONAL KHALA EXPENSES (বিদ্যুৎ, গ্যাস ও মেস খরচ)
// ============================================================================
export function renderExpensesView(state) {
  const { workspace, accounting } = state;
  const mess = workspace.mess;
  const isCurrentManager = canManageMess(state);
  const memberMap = new Map(workspace.members.map((m) => [m.user_id, m]));
  const hasKhala = Boolean(mess.has_khala);
  const khalaMonthlyBill = Number(mess.khala_monthly_bill) || 0;

  const visibleUtilityRows = workspace.fixedExpenses.filter((f) => {
    if (f.category === 'বাসা ভাড়া') return false;
    if (f.category === 'বুয়া / খালা বিল' && !hasKhala) return false;
    return true;
  });

  return `
    <section class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">⚡ বিদ্যুৎ, গ্যাস, ইউটিলিটি ও খালার খরচ (ম্যানেজার হিসাব)</h2>
          <p class="card-subtitle">বাজার খরচের সাথে এই খরচগুলো ম্যানেজার খাতে যুক্ত হবে এবং "ম্যানেজারকে জমা" থেকে সমন্বয় হবে।</p>
        </div>
        ${
          isCurrentManager
            ? `<button type="button" class="btn btn-primary btn-sm" data-open-modal="fixed">+ নতুন খরচ যোগ করুন</button>`
            : ''
        }
      </div>

      <!-- Khala Active / Inactive Control Box -->
      <div style="border:1px solid ${hasKhala ? 'var(--primary)' : 'var(--border)'};border-radius:12px;padding:14px 16px;margin-bottom:16px;background:var(--surface-2);">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-bottom:${isCurrentManager ? '10px' : '0'};">
          <div>
            <strong>👩‍🍳 রান্নার খালার হিসাব:</strong>
            ${
              hasKhala
                ? `<span class="badge badge-success" style="margin-left:6px;">✅ খালা আছে (অ্যাক্টিভ)</span>
                   <span class="text-muted" style="font-size:0.86rem;margin-left:6px;">মাসিক বিল: <strong>${formatMoney(khalaMonthlyBill)}</strong></span>`
                : `<span class="badge badge-muted" style="margin-left:6px;">🚫 খালা নাই (কোনো হিসাব নেই)</span>`
            }
          </div>
        </div>

        ${
          isCurrentManager
            ? `
          <form id="form-khala-settings" style="display:flex;flex-wrap:wrap;gap:14px;align-items:flex-end;">
            <div style="display:flex;gap:14px;align-items:center;padding:8px 0;">
              <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;font-weight:700;">
                <input type="radio" name="hasKhala" value="true" ${hasKhala ? 'checked' : ''} /> ✅ খালা আছে
              </label>
              <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;font-weight:700;">
                <input type="radio" name="hasKhala" value="false" ${!hasKhala ? 'checked' : ''} /> 🚫 খালা নাই (হিসাব থাকবে না)
              </label>
            </div>
            <div class="form-group ${hasKhala ? '' : 'hidden'}" id="khala-bill-input-wrap" style="min-width:200px;">
              <label class="form-label" for="input-khala-bill">মাসিক খালার খরচ (টাকা)</label>
              <input class="form-input" id="input-khala-bill" name="khalaMonthlyBill" type="number" min="0" step="1" value="${khalaMonthlyBill}" placeholder="যেমন: 2500" />
            </div>
            <button type="submit" class="btn btn-secondary btn-sm">💾 খালার সেটিংস সেভ</button>
          </form>
        `
            : ''
        }
      </div>

      <div class="kpi-grid" style="margin-bottom:16px;">
        <div class="kpi-card">
          <span class="kpi-label">মোট ইউটিলিটি${hasKhala ? ' ও খালার খরচ' : ''} <span>⚡</span></span>
          <span class="kpi-value">${formatMoney(accounting.totalUtilityAndKhala)}</span>
          <span class="kpi-sub">জনপ্রতি সমান ভাগ: ${formatMoney(accounting.utilityEqualPerActive)}</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">মোট বাজার খরচ <span>🛒</span></span>
          <span class="kpi-value">${formatMoney(accounting.totalBazar)}</span>
          <span class="kpi-sub">মিল রেট: ${formatMoney(accounting.mealRate)}</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">মোট ম্যানেজার খরচ (বাজার + বিল) <span>🧾</span></span>
          <span class="kpi-value">${formatMoney(accounting.totalManagerExpenses)}</span>
          <span class="kpi-sub">ম্যানেজারকে জমা: ${formatMoney(accounting.totalManagerDeposits)}</span>
        </div>
      </div>

      ${
        visibleUtilityRows.length || accounting.autoKhalaApplied
          ? `
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>তারিখ</th>
                <th>খরচের খাত</th>
                <th>বিবরণ</th>
                <th>ভাগের ধরন</th>
                <th class="num">টাকা</th>
                ${isCurrentManager ? '<th class="center">অ্যাকশন</th>' : ''}
              </tr>
            </thead>
            <tbody>
              ${
                accounting.autoKhalaApplied
                  ? `
                <tr>
                  <td>প্রতি মাস</td>
                  <td><span class="badge badge-primary">👩‍🍳 খালার খরচ</span></td>
                  <td><strong>মাসিক খালার বেতন (অটো যুক্ত)</strong></td>
                  <td><span class="badge badge-primary">সবার সমান ভাগ (${accounting.activeMemberCount} জন)</span></td>
                  <td class="num fw-700">${formatMoney(khalaMonthlyBill)}</td>
                  ${isCurrentManager ? '<td class="center text-muted">উপরে এডিট</td>' : ''}
                </tr>
              `
                  : ''
              }
              ${visibleUtilityRows
                .map((f) => {
                  const target = f.target_user_id ? memberMap.get(f.target_user_id) : null;
                  return `
                    <tr>
                      <td style="white-space:nowrap;">${formatDateBn(f.expense_date)}</td>
                      <td><span class="badge badge-info">${escapeHtml(f.category)}</span></td>
                      <td>
                        <div style="font-weight:600;">${escapeHtml(f.title)}</div>
                        ${f.note ? `<div class="text-muted" style="font-size:0.8rem;">${escapeHtml(f.note)}</div>` : ''}
                      </td>
                      <td>
                        ${
                          f.split_type === 'individual'
                            ? `<span class="badge badge-warning">ব্যক্তিগত: ${escapeHtml(target?.profile?.full_name || 'সদস্য')}</span>`
                            : `<span class="badge badge-primary">সবার সমান ভাগ (${accounting.activeMemberCount} জন)</span>`
                        }
                      </td>
                      <td class="num fw-700">${formatMoney(f.amount)}</td>
                      ${
                        isCurrentManager
                          ? `<td class="center"><button type="button" class="btn btn-ghost btn-sm text-danger" data-delete-fixed="${escapeHtml(f.id)}" title="মুছুন">🗑️</button></td>`
                          : ''
                      }
                    </tr>
                  `;
                })
                .join('')}
            </tbody>
            <tfoot>
              <tr>
                <td colspan="4">মোট ইউটিলিটি${hasKhala ? ' ও খালার' : ''} খরচ</td>
                <td class="num">${formatMoney(accounting.totalUtilityAndKhala)}</td>
                ${isCurrentManager ? '<td></td>' : ''}
              </tr>
            </tfoot>
          </table>
        </div>
      `
          : `<div class="empty-state"><div class="empty-state-icon">⚡</div>এই মাসে এখনো কোনো বিদ্যুৎ, গ্যাস বা ইউটিলিটি খরচ যোগ করা হয়নি।</div>`
      }
    </section>
  `;
}

// ============================================================================
// 9. VIEW: FINAL MONTHLY SUMMARY / BALANCE SHEET
// ============================================================================
export function renderSummaryView(state) {
  const { workspace, accounting, selectedMonth } = state;
  const mess = workspace.mess;
  const memberMap = new Map(workspace.members.map((m) => [m.user_id, m]));
  const mgr = memberMap.get(workspace.selectedMonthManagerId);

  return `
    <div class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">📑 মাসিক চূড়ান্ত হিসাব শীট — ${formatMonthBn(selectedMonth)}</h2>
          <p class="card-subtitle">
            ${escapeHtml(mess.name)} • ম্যানেজার: <strong>${escapeHtml(mgr?.profile?.full_name || '—')}</strong> • মিল রেট: <strong>${formatMoney(accounting.mealRate)}</strong>
          </p>
        </div>
        <div class="no-print" style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-secondary btn-sm" id="btn-export-csv">📥 Excel/CSV ডাউনলোড</button>
          <button type="button" class="btn btn-primary btn-sm" id="btn-print-sheet">🖨️ প্রিন্ট / PDF</button>
        </div>
      </div>

      <div class="kpi-grid" style="margin-bottom:16px;">
        <div class="kpi-card">
          <span class="kpi-label">মোট মিল</span>
          <span class="kpi-value">${formatMeal(accounting.totalMeals)}</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">মোট বাজার</span>
          <span class="kpi-value">${formatMoney(accounting.totalBazar)}</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">মিল রেট</span>
          <span class="kpi-value" style="color:var(--primary);">${formatMoney(accounting.mealRate)}</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">বিদ্যুৎ/গ্যাস${accounting.hasKhala ? '/খালা' : ''}</span>
          <span class="kpi-value">${formatMoney(accounting.totalUtilityAndKhala)}</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">মোট বাসা ভাড়া</span>
          <span class="kpi-value">${formatMoney(accounting.totalHouseRent)}</span>
        </div>
      </div>

      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>সদস্য</th>
              <th class="num">মোট মিল</th>
              <th class="num">মিল খরচ</th>
              <th class="num">ইউটিলিটি${accounting.hasKhala ? ' ও খালা' : ''}</th>
              <th class="num">ম্যানেজারকে জমা</th>
              <th class="num">ম্যানেজার (+/-)</th>
              <th class="num">বাসা ভাড়া</th>
              <th class="num">ভাড়া জমা</th>
              <th class="num">চূড়ান্ত ব্যালেন্স</th>
              <th class="center">অবস্থা</th>
            </tr>
          </thead>
          <tbody>
            ${accounting.memberRows
              .map(
                (r) => `
              <tr>
                <td>
                  <div style="font-weight:700;">${escapeHtml(r.name)}</div>
                  <div class="text-muted" style="font-size:0.76rem;">${escapeHtml(r.roomNo || '')}</div>
                </td>
                <td class="num fw-700">${formatMeal(r.mealsCount)}</td>
                <td class="num">${formatMoney(r.mealCost)}</td>
                <td class="num">${formatMoney(r.utilityShare)}</td>
                <td class="num">${formatMoney(r.managerDeposit)}</td>
                <td class="num ${r.managerBalance >= -0.01 ? 'text-success' : 'text-danger'}">${formatMoney(r.managerBalance, true)}</td>
                <td class="num">${formatMoney(r.houseRentShare)}</td>
                <td class="num">${formatMoney(r.houseRentDeposit)}</td>
                <td class="num fw-700 ${r.netBalance >= -0.01 ? 'text-success' : 'text-danger'}">${formatMoney(r.netBalance, true)}</td>
                <td class="center">
                  ${
                    Math.abs(r.netBalance) < 0.5
                      ? `<span class="badge badge-muted">পরিশোধিত</span>`
                      : r.netBalance > 0
                        ? `<span class="badge badge-success">ফেরত পাবে</span>`
                        : `<span class="badge badge-danger">বকেয়া দেবে</span>`
                  }
                </td>
              </tr>
            `
              )
              .join('')}
          </tbody>
          <tfoot>
            <tr>
              <td>সর্বমোট (${accounting.memberRows.length} জন)</td>
              <td class="num">${formatMeal(accounting.totalMeals)}</td>
              <td class="num">${formatMoney(accounting.totalBazar)}</td>
              <td class="num">${formatMoney(accounting.totalUtilityAndKhala)}</td>
              <td class="num">${formatMoney(accounting.totalManagerDeposits)}</td>
              <td class="num">${formatMoney(accounting.managerCashInHand, true)}</td>
              <td class="num">${formatMoney(accounting.totalHouseRent)}</td>
              <td class="num">${formatMoney(accounting.totalHouseRentDeposits)}</td>
              <td class="num">${formatMoney(accounting.totalCashInHand, true)}</td>
              <td class="center">ক্যাশ ব্যালেন্স</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  `;
}

// ============================================================================
// 10. VIEW: MEMBERS, REMOVAL REQUESTS & EXIT/TRANSFER GOVERNANCE
// ============================================================================
function renderExitTypeLabel(req) {
  if (req.request_type === 'manager_remove') return { label: '🗑️ ম্যানেজার কর্তৃক অপসারণ', cls: 'badge-danger' };
  if (req.request_type === 'mess_transfer') {
    const tName = req.target_mess?.name ? ` → ${req.target_mess.name}` : '';
    return { label: `🔄 মেস পরিবর্তন${tName}`, cls: 'badge-info' };
  }
  return { label: '🚪 মেস থেকে এক্সিট', cls: 'badge-warning' };
}

function renderExitStatusLabel(status) {
  const map = {
    pending_manager: { label: '⏳ ধাপ ১/২: ম্যানেজার অনুমতি পেন্ডিং', cls: 'badge-warning' },
    pending_admin: { label: '⏳ ধাপ ২/২: সুপার অ্যাডমিন অ্যাপ্রুভাল পেন্ডিং', cls: 'badge-danger' },
    approved: { label: '✅ চূড়ান্ত অনুমোদিত', cls: 'badge-success' },
    rejected: { label: '❌ বাতিল', cls: 'badge-muted' },
    cancelled: { label: 'বাতিল করা হয়েছে', cls: 'badge-muted' },
  };
  return map[status] || { label: status, cls: 'badge-muted' };
}

export function renderMembersView(state) {
  const { workspace, accounting, profile, isSuperAdmin } = state;
  const mess = workspace.mess;
  const isCurrentManager = canManageMess(state);
  const isRealManager = !isSuperAdmin && workspace.currentManagerId === profile.id;
  const activeMembers = workspace.members.filter((m) => m.status === 'active');
  const pendingMembers = workspace.members.filter((m) => m.status === 'pending');
  const leftMembers = workspace.members.filter((m) => m.status === 'left');
  const memberMap = new Map(workspace.members.map((m) => [m.user_id, m]));
  const availableSeats = Math.max((mess.total_seats || 0) - activeMembers.length, 0);
  const seatPct = Math.min(100, Math.round((activeMembers.length / Math.max(mess.total_seats || 1, 1)) * 100));
  const totalHouseRent = Number(mess.total_house_rent) || 0;
  const autoRentEach = totalHouseRent > 0 && activeMembers.length > 0 ? totalHouseRent / activeMembers.length : 0;

  const exitRequests = workspace.exitRequests || [];
  const openExitByMemberRow = new Map(
    exitRequests
      .filter((r) => r.status === 'pending_manager' || r.status === 'pending_admin')
      .map((r) => [r.member_row_id, r])
  );
  const pendingManagerExits = exitRequests.filter((r) => r.status === 'pending_manager');
  const pendingAdminExits = exitRequests.filter((r) => r.status === 'pending_admin');
  const myOpenExit = exitRequests.find(
    (r) => r.user_id === profile.id && (r.status === 'pending_manager' || r.status === 'pending_admin')
  );

  return `
    <div class="stack">
      <!-- Mess Overview & Invite Code -->
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">🏠 ${escapeHtml(mess.name)}</h2>
              <p class="card-subtitle">${escapeHtml(mess.address || 'ঠিকানা যুক্ত হয়নি')}</p>
            </div>
            ${
              isCurrentManager
                ? `<button type="button" class="btn btn-secondary btn-sm" data-open-modal="edit-mess">✏️ মেসের তথ্য এডিট</button>`
                : ''
            }
          </div>
          <div style="display:grid;gap:10px;font-size:0.92rem;">
            <div><strong>যোগাযোগ:</strong> ${escapeHtml(mess.contact_phone || '—')}</div>
            <div>
              <strong>মোট মাসিক বাসা ভাড়া:</strong> ${totalHouseRent > 0 ? `<strong>${formatMoney(totalHouseRent)}</strong> • জনপ্রতি (অটো ভাগ): <strong style="color:var(--primary);">${formatMoney(autoRentEach)}</strong>` : '<span class="text-muted">সেট করা হয়নি (এডিট থেকে সেট করুন)</span>'}
            </div>
            <div class="seat-bar-wrap">
              <div style="display:flex;justify-content:space-between;align-items:center;font-size:0.88rem;">
                <span><strong>সিট অবস্থা:</strong> ${activeMembers.length} / ${mess.total_seats} জন</span>
                <span class="badge ${availableSeats > 0 ? 'badge-success' : 'badge-danger'}">
                  ${availableSeats > 0 ? `✅ ${availableSeats} টি সিট খালি` : '🚫 সব সিট পূর্ণ'}
                </span>
              </div>
              <div class="seat-bar-track">
                <div class="seat-bar-fill ${availableSeats === 0 ? 'full' : ''}" style="width:${seatPct}%"></div>
              </div>
            </div>
            ${mess.description ? `<div class="text-muted">${escapeHtml(mess.description)}</div>` : ''}
          </div>
        </div>

        <div class="card">
          <div class="card-header" style="margin-bottom:10px;">
            <div>
              <h2 class="card-title">🔑 নতুন সদস্য যুক্ত করার ইনভাইট কোড</h2>
              <p class="card-subtitle">এই কোডটি রুমমেটদের দিন, অথবা নিচে থেকে আপনি নিজেই ম্যানুয়ালি সবাইকে যুক্ত করুন।</p>
            </div>
          </div>
          <div class="invite-box">
            <span class="invite-code">${escapeHtml(mess.join_code)}</span>
            <button type="button" class="btn btn-primary btn-sm" id="btn-copy-invite" data-code="${escapeHtml(mess.join_code)}">📋 কোড কপি করুন</button>
          </div>
        </div>
      </div>

      <!-- Pending Join Requests (Manager Only) -->
      ${
        isCurrentManager && pendingMembers.length
          ? `
        <div class="card" style="border-color:var(--warning);">
          <div class="card-header">
            <h2 class="card-title">⏳ যোগদানের পেন্ডিং অনুরোধ (${pendingMembers.length} জন)</h2>
          </div>
          <div class="stack" style="gap:10px;">
            ${pendingMembers
              .map(
                (pm) => `
              <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;padding:12px;background:var(--surface-2);border-radius:10px;border:1px solid var(--border);">
                <div class="user-chip">
                  ${renderAvatar(pm.profile)}
                  <div>
                    <div style="font-weight:700;">${escapeHtml(pm.profile?.full_name || 'ব্যবহারকারী')}</div>
                    <div class="text-muted" style="font-size:0.82rem;">
                      ${escapeHtml(pm.profile?.email || '')} • ফোন: ${escapeHtml(pm.profile?.phone || '—')} • রুম: ${escapeHtml(pm.room_no || '—')}
                    </div>
                  </div>
                </div>
                <div style="display:flex;gap:8px;">
                  <button type="button" class="btn btn-success btn-sm" data-review-member="${escapeHtml(pm.id)}" data-approve="true" ${availableSeats <= 0 ? 'disabled title="সিট পূর্ণ"' : ''}>✓ অ্যাপ্রুভ করুন</button>
                  <button type="button" class="btn btn-danger btn-sm" data-review-member="${escapeHtml(pm.id)}" data-approve="false">✕ বাতিল</button>
                </div>
              </div>
            `
              )
              .join('')}
          </div>
        </div>
      `
          : ''
      }

      <!-- Pending Member Exit / Mess Transfer Requests (Manager Step 1 Approval) -->
      ${
        isRealManager && pendingManagerExits.length
          ? `
        <div class="card" style="border-color:var(--danger);">
          <div class="card-header">
            <div>
              <h2 class="card-title">🚪 পেন্ডিং এক্সিট / মেস পরিবর্তন অনুরোধ — ম্যানেজার অনুমতি (${pendingManagerExits.length})</h2>
              <p class="card-subtitle">আপনি অনুমতি দিলে অনুরোধটি চূড়ান্ত অ্যাপ্রুভালের জন্য সুপার অ্যাডমিনের কাছে যাবে।</p>
            </div>
          </div>
          <div class="stack" style="gap:10px;">
            ${pendingManagerExits
              .map((r) => {
                const mem = memberMap.get(r.user_id);
                const tMeta = renderExitTypeLabel(r);
                return `
                  <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;padding:12px;background:var(--surface-2);border-radius:10px;border:1px solid var(--border);">
                    <div>
                      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                        <strong>${escapeHtml(mem?.profile?.full_name || 'সদস্য')}</strong>
                        <span class="badge ${tMeta.cls}">${escapeHtml(tMeta.label)}</span>
                      </div>
                      ${r.reason ? `<div class="text-muted" style="font-size:0.83rem;margin-top:3px;">কারণ: ${escapeHtml(r.reason)}</div>` : ''}
                    </div>
                    <div style="display:flex;gap:8px;">
                      <button type="button" class="btn btn-success btn-sm" data-review-exit-mgr="${escapeHtml(r.id)}" data-approve="true">✓ অনুমতি দিন (অ্যাডমিনে পাঠান)</button>
                      <button type="button" class="btn btn-danger btn-sm" data-review-exit-mgr="${escapeHtml(r.id)}" data-approve="false">✕ বাতিল</button>
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>
        </div>
      `
          : ''
      }

      <!-- Requests Waiting for Super Admin Final Approval -->
      ${
        isCurrentManager && pendingAdminExits.length
          ? `
        <div class="card" style="border-color:var(--info);">
          <div class="card-header">
            <div>
              <h2 class="card-title">⏳ সুপার অ্যাডমিনের চূড়ান্ত অ্যাপ্রুভালের অপেক্ষায় (${pendingAdminExits.length})</h2>
              <p class="card-subtitle">সুপার অ্যাডমিন চূড়ান্ত অ্যাপ্রুভ না করা পর্যন্ত সদস্যরা সক্রিয় অবস্থাতেই থাকবেন।</p>
            </div>
          </div>
          <div class="stack" style="gap:8px;">
            ${pendingAdminExits
              .map((r) => {
                const mem = memberMap.get(r.user_id);
                const tMeta = renderExitTypeLabel(r);
                return `
                  <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;padding:10px 12px;background:var(--surface-2);border-radius:10px;border:1px solid var(--border);">
                    <div>
                      <strong>${escapeHtml(mem?.profile?.full_name || 'সদস্য')}</strong>
                      <span class="badge ${tMeta.cls}" style="margin-left:6px;">${escapeHtml(tMeta.label)}</span>
                      ${r.reason ? `<div class="text-muted" style="font-size:0.8rem;margin-top:2px;">কারণ: ${escapeHtml(r.reason)}</div>` : ''}
                    </div>
                    <div style="display:flex;gap:8px;align-items:center;">
                      ${
                        isSuperAdmin
                          ? `
                        <button type="button" class="btn btn-success btn-sm" data-review-exit-admin="${escapeHtml(r.id)}" data-approve="true">✅ চূড়ান্ত অ্যাপ্রুভ</button>
                        <button type="button" class="btn btn-danger btn-sm" data-review-exit-admin="${escapeHtml(r.id)}" data-approve="false">✕ বাতিল</button>
                      `
                          : `<span class="badge badge-danger">⏳ সুপার অ্যাডমিন পেন্ডিং</span>
                             ${r.requested_by === profile.id ? `<button type="button" class="btn btn-ghost btn-sm" data-cancel-exit-req="${escapeHtml(r.id)}">বাতিল</button>` : ''}`
                      }
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>
        </div>
      `
          : ''
      }

      <!-- Active Members Directory (Transparent to Everyone!) -->
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">👥 মেসের সকল সদস্য (${activeMembers.length} / ${mess.total_seats} সিট)</h2>
            <p class="card-subtitle">ম্যানেজার চাইলে মেসের সব সদস্যকে ম্যানুয়ালি এককভাবে বা একসাথে যুক্ত করতে পারবেন।</p>
          </div>
          ${
            isCurrentManager
              ? `
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
              ${
                availableSeats <= 0
                  ? `<span class="badge badge-danger">সিট পূর্ণ — আরও যোগ করতে মোট সিট বাড়ান</span>`
                  : `
                <button type="button" class="btn btn-primary btn-sm" data-open-modal="add-member">+ সদস্য যোগ করুন</button>
                <button type="button" class="btn btn-secondary btn-sm" data-open-modal="bulk-add-members">👥 একসাথে একাধিক যোগ করুন</button>
              `
              }
            </div>
          `
              : ''
          }
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>সদস্য</th>
                <th>রুম / সিট</th>
                <th>মোবাইল</th>
                <th>রক্তের গ্রুপ</th>
                <th>জেলা</th>
                <th>জরুরি যোগাযোগ</th>
                <th class="num">সিট ভাড়া</th>
                ${isCurrentManager ? '<th class="center">অ্যাকশন</th>' : ''}
              </tr>
            </thead>
            <tbody>
              ${activeMembers
                .map((m) => {
                  const isMgr = m.user_id === workspace.currentManagerId;
                  const isManual = Boolean(m.profile?.is_manual);
                  return `
                    <tr>
                      <td>
                        <div class="user-chip">
                          ${renderAvatar(m.profile, true)}
                          <div>
                            <div style="font-weight:700;">
                              ${escapeHtml(m.profile?.full_name || 'সদস্য')}
                              ${isMgr ? `<span class="badge badge-primary" style="margin-left:4px;">👑 ম্যানেজার</span>` : ''}
                              ${isManual ? `<span class="badge badge-muted" style="margin-left:4px;" title="ম্যানেজার দ্বারা ম্যানুয়ালি যুক্ত">ম্যানুয়াল</span>` : ''}
                            </div>
                            <div class="text-muted" style="font-size:0.76rem;">${escapeHtml(m.profile?.email || (isManual ? 'ইমেইল যুক্ত হয়নি' : ''))}</div>
                          </div>
                        </div>
                      </td>
                      <td>${escapeHtml(m.room_no || '—')}</td>
                      <td>${escapeHtml(m.profile?.phone || '—')}</td>
                      <td>${m.profile?.blood_group ? `<span class="badge badge-danger">${escapeHtml(m.profile.blood_group)}</span>` : '—'}</td>
                      <td>${escapeHtml(m.profile?.home_district || '—')}</td>
                      <td>${escapeHtml(m.profile?.emergency_contact || '—')}</td>
                      <td class="num fw-700">
                        ${formatMoney(autoRentEach)} <span class="badge badge-primary" style="font-size:0.68rem;">সমান ভাগ</span>
                      </td>
                      ${
                        isCurrentManager
                          ? `<td class="center">
                              <div style="display:flex;gap:6px;justify-content:center;flex-wrap:wrap;">
                                <button type="button" class="btn btn-secondary btn-sm" data-edit-member="${escapeHtml(m.id)}">✏️ এডিট</button>
                                ${
                                  !isMgr && !isSuperAdmin
                                    ? openExitByMemberRow.has(m.id)
                                      ? `<span class="badge badge-warning">⏳ পেন্ডিং</span>`
                                      : `<button type="button" class="btn btn-ghost btn-sm text-danger" data-request-remove="${escapeHtml(m.id)}" data-member-name="${escapeHtml(m.profile?.full_name || 'সদস্য')}" title="সদস্য অপসারণের অনুরোধ (সুপার অ্যাডমিন অ্যাপ্রুভাল)">🗑️</button>`
                                    : ''
                                }
                              </div>
                            </td>`
                          : ''
                      }
                    </tr>
                  `;
                })
                .join('')}
            </tbody>
          </table>
        </div>
        ${
          isCurrentManager
            ? `<p class="text-muted" style="margin:12px 0 0;font-size:0.82rem;">💡 টিপস: সদস্য অপসারণ (🗑️) করলে তা সুপার অ্যাডমিনের চূড়ান্ত অ্যাপ্রুভালের জন্য পেন্ডিং থাকবে। আর ম্যানুয়াল সদস্যের Gmail দিলে সে Google লগইন করলেই অটো যুক্ত হয়ে যাবে।</p>`
            : ''
        }
      </div>

      <!-- Member Self Exit / Mess Transfer Section (Requires BOTH Manager + Super Admin Approval) -->
      ${
        !isSuperAdmin && !isRealManager
          ? `
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">🚪 মেস ছাড়া (এক্সিট) বা মেস পরিবর্তন</h3>
              <p class="card-subtitle">মেস ছাড়তে বা অন্য মেসে পরিবর্তন করতে হলে বর্তমান ম্যানেজার এবং সুপার অ্যাডমিন — দুজনেরই অনুমতি লাগবে। অনুমতির আগ পর্যন্ত অনুরোধ পেন্ডিং থাকবে।</p>
            </div>
          </div>
          ${
            myOpenExit
              ? `
            <div class="alert alert-important" style="justify-content:space-between;align-items:center;flex-wrap:wrap;">
              <div>
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  <span class="badge ${renderExitTypeLabel(myOpenExit).cls}">${escapeHtml(renderExitTypeLabel(myOpenExit).label)}</span>
                  <span class="badge ${renderExitStatusLabel(myOpenExit.status).cls}">${renderExitStatusLabel(myOpenExit.status).label}</span>
                </div>
                ${myOpenExit.reason ? `<div class="text-muted" style="font-size:0.84rem;margin-top:4px;">আপনার কারণ: ${escapeHtml(myOpenExit.reason)}</div>` : ''}
              </div>
              <button type="button" class="btn btn-secondary btn-sm" data-cancel-exit-req="${escapeHtml(myOpenExit.id)}">অনুরোধ বাতিল করুন</button>
            </div>
          `
              : `
            <div style="display:flex;gap:10px;flex-wrap:wrap;">
              <button type="button" class="btn btn-secondary btn-sm text-danger" data-open-modal="member-exit">🚪 মেস ছাড়ার (এক্সিট) অনুরোধ পাঠান</button>
              <button type="button" class="btn btn-secondary btn-sm" id="btn-open-transfer">🔄 অন্য মেসে পরিবর্তনের অনুরোধ</button>
            </div>
          `
          }
        </div>
      `
          : ''
      }

      ${
        isCurrentManager && leftMembers.length
          ? `
        <div class="card">
          <div class="card-header">
            <h3 class="card-title text-muted">প্রাক্তন সদস্য (${leftMembers.length} জন)</h3>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:10px;">
            ${leftMembers
              .map(
                (lm) => `
              <div style="display:flex;align-items:center;gap:10px;padding:8px 12px;border:1px solid var(--border);border-radius:10px;">
                <span>${escapeHtml(lm.profile?.full_name || 'সদস্য')}</span>
                <button type="button" class="btn btn-secondary btn-sm" data-edit-member="${escapeHtml(lm.id)}">এডিট / পুনরায় চালু</button>
              </div>
            `
              )
              .join('')}
          </div>
        </div>
      `
          : ''
      }
    </div>
  `;
}

// ============================================================================
// 11. VIEW: MONTHLY MANAGER ROTATION & PRE-ASSIGNMENT
// ============================================================================
export function renderManagersView(state) {
  const { workspace, isSuperAdmin } = state;
  const curMonth = getCurrentDhakaMonth();
  const nextMonth = addMonths(curMonth, 1);
  const next2Month = addMonths(curMonth, 2);
  const isCurrentManager = canManageMess(state);

  const activeMembers = workspace.members.filter((m) => m.status === 'active');
  const memberMap = new Map(workspace.members.map((m) => [m.user_id, m]));

  const currentMgr = memberMap.get(workspace.currentManagerId);
  const nextMgrRow = workspace.monthlyManagers.find((m) => m.month_key === nextMonth);
  const next2MgrRow = workspace.monthlyManagers.find((m) => m.month_key === next2Month);

  const monthChoices = [
    { value: nextMonth, label: `${formatMonthBn(nextMonth)} (পরবর্তী মাস — সুপারিশকৃত)` },
    { value: next2Month, label: `${formatMonthBn(next2Month)} (তার পরের মাস)` },
    { value: addMonths(curMonth, 3), label: formatMonthBn(addMonths(curMonth, 3)) },
    { value: curMonth, label: `${formatMonthBn(curMonth)} (চলতি মাসে জরুরি হস্তান্তর)` },
  ];

  return `
    <div class="stack">
      <div class="alert alert-info">
        <span style="font-size:1.25rem;">🔄</span>
        <div>
          <strong>স্বয়ংক্রিয় মাসিক ম্যানেজার রোটেশন সিস্টেম</strong><br />
          বর্তমান মাসের ম্যানেজার আগে থেকেই পরবর্তী মাসের ম্যানেজার অ্যাসাইন করে রাখতে পারবেন। নতুন মাস শুরু হলেই নির্ধারিত ব্যক্তি <strong>স্বয়ংক্রিয়ভাবে ম্যানেজার হয়ে যাবেন</strong> এবং তিনি আবার তার পরবর্তী মাসের ম্যানেজার অ্যাসাইন করতে পারবেন!
        </div>
      </div>

      <!-- 3-Month Live Timeline Cards -->
      <div class="rotation-grid">
        <div class="rotation-card current">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span class="badge badge-primary">চলতি মাস</span>
            <strong>${formatMonthBn(curMonth)}</strong>
          </div>
          <div class="user-chip">
            ${renderAvatar(currentMgr?.profile)}
            <div>
              <div style="font-weight:700;">👑 ${escapeHtml(currentMgr?.profile?.full_name || 'নির্ধারিত নয়')}</div>
              <div class="text-muted" style="font-size:0.8rem;">বর্তমান সক্রিয় ম্যানেজার</div>
            </div>
          </div>
        </div>

        <div class="rotation-card">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span class="badge ${nextMgrRow ? 'badge-success' : 'badge-warning'}">পরবর্তী মাস</span>
            <strong>${formatMonthBn(nextMonth)}</strong>
          </div>
          ${
            nextMgrRow
              ? `
            <div class="user-chip">
              ${renderAvatar(memberMap.get(nextMgrRow.manager_user_id)?.profile || nextMgrRow.manager)}
              <div>
                <div style="font-weight:700;">🗓️ ${escapeHtml(nextMgrRow.manager?.full_name || memberMap.get(nextMgrRow.manager_user_id)?.profile?.full_name || 'সদস্য')}</div>
                <div class="text-muted" style="font-size:0.8rem;">অ্যাসাইনড • ১ তারিখ থেকে স্বয়ংক্রিয় চালু</div>
              </div>
            </div>
          `
              : `<div class="text-muted" style="font-size:0.9rem;">এখনো নির্ধারণ করা হয়নি। নিচে থেকে পরবর্তী মাসের ম্যানেজার নির্বাচন করুন।</div>`
          }
        </div>

        <div class="rotation-card">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span class="badge badge-muted">আসন্ন মাস</span>
            <strong>${formatMonthBn(next2Month)}</strong>
          </div>
          ${
            next2MgrRow
              ? `
            <div class="user-chip">
              ${renderAvatar(memberMap.get(next2MgrRow.manager_user_id)?.profile || next2MgrRow.manager)}
              <div>
                <div style="font-weight:700;">🗓️ ${escapeHtml(next2MgrRow.manager?.full_name || memberMap.get(next2MgrRow.manager_user_id)?.profile?.full_name || 'সদস্য')}</div>
                <div class="text-muted" style="font-size:0.8rem;">আগে থেকেই নির্ধারিত</div>
              </div>
            </div>
          `
              : `<div class="text-muted" style="font-size:0.9rem;">পরবর্তী ম্যানেজার দায়িত্ব নিয়ে এই মাসের ম্যানেজার নির্ধারণ করতে পারবেন।</div>`
          }
        </div>
      </div>

      <!-- Assign Form (Visible to Current Manager) -->
      ${
        isCurrentManager
          ? `
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">${isSuperAdmin ? '🛡️ অ্যাডমিন সাপোর্ট: মেসের ম্যানেজার নির্ধারণ/সংশোধন করুন' : '👑 পরবর্তী মাসের ম্যানেজার অ্যাসাইন করুন'}</h2>
              <p class="card-subtitle">${isSuperAdmin ? 'সুপার অ্যাডমিন নিজে ম্যানেজার হবেন না — মেসের সক্রিয় গুগল সদস্যদের মধ্য থেকে ম্যানেজার নির্ধারণ করে দিন।' : 'ম্যানেজার নির্ধারণ করলে মেসের সবার কাছে সাথে সাথে গুরুত্বপূর্ণ নোটিফিকেশন চলে যাবে।'}</p>
            </div>
          </div>
          <form id="form-assign-manager" class="form-grid">
            <div class="form-group">
              <label class="form-label" for="assign-month">কোন মাসের জন্য?</label>
              <select class="form-select" id="assign-month" name="targetMonth" required>
                ${monthChoices.map((c) => `<option value="${c.value}">${c.label}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="assign-member">ম্যানেজার নির্বাচন করুন</label>
              <select class="form-select" id="assign-member" name="newManagerId" required>
                ${activeMembers
                  .map((m) => {
                    const isMan = Boolean(m.profile?.is_manual);
                    return `<option value="${escapeHtml(m.user_id)}" ${nextMgrRow?.manager_user_id === m.user_id ? 'selected' : ''} ${isMan ? 'disabled' : ''}>${escapeHtml(m.profile?.full_name || 'সদস্য')} (${escapeHtml(m.room_no || 'সদস্য')})${isMan ? ' — গুগল লগইন করেননি' : ''}</option>`;
                  })
                  .join('')}
              </select>
              <small class="text-muted" style="font-size:0.76rem;">পরবর্তী ম্যানেজার হতে হলে সদস্যকে গুগল দিয়ে লগইন করা থাকতে হবে।</small>
            </div>
            <div class="form-group full">
              <label class="form-label" for="assign-note">মন্তব্য (ঐচ্ছিক)</label>
              <input class="form-input" id="assign-note" name="note" placeholder="যেমন: সবার সম্মতিতে পরবর্তী মাসের ম্যানেজার নির্ধারিত" />
            </div>
            <div class="form-group full">
              <button type="submit" class="btn btn-primary">✅ ম্যানেজার অ্যাসাইন করুন</button>
            </div>
          </form>
        </div>
      `
          : ''
      }

      <!-- Full Manager Rotation History -->
      <div class="card">
        <div class="card-header">
          <h2 class="card-title">📜 ম্যানেজার শিডিউল ও ইতিহাস</h2>
        </div>
        ${
          workspace.monthlyManagers.length
            ? `
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>মাস</th>
                  <th>ম্যানেজার</th>
                  <th>অবস্থা</th>
                  <th>নির্ধারণ করেছেন</th>
                  <th>মন্তব্য</th>
                </tr>
              </thead>
              <tbody>
                ${workspace.monthlyManagers
                  .map((row) => {
                    const mgrName =
                      row.manager?.full_name ||
                      memberMap.get(row.manager_user_id)?.profile?.full_name ||
                      'সদস্য';
                    const assignerName =
                      row.assigner?.full_name ||
                      memberMap.get(row.assigned_by)?.profile?.full_name ||
                      'সিস্টেম';
                    let statusBadge = `<span class="badge badge-muted">সম্পন্ন</span>`;
                    if (row.month_key === curMonth) statusBadge = `<span class="badge badge-primary">চলমান সক্রিয়</span>`;
                    else if (row.month_key > curMonth) statusBadge = `<span class="badge badge-success">আসন্ন নির্ধারিত</span>`;
                    return `
                      <tr>
                        <td class="fw-700">${formatMonthBn(row.month_key)}</td>
                        <td class="fw-700">${escapeHtml(mgrName)}</td>
                        <td>${statusBadge}</td>
                        <td class="text-muted">${escapeHtml(assignerName)}</td>
                        <td class="text-muted">${escapeHtml(row.note || '—')}</td>
                      </tr>
                    `;
                  })
                  .join('')}
              </tbody>
            </table>
          </div>
        `
            : `<div class="empty-state">এখনো কোনো ম্যানেজার ইতিহাস নেই।</div>`
        }
      </div>
    </div>
  `;
}

// ============================================================================
// 12. VIEW: CATEGORIZED SEPARATE NOTICE BOARDS
// ============================================================================
export const NOTICE_BOARDS = [
  { id: 'members', icon: '👥', label: 'নতুন সদস্য বোর্ড', subtitle: 'নতুন সদস্য যোগদান ও অনুমোদন' },
  { id: 'meals', icon: '🍛', label: 'খাবার ও মিল বোর্ড', subtitle: 'মিল বন্ধ, চালু ও দৈনিক মিলের আপডেট' },
  { id: 'money', icon: '💵', label: 'টাকা-পয়সা ও বিল বোর্ড', subtitle: 'টাকা জমা, ভাড়া, ইউটিলিটি ও বকেয়া' },
  { id: 'bazar', icon: '🛒', label: 'বাজার বোর্ড', subtitle: 'প্রতিদিনের বাজার ও খরচের তথ্য' },
  { id: 'general', icon: '📢', label: 'সাধারণ ও জরুরি বোর্ড', subtitle: 'মেসের সাধারণ ঘোষণা ও ম্যানেজার রোটেশন' },
];

function getNoticeCategoryMeta(cat) {
  return NOTICE_BOARDS.find((b) => b.id === cat) || NOTICE_BOARDS[4];
}

function renderSingleNoticeArticle(n, isCurrentManager) {
  const p = getPriorityMeta(n.priority);
  const catMeta = getNoticeCategoryMeta(n.category || 'general');
  return `
    <article style="border:1px solid ${n.priority === 'urgent' ? 'var(--danger)' : n.isRead ? 'var(--border)' : 'var(--primary)'};border-radius:12px;padding:14px 16px;background:${n.isRead ? 'var(--surface)' : 'var(--surface-2)'};">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
        <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;">
          <span style="font-size:1.05rem;">${p.icon}</span>
          <strong style="font-size:1rem;">${escapeHtml(n.title)}</strong>
          <span class="badge badge-muted">${catMeta.icon} ${catMeta.label}</span>
          <span class="badge ${p.cls}">${p.label}</span>
          ${n.is_pinned ? `<span class="badge badge-primary">📌 পিন করা</span>` : ''}
          ${!n.isRead ? `<span class="badge badge-danger">নতুন</span>` : ''}
        </div>
        ${
          isCurrentManager
            ? `<button type="button" class="btn btn-ghost btn-sm text-danger" data-delete-notice="${escapeHtml(n.id)}" title="মুছুন">🗑️</button>`
            : ''
        }
      </div>
      <p style="margin:8px 0 10px;white-space:pre-line;font-size:0.92rem;">${escapeHtml(n.message)}</p>
      <div class="text-muted" style="font-size:0.79rem;display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;">
        <span>পোস্ট করেছেন: ${escapeHtml(n.author?.full_name || (n.is_system ? 'সিস্টেম' : 'ম্যানেজার'))}</span>
        <span>${formatDateTimeBn(n.created_at)}</span>
      </div>
    </article>
  `;
}

export function renderNoticesView(state) {
  const { workspace, noticeBoardTab = 'all' } = state;
  const isCurrentManager = canManageMess(state);
  const allNotices = workspace.notifications || [];

  const byBoard = new Map(NOTICE_BOARDS.map((b) => [b.id, []]));
  for (const n of allNotices) {
    const key = byBoard.has(n.category) ? n.category : 'general';
    byBoard.get(key).push(n);
  }

  const visibleNotices =
    noticeBoardTab === 'all' ? allNotices : (byBoard.get(noticeBoardTab) || []);
  const unreadVisibleIds = visibleNotices.filter((n) => !n.isRead).map((n) => n.id);

  // Overview grid: all 5 separate boards side by side
  const overviewGridHtml = `
    <div class="notice-boards-grid">
      ${NOTICE_BOARDS.map((b) => {
        const items = byBoard.get(b.id) || [];
        const unreadCnt = items.filter((n) => !n.isRead).length;
        return `
          <section class="notice-board-card cat-${b.id}">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">
              <div>
                <h3 style="margin:0;font-size:1.02rem;display:flex;align-items:center;gap:6px;">
                  <span>${b.icon}</span>
                  <span>${b.label}</span>
                  ${unreadCnt > 0 ? `<span class="badge badge-danger">${unreadCnt} নতুন</span>` : `<span class="badge badge-muted">${items.length}</span>`}
                </h3>
                <p class="text-muted" style="margin:2px 0 0;font-size:0.8rem;">${b.subtitle}</p>
              </div>
              <button type="button" class="btn btn-secondary btn-sm" data-notice-tab="${b.id}">সব দেখুন →</button>
            </div>

            ${
              items.length
                ? `
              <div class="stack" style="gap:8px;">
                ${items
                  .slice(0, 4)
                  .map((n) => {
                    const p = getPriorityMeta(n.priority);
                    return `
                      <div class="notice-mini-item ${!n.isRead ? 'unread' : ''}">
                        <div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start;">
                          <div style="font-weight:700;font-size:0.9rem;">${p.icon} ${escapeHtml(n.title)}</div>
                          ${!n.isRead ? `<span class="badge badge-danger" style="font-size:0.68rem;">নতুন</span>` : ''}
                        </div>
                        <div class="text-muted" style="font-size:0.83rem;margin-top:3px;">${escapeHtml(n.message)}</div>
                        <div class="text-muted" style="font-size:0.74rem;margin-top:5px;">${formatDateTimeBn(n.created_at)}</div>
                      </div>
                    `;
                  })
                  .join('')}
              </div>
            `
                : `<div class="text-muted" style="text-align:center;padding:18px 8px;font-size:0.86rem;">এই বোর্ডে এখনো কোনো নোটিশ নেই।</div>`
            }
          </section>
        `;
      }).join('')}
    </div>
  `;

  // Single Focused Board View
  const activeBoardMeta = NOTICE_BOARDS.find((b) => b.id === noticeBoardTab);
  const singleBoardHtml = activeBoardMeta
    ? `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">${activeBoardMeta.icon} ${activeBoardMeta.label} (${visibleNotices.length} টি)</h2>
            <p class="card-subtitle">${activeBoardMeta.subtitle}</p>
          </div>
          ${
            isCurrentManager
              ? `<button type="button" class="btn btn-primary btn-sm" data-open-modal="notice" data-notice-default-cat="${activeBoardMeta.id}">+ এই বোর্ডে নোটিশ দিন</button>`
              : ''
          }
        </div>
        ${
          visibleNotices.length
            ? `<div class="stack" style="gap:12px;">${visibleNotices.map((n) => renderSingleNoticeArticle(n, isCurrentManager)).join('')}</div>`
            : `<div class="empty-state"><div class="empty-state-icon">${activeBoardMeta.icon}</div>${activeBoardMeta.label}-এ এখনো কোনো নোটিশ নেই।</div>`
        }
      </div>
    `
    : '';

  return `
    <div class="stack">
      <div class="card" style="padding:16px 20px;">
        <div class="card-header" style="margin-bottom:12px;">
          <div>
            <h2 class="card-title">🔔 বিষয়ভিত্তিক নোটিশ বোর্ডসমূহ</h2>
            <p class="card-subtitle">নতুন সদস্য, খাবার/মিল, টাকা-পয়সা, বাজার ও সাধারণ ঘোষণা — সব আলাদা আলাদা বোর্ডে সাজানো আছে।</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            ${
              unreadVisibleIds.length
                ? `<button type="button" class="btn btn-secondary btn-sm" id="btn-mark-all-read">✓ পড়া হিসেবে চিহ্নিত করুন (${unreadVisibleIds.length})</button>`
                : ''
            }
            ${
              isCurrentManager
                ? `<button type="button" class="btn btn-primary btn-sm" data-open-modal="notice">+ নতুন নোটিশ পোস্ট করুন</button>`
                : ''
            }
          </div>
        </div>

        <div class="tabs" style="flex-wrap:wrap;">
          <button type="button" class="tab-btn ${noticeBoardTab === 'all' ? 'active' : ''}" data-notice-tab="all">🗂️ সব বোর্ড (${allNotices.length})</button>
          ${NOTICE_BOARDS.map((b) => {
            const items = byBoard.get(b.id) || [];
            const u = items.filter((n) => !n.isRead).length;
            return `<button type="button" class="tab-btn ${noticeBoardTab === b.id ? 'active' : ''}" data-notice-tab="${b.id}">${b.icon} ${b.label.replace(' বোর্ড', '')} (${items.length})${u > 0 ? ' •' : ''}</button>`;
          }).join('')}
        </div>
      </div>

      ${noticeBoardTab === 'all' ? overviewGridHtml : singleBoardHtml}
    </div>
  `;
}

// ============================================================================
// 13. VIEW: SUPER ADMIN APPROVAL PANEL
// ============================================================================
export function renderAdminView(state) {
  const list = state.adminMesses || [];
  const pending = list.filter((m) => m.status === 'pending');
  const others = list.filter((m) => m.status !== 'pending');
  const exitList = state.adminExitRequests || [];
  const pendingAdminExits = exitList.filter((r) => r.status === 'pending_admin');
  const waitingManagerExits = exitList.filter((r) => r.status === 'pending_manager');

  return `
    <div class="stack">
      <div class="kpi-grid">
        <div class="kpi-card">
          <span class="kpi-label">মেস অ্যাপ্রুভাল পেন্ডিং <span>⏳</span></span>
          <span class="kpi-value text-warning">${pending.length} টি</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">সদস্য অপসারণ/এক্সিট/পরিবর্তন <span>🛂</span></span>
          <span class="kpi-value text-danger">${pendingAdminExits.length} টি</span>
          <span class="kpi-sub">চূড়ান্ত অ্যাপ্রুভালের অপেক্ষায়</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">সক্রিয় মেস <span>✅</span></span>
          <span class="kpi-value text-success">${list.filter((m) => m.status === 'active').length} টি</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">মোট নিবন্ধিত মেস <span>🏠</span></span>
          <span class="kpi-value">${list.length} টি</span>
        </div>
      </div>

      <!-- FINAL APPROVAL QUEUE: Member Removal, Exit & Mess Transfer -->
      <div class="card" style="${pendingAdminExits.length ? 'border-color:var(--danger);' : ''}">
        <div class="card-header">
          <div>
            <h2 class="card-title">🛂 চূড়ান্ত অ্যাপ্রুভাল: সদস্য অপসারণ, এক্সিট ও মেস পরিবর্তন (${pendingAdminExits.length})</h2>
            <p class="card-subtitle">ম্যানেজার কর্তৃক সদস্য অপসারণ, সদস্যের এক্সিট বা মেস পরিবর্তন — সুপার অ্যাডমিনের চূড়ান্ত অ্যাপ্রুভাল ছাড়া কার্যকর হবে না।</p>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" id="btn-reload-admin">🔄 রিফ্রেশ</button>
        </div>
        ${
          pendingAdminExits.length
            ? `
          <div class="stack" style="gap:10px;">
            ${pendingAdminExits
              .map((r) => {
                const tMeta = renderExitTypeLabel(r);
                return `
                  <div style="border:1px solid var(--border);border-radius:12px;padding:14px;background:var(--surface-2);display:flex;flex-wrap:wrap;justify-content:space-between;gap:12px;align-items:center;">
                    <div style="flex:1;min-width:240px;">
                      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                        <strong>${escapeHtml(r.member_profile?.full_name || 'সদস্য')}</strong>
                        <span class="badge ${tMeta.cls}">${escapeHtml(tMeta.label)}</span>
                      </div>
                      <div class="text-muted" style="font-size:0.84rem;margin-top:4px;">
                        বর্তমান মেস: <strong>${escapeHtml(r.mess?.name || '—')}</strong>
                        ${r.target_mess?.name ? ` → নতুন মেস: <strong>${escapeHtml(r.target_mess.name)}</strong>` : ''}
                        • ${formatDateTimeBn(r.created_at)}
                      </div>
                      ${r.reason ? `<div style="font-size:0.84rem;margin-top:3px;">কারণ: ${escapeHtml(r.reason)}</div>` : ''}
                      ${r.manager_note ? `<div class="text-muted" style="font-size:0.82rem;margin-top:2px;">ম্যানেজার নোট: ${escapeHtml(r.manager_note)}</div>` : ''}
                    </div>
                    <div style="display:flex;gap:8px;flex-wrap:wrap;">
                      <button type="button" class="btn btn-success btn-sm" data-review-exit-admin="${escapeHtml(r.id)}" data-approve="true">✅ চূড়ান্ত অ্যাপ্রুভ করুন</button>
                      <button type="button" class="btn btn-danger btn-sm" data-review-exit-admin="${escapeHtml(r.id)}" data-approve="false">✕ বাতিল করুন</button>
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>
        `
            : `<div class="empty-state" style="padding:20px;">কোনো চূড়ান্ত অপসারণ/এক্সিট/মেস পরিবর্তন অনুরোধ পেন্ডিং নেই 🎉</div>`
        }
        ${
          waitingManagerExits.length
            ? `<p class="text-muted" style="margin:12px 0 0;font-size:0.82rem;">ℹ️ আরও ${waitingManagerExits.length} টি এক্সিট/পরিবর্তন অনুরোধ বর্তমানে সংশ্লিষ্ট মেস ম্যানেজারের প্রাথমিক অনুমতির অপেক্ষায় আছে।</p>`
            : ''
        }
      </div>

      <!-- Pending Approvals -->
      <div class="card" style="border-color:var(--warning);">
        <div class="card-header">
          <div>
            <h2 class="card-title">⏳ নতুন মেস অ্যাপ্রুভাল অনুরোধ (${pending.length})</h2>
            <p class="card-subtitle">অ্যাপ্রুভ করলে মেসটি সাথে সাথে অ্যাক্টিভ হবে এবং আবেদনকারী প্রথম ম্যানেজার হিসেবে দায়িত্ব পাবেন।</p>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" id="btn-reload-admin">🔄 রিফ্রেশ</button>
        </div>
        ${
          pending.length
            ? `
          <div class="stack" style="gap:12px;">
            ${pending
              .map(
                (m) => `
              <div style="border:1px solid var(--border);border-radius:12px;padding:15px;background:var(--surface-2);display:flex;flex-wrap:wrap;justify-content:space-between;gap:14px;">
                <div style="flex:1;min-width:240px;">
                  <div style="font-weight:700;font-size:1.05rem;">🏠 ${escapeHtml(m.name)}</div>
                  <div class="text-muted" style="font-size:0.86rem;margin-top:3px;">
                    📍 ${escapeHtml(m.address || '—')} • 📞 ${escapeHtml(m.contact_phone || '—')} • 🛏️ সিট: ${m.total_seats}
                  </div>
                  <div class="text-muted" style="font-size:0.84rem;margin-top:4px;">
                    আবেদনকারী: <strong>${escapeHtml(m.creator?.full_name || 'ব্যবহারকারী')}</strong> (${escapeHtml(m.creator?.email || '')}) • ${formatDateTimeBn(m.created_at)}
                  </div>
                  ${m.description ? `<div style="margin-top:6px;font-size:0.88rem;">${escapeHtml(m.description)}</div>` : ''}
                </div>
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  <button type="button" class="btn btn-success btn-sm" data-admin-review="${escapeHtml(m.id)}" data-decision="active">✅ অ্যাপ্রুভ করুন</button>
                  <button type="button" class="btn btn-danger btn-sm" data-admin-review="${escapeHtml(m.id)}" data-decision="rejected">✕ বাতিল করুন</button>
                </div>
              </div>
            `
              )
              .join('')}
          </div>
        `
            : `<div class="empty-state" style="padding:24px;">কোনো পেন্ডিং মেস অনুরোধ নেই 🎉</div>`
        }
      </div>

      <!-- All Other Messes -->
      <div class="card">
        <div class="card-header">
          <h2 class="card-title">🏠 সকল মেস তালিকা (${others.length})</h2>
        </div>
        ${
          others.length
            ? `
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>মেসের নাম</th>
                  <th>আবেদনকারী</th>
                  <th>কোড</th>
                  <th class="center">সদস্য / সিট</th>
                  <th class="center">স্ট্যাটাস</th>
                  <th class="center">তদারকি ও অ্যাকশন</th>
                </tr>
              </thead>
              <tbody>
                ${others
                  .map((m) => {
                    const st = getStatusBadge(m.status);
                    return `
                      <tr>
                        <td>
                          <div style="font-weight:700;">${escapeHtml(m.name)}</div>
                          <div class="text-muted" style="font-size:0.78rem;">${escapeHtml(m.address || '')}</div>
                        </td>
                        <td>
                          <div>${escapeHtml(m.creator?.full_name || '—')}</div>
                          <div class="text-muted" style="font-size:0.78rem;">${escapeHtml(m.creator?.email || '')}</div>
                        </td>
                        <td><code>${escapeHtml(m.join_code)}</code></td>
                        <td class="center fw-700">${m.memberCount} / ${m.total_seats}</td>
                        <td class="center"><span class="badge ${st.cls}">${st.label}</span></td>
                        <td class="center">
                          <div style="display:flex;gap:6px;justify-content:center;flex-wrap:wrap;">
                            <button type="button" class="btn btn-primary btn-sm" data-inspect-mess="${escapeHtml(m.id)}">🔍 তদারকি করুন</button>
                            ${
                              m.status === 'active'
                                ? `<button type="button" class="btn btn-secondary btn-sm text-danger" data-admin-review="${escapeHtml(m.id)}" data-decision="suspended">স্থগিত</button>`
                                : `<button type="button" class="btn btn-success btn-sm" data-admin-review="${escapeHtml(m.id)}" data-decision="active">অ্যাক্টিভ</button>`
                            }
                          </div>
                        </td>
                      </tr>
                    `;
                  })
                  .join('')}
              </tbody>
            </table>
          </div>
        `
            : `<div class="empty-state">এখনো কোনো অ্যাক্টিভ বা রিভিউ করা মেস নেই।</div>`
        }
      </div>
    </div>
  `;
}
