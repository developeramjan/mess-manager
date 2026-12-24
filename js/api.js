import { getSupabase } from './supabaseClient.js';
import { addDays, addMonths, getCurrentDhakaMonth, getTodayDhakaDate } from './utils.js';
import { resolveEffectiveManagerId } from './calculations.js';

// ============================================================================
// DEMO MODE ENGINE (Allows full interactive preview before Supabase is linked)
// ============================================================================

const DEMO_STORAGE_KEY = 'mess_manager_demo_db_v1';
let demoActive = false;
let demoRole = 'manager'; // 'manager' | 'member' | 'admin'

export function isDemoMode() {
  return demoActive;
}

export function getDemoRole() {
  return demoRole;
}

export function enableDemoMode(role = 'manager') {
  demoActive = true;
  demoRole = role;
  ensureDemoDb();
}

export function switchDemoRole(role) {
  demoRole = role;
}

export function disableDemoMode() {
  demoActive = false;
}

export function resetDemoDb() {
  localStorage.removeItem(DEMO_STORAGE_KEY);
  ensureDemoDb();
}

function buildInitialDemoDb() {
  const curMonth = getCurrentDhakaMonth();
  const prevMonth = addMonths(curMonth, -1);
  const nextMonth = addMonths(curMonth, 1);
  const today = getTodayDhakaDate();
  const [y, m] = curMonth.split('-');
  const d = (day) => `${y}-${m}-${String(day).padStart(2, '0')}`;

  const uManager = {
    id: 'demo-u1',
    email: 'rafiq.mess@gmail.com',
    full_name: 'রফিকুল ইসলাম',
    avatar_url: '',
    phone: '01711-234567',
    blood_group: 'B+',
    home_district: 'বগুড়া',
    emergency_contact: '01711-000111',
  };
  const uMember2 = {
    id: 'demo-u2',
    email: 'tanvir.ahmed@gmail.com',
    full_name: 'তানভীর আহমেদ',
    avatar_url: '',
    phone: '01812-345678',
    blood_group: 'O+',
    home_district: 'কুমিল্লা',
    emergency_contact: '01812-999888',
  };
  const uMember3 = {
    id: 'demo-u3',
    email: 'mehedi.hasan@gmail.com',
    full_name: 'মেহেদী হাসান',
    avatar_url: '',
    phone: '01913-456789',
    blood_group: 'A+',
    home_district: 'রাজশাহী',
    emergency_contact: '01913-222333',
  };
  const uMember4 = {
    id: 'demo-u4',
    email: 'sajid.khan@gmail.com',
    full_name: 'সাজিদ খান',
    avatar_url: '',
    phone: '01614-567890',
    blood_group: 'AB+',
    home_district: 'সিলেট',
    emergency_contact: '01614-444555',
  };
  const uMember5 = {
    id: 'demo-u5',
    email: 'nahid.mia@gmail.com',
    full_name: 'নাহিদ মিয়া',
    avatar_url: '',
    phone: '01515-678901',
    blood_group: 'O-',
    home_district: 'রংপুর',
    emergency_contact: '01515-666777',
  };
  const uPending = {
    id: 'demo-u6',
    email: 'farhan.new@gmail.com',
    full_name: 'ফারহান সাদিক',
    avatar_url: '',
    phone: '01799-887766',
    blood_group: 'B-',
    home_district: 'খুলনা',
    emergency_contact: '',
  };

  const mess1 = {
    id: 'demo-mess-1',
    name: 'স্বপ্ননীড় ছাত্রাবাস (ধানমন্ডি)',
    address: 'বাসা ১৪, রোড ৬/এ, ধানমন্ডি, ঢাকা',
    contact_phone: '01711-234567',
    total_seats: 12,
    total_house_rent: 18000,
    has_khala: true,
    khala_monthly_bill: 2500,
    description: 'সুশৃঙ্খল ও পরিচ্ছন্ন ছাত্র মেস। ৩ বেলা মানসম্মত খাবার।',
    join_code: 'MS-7K4P9X',
    status: 'active',
    admin_note: 'অ্যাপ্রুভড',
    created_by: uManager.id,
    created_at: `${prevMonth}-01T08:00:00Z`,
  };

  const messPending = {
    id: 'demo-mess-2',
    name: 'উত্তরা শান্তি নিবাস মেস',
    address: 'সেক্টর ৭, রোড ১২, উত্তরা, ঢাকা',
    contact_phone: '01888-112233',
    total_seats: 16,
    description: 'চাকরিজীবী ও শিক্ষার্থীদের ব্যাচেলর মেস।',
    join_code: 'MS-9R2W4M',
    status: 'pending',
    admin_note: '',
    created_by: uMember4.id,
    created_at: `${today}T06:30:00Z`,
  };

  const meals = [];
  const members = [uManager.id, uMember2.id, uMember3.id, uMember4.id, uMember5.id];
  const maxDay = Math.min(Number(today.slice(8, 10)) || 15, 24);
  for (let day = 1; day <= maxDay; day++) {
    members.forEach((uid, idx) => {
      meals.push({
        id: `demo-meal-${day}-${uid}`,
        mess_id: mess1.id,
        user_id: uid,
        meal_date: d(day),
        month_key: curMonth,
        breakfast: day % 5 === idx ? 0 : 0.5,
        lunch: 1,
        dinner: day % 7 === idx ? 0 : 1,
        guest_meal: day === 10 && idx === 0 ? 2 : 0,
        note: day === 10 && idx === 0 ? 'মেহমান ২ জন' : '',
      });
    });
  }

  return {
    profiles: [uManager, uMember2, uMember3, uMember4, uMember5, uPending],
    messes: [mess1, messPending],
    mess_members: [
      { id: 'dm-1', mess_id: mess1.id, user_id: uManager.id, status: 'active', room_no: 'রুম ১০১ (সিট এ)', seat_rent: 3500, joined_at: `${prevMonth}-01T08:00:00Z` },
      { id: 'dm-2', mess_id: mess1.id, user_id: uMember2.id, status: 'active', room_no: 'রুম ১০১ (সিট বি)', seat_rent: 3500, joined_at: `${prevMonth}-01T08:00:00Z` },
      { id: 'dm-3', mess_id: mess1.id, user_id: uMember3.id, status: 'active', room_no: 'রুম ১০২ (সিট এ)', seat_rent: 3200, joined_at: `${prevMonth}-01T08:00:00Z` },
      { id: 'dm-4', mess_id: mess1.id, user_id: uMember4.id, status: 'active', room_no: 'রুম ১০২ (সিট বি)', seat_rent: 3200, joined_at: `${prevMonth}-01T08:00:00Z` },
      { id: 'dm-5', mess_id: mess1.id, user_id: uMember5.id, status: 'active', room_no: 'রুম ১০৩ (সিঙ্গেল)', seat_rent: 4500, joined_at: `${prevMonth}-01T08:00:00Z` },
      { id: 'dm-6', mess_id: mess1.id, user_id: uPending.id, status: 'pending', room_no: 'রুম ১০৩', seat_rent: 0, joined_at: `${today}T09:15:00Z` },
      { id: 'dm-7', mess_id: messPending.id, user_id: uMember4.id, status: 'active', room_no: 'ম্যানেজার', seat_rent: 4000, joined_at: `${today}T06:30:00Z` },
    ],
    monthly_managers: [
      { id: 'mm-0', mess_id: mess1.id, month_key: prevMonth, manager_user_id: uMember3.id, assigned_by: uManager.id, assigned_at: `${prevMonth}-01T09:00:00Z`, note: 'পূর্ববর্তী মাসের ম্যানেজার' },
      { id: 'mm-1', mess_id: mess1.id, month_key: curMonth, manager_user_id: uManager.id, assigned_by: uMember3.id, assigned_at: `${prevMonth}-28T14:00:00Z`, note: 'বর্তমান মাসের দায়িত্ব' },
      { id: 'mm-2', mess_id: mess1.id, month_key: nextMonth, manager_user_id: uMember2.id, assigned_by: uManager.id, assigned_at: `${today}T08:00:00Z`, note: 'পরবর্তী মাসের ম্যানেজার নির্ধারিত' },
    ],
    meals,
    bazar_expenses: [
      { id: 'bz-1', mess_id: mess1.id, month_key: curMonth, expense_date: d(1), shopper_id: uManager.id, shopper_name: uManager.full_name, category: 'চাল ও তেল', items_description: 'মিনিকেট চাল ২৫ কেজি, সয়াবিন তেল ৫ লিটার, মসুর ডাল ৪ কেজি', amount: 3450, created_at: `${d(1)}T11:00:00Z` },
      { id: 'bz-2', mess_id: mess1.id, month_key: curMonth, expense_date: d(3), shopper_id: uMember2.id, shopper_name: uMember2.full_name, category: 'দৈনিক বাজার', items_description: 'রুই মাছ ৩ কেজি, আলু, পেঁয়াজ, কাঁচামরিচ, পটল, শাক', amount: 1850, created_at: `${d(3)}T10:30:00Z` },
      { id: 'bz-3', mess_id: mess1.id, month_key: curMonth, expense_date: d(6), shopper_id: uMember3.id, shopper_name: uMember3.full_name, category: 'দৈনিক বাজার', items_description: 'ব্রয়লার মুরগি ৪ কেজি, ডিম ২ হালি, টমেটো, আদা-রসুন', amount: 1620, created_at: `${d(6)}T11:20:00Z` },
      { id: 'bz-4', mess_id: mess1.id, month_key: curMonth, expense_date: d(10), shopper_id: uMember4.id, shopper_name: uMember4.full_name, category: 'স্পেশাল ফিস্ট', items_description: 'গরুর মাংস ৩ কেজি, পোলাও চাল ৩ কেজি, দই ও মসলা', amount: 3150, created_at: `${d(10)}T09:45:00Z` },
      { id: 'bz-5', mess_id: mess1.id, month_key: curMonth, expense_date: d(Math.min(14, maxDay)), shopper_id: uMember5.id, shopper_name: uMember5.full_name, category: 'মসলা ও মুদি', items_description: 'লবণ, হলুদ, মরিচ গুঁড়া, তেল ২ লিটার, ডিম ৩ হালি, সবজি', amount: 1980, created_at: `${d(Math.min(14, maxDay))}T12:15:00Z` },
    ],
    deposits: [
      { id: 'dp-1', mess_id: mess1.id, user_id: uManager.id, month_key: curMonth, deposit_date: d(2), deposit_type: 'meal', payment_method: 'নগদ', amount: 3000, note: '১ম কিস্তি' },
      { id: 'dp-2', mess_id: mess1.id, user_id: uMember2.id, month_key: curMonth, deposit_date: d(2), deposit_type: 'meal', payment_method: 'বিকাশ', amount: 3000, note: 'বিকাশে জমা' },
      { id: 'dp-3', mess_id: mess1.id, user_id: uMember3.id, month_key: curMonth, deposit_date: d(3), deposit_type: 'meal', payment_method: 'নগদ', amount: 2500, note: 'মিল বাবদ' },
      { id: 'dp-4', mess_id: mess1.id, user_id: uMember4.id, month_key: curMonth, deposit_date: d(4), deposit_type: 'meal', payment_method: 'নগদ (MFS)', amount: 2800, note: '' },
      { id: 'dp-5', mess_id: mess1.id, user_id: uMember5.id, month_key: curMonth, deposit_date: d(4), deposit_type: 'meal', payment_method: 'নগদ', amount: 2000, note: 'বাকি টাকা পরে দেবে' },
      { id: 'dp-6', mess_id: mess1.id, user_id: uManager.id, month_key: curMonth, deposit_date: d(5), deposit_type: 'fixed', payment_method: 'নগদ', amount: 4800, note: 'ভাড়া ও বিল' },
      { id: 'dp-7', mess_id: mess1.id, user_id: uMember2.id, month_key: curMonth, deposit_date: d(5), deposit_type: 'fixed', payment_method: 'বিকাশ', amount: 4800, note: 'ভাড়া ও বিল' },
      { id: 'dp-8', mess_id: mess1.id, user_id: uMember3.id, month_key: curMonth, deposit_date: d(6), deposit_type: 'fixed', payment_method: 'নগদ', amount: 4500, note: 'ভাড়া ও বিল' },
      { id: 'dp-9', mess_id: mess1.id, user_id: uMember4.id, month_key: curMonth, deposit_date: d(6), deposit_type: 'fixed', payment_method: 'নগদ', amount: 4000, note: 'আংশিক জমা' },
      { id: 'dp-10', mess_id: mess1.id, user_id: uMember5.id, month_key: curMonth, deposit_date: d(7), deposit_type: 'fixed', payment_method: 'ব্যাংক', amount: 5800, note: 'ভাড়া ও বিল' },
    ],
    fixed_expenses: [
      { id: 'fx-6', mess_id: mess1.id, month_key: curMonth, category: 'বিদ্যুৎ বিল', title: 'ডেসকো প্রিপেইড মিটার রিচার্জ', amount: 2250, split_type: 'equal', target_user_id: null, expense_date: d(6), note: 'সবার মাঝে সমান ভাগ' },
      { id: 'fx-7', mess_id: mess1.id, month_key: curMonth, category: 'গ্যাস বিল', title: 'লাইন গ্যাস বিল (২ চুলা)', amount: 1080, split_type: 'equal', target_user_id: null, expense_date: d(6), note: '' },
      { id: 'fx-8', mess_id: mess1.id, month_key: curMonth, category: 'ওয়াইফাই বিল', title: 'ব্রডব্যান্ড ২০ Mbps', amount: 1000, split_type: 'equal', target_user_id: null, expense_date: d(5), note: '' },
      { id: 'fx-10', mess_id: mess1.id, month_key: curMonth, category: 'ময়লা ও সার্ভিস', title: 'ময়লা ও পানির ফিল্টার সার্ভিস', amount: 450, split_type: 'equal', target_user_id: null, expense_date: d(7), note: '' },
    ],
    notifications: [
      {
        id: 'nt-1',
        mess_id: mess1.id,
        category: 'money',
        title: 'জরুরি: আগামী ২৫ তারিখের মধ্যে বকেয়া টাকা পরিশোধ করুন',
        message: 'সকল সদস্যকে অনুরোধ করা যাচ্ছে আগামী ২৫ তারিখের মধ্যে মিল ও ইউটিলিটি বিলের বকেয়া টাকা পরিশোধ করে হিসাব ক্লোজ করতে সাহায্য করবেন।',
        priority: 'urgent',
        is_pinned: true,
        is_system: false,
        created_by: uManager.id,
        created_at: `${today}T07:30:00Z`,
      },
      {
        id: 'nt-2',
        mess_id: mess1.id,
        category: 'general',
        title: `ম্যানেজার নির্ধারণ (${nextMonth})`,
        message: `তানভীর আহমেদ-কে ${nextMonth} মাসের ম্যানেজার হিসেবে নির্ধারণ করেছেন রফিকুল ইসলাম।`,
        priority: 'important',
        is_pinned: true,
        is_system: true,
        created_by: uManager.id,
        created_at: `${today}T08:00:00Z`,
      },
      {
        id: 'nt-3',
        mess_id: mess1.id,
        category: 'meals',
        title: 'মিল বন্ধ রাখার নিয়ম',
        message: 'মিল বন্ধ রাখতে অন্তত ১ দিন আগে অনুরোধ পাঠাতে হবে এবং কোন বেলা থেকে চালু হবে তা উল্লেখ করতে হবে।',
        priority: 'normal',
        is_pinned: false,
        is_system: false,
        created_by: uManager.id,
        created_at: `${d(2)}T15:00:00Z`,
      },
      {
        id: 'nt-4',
        mess_id: mess1.id,
        category: 'bazar',
        title: 'দৈনিক বাজার — ৳1,850',
        message: 'তানভীর আহমেদ বাজার করেছেন: রুই মাছ ৩ কেজি, আলু, পেঁয়াজ, কাঁচামরিচ, পটল, শাক।',
        priority: 'normal',
        is_pinned: false,
        is_system: true,
        created_by: uManager.id,
        created_at: `${d(3)}T10:30:00Z`,
      },
      {
        id: 'nt-5',
        mess_id: mess1.id,
        category: 'members',
        title: 'নতুন সদস্যের যোগদানের অনুরোধ',
        message: 'ফারহান সাদিক মেসে যোগ দিতে চান। সদস্য ট্যাব থেকে অ্যাপ্রুভ করুন।',
        priority: 'important',
        is_pinned: false,
        is_system: true,
        created_by: uPending.id,
        created_at: `${today}T09:15:00Z`,
      },
    ],
    notification_reads: [],
  };
}

function ensureDemoDb() {
  const raw = localStorage.getItem(DEMO_STORAGE_KEY);
  if (!raw) {
    const init = buildInitialDemoDb();
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(init));
    return init;
  }
  try {
    return JSON.parse(raw);
  } catch {
    const init = buildInitialDemoDb();
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(init));
    return init;
  }
}

function saveDemoDb(db) {
  localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(db));
}

function getDemoCurrentUser(db) {
  if (demoRole === 'admin') {
    return {
      id: 'demo-super-admin',
      email: 'admin@messmanager.app',
      full_name: 'সুপার অ্যাডমিন',
      avatar_url: '',
      phone: '01700-000000',
      blood_group: '',
      home_district: 'ঢাকা',
      emergency_contact: '',
    };
  }
  if (demoRole === 'member') return db.profiles[1]; // তানভীর আহমেদ
  return db.profiles[0]; // রফিকুল ইসলাম (manager)
}

function makeId(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

// ============================================================================
// UNIFIED API LAYER
// ============================================================================

export async function fetchSessionContext() {
  if (demoActive) {
    const db = ensureDemoDb();
    const user = getDemoCurrentUser(db);
    return {
      user: { id: user.id, email: user.email },
      profile: user,
      isSuperAdmin: demoRole === 'admin',
    };
  }

  const sb = await getSupabase();
  if (!sb) return null;

  const { data: { session }, error } = await sb.auth.getSession();
  if (error || !session?.user) return null;

  const authUser = session.user;

  // Ensure profile exists & load it
  let { data: profile } = await sb
    .from('profiles')
    .select('*')
    .eq('id', authUser.id)
    .maybeSingle();

  if (!profile) {
    const newProf = {
      id: authUser.id,
      email: (authUser.email || '').toLowerCase(),
      full_name:
        authUser.user_metadata?.full_name ||
        authUser.user_metadata?.name ||
        (authUser.email || 'Member').split('@')[0],
      avatar_url:
        authUser.user_metadata?.avatar_url ||
        authUser.user_metadata?.picture ||
        '',
    };
    const { data: inserted } = await sb
      .from('profiles')
      .upsert(newProf)
      .select()
      .single();
    profile = inserted || newProf;
  }

  const { data: adminRow } = await sb
    .from('super_admins')
    .select('email')
    .eq('email', (authUser.email || '').toLowerCase())
    .maybeSingle();

  return {
    user: authUser,
    profile,
    isSuperAdmin: Boolean(adminRow),
  };
}

export async function updateMyProfile(updates) {
  if (demoActive) {
    const db = ensureDemoDb();
    const user = getDemoCurrentUser(db);
    Object.assign(user, updates);
    saveDemoDb(db);
    return user;
  }
  const sb = await getSupabase();
  const { data: { user } } = await sb.auth.getUser();
  const { data, error } = await sb
    .from('profiles')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', user.id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function fetchMyMesses(userId) {
  if (demoActive) {
    const db = ensureDemoDb();
    const myMemberships = db.mess_members.filter((m) => m.user_id === userId);
    const messMap = new Map(db.messes.map((ms) => [ms.id, ms]));
    return myMemberships
      .map((mm) => ({
        membership: mm,
        mess: messMap.get(mm.mess_id),
      }))
      .filter((x) => x.mess);
  }

  const sb = await getSupabase();
  const { data, error } = await sb
    .from('mess_members')
    .select('*, mess:messes(*)')
    .eq('user_id', userId)
    .order('joined_at', { ascending: false });
  if (error) throw error;

  return (data || [])
    .filter((row) => row.mess)
    .map((row) => {
      const { mess, ...membership } = row;
      return { membership, mess };
    });
}

export async function registerMess({
  name,
  address,
  contactPhone,
  totalSeats,
  totalHouseRent = 0,
  hasKhala = false,
  khalaMonthlyBill = 0,
  description,
}) {
  if (demoActive) {
    const db = ensureDemoDb();
    const user = getDemoCurrentUser(db);
    const code = 'MS-' + Math.random().toString(36).toUpperCase().slice(2, 8);
    const mess = {
      id: makeId('mess'),
      name: name.trim(),
      address: address.trim(),
      contact_phone: contactPhone.trim(),
      total_seats: Number(totalSeats) || 10,
      total_house_rent: Number(totalHouseRent) || 0,
      has_khala: Boolean(hasKhala),
      khala_monthly_bill: hasKhala ? (Number(khalaMonthlyBill) || 0) : 0,
      description: description.trim(),
      join_code: code,
      status: 'pending',
      admin_note: '',
      created_by: user.id,
      created_at: new Date().toISOString(),
    };
    db.messes.unshift(mess);
    db.mess_members.push({
      id: makeId('dm'),
      mess_id: mess.id,
      user_id: user.id,
      status: 'active',
      room_no: 'ম্যানেজার',
      seat_rent: 0,
      joined_at: new Date().toISOString(),
    });
    saveDemoDb(db);
    return mess;
  }

  const sb = await getSupabase();
  const { data, error } = await sb.rpc('register_mess', {
    p_name: name,
    p_address: address,
    p_contact_phone: contactPhone,
    p_total_seats: Number(totalSeats) || 10,
    p_description: description || '',
    p_total_house_rent: Number(totalHouseRent) || 0,
    p_has_khala: Boolean(hasKhala),
    p_khala_monthly_bill: hasKhala ? (Number(khalaMonthlyBill) || 0) : 0,
  });
  if (error) throw error;
  return data;
}

export async function fetchActiveMessesDirectory(userId) {
  if (demoActive) {
    const db = ensureDemoDb();
    const profMap = new Map(db.profiles.map((p) => [p.id, p]));
    const curMonth = getCurrentDhakaMonth();
    return db.messes
      .filter((m) => m.status === 'active')
      .map((m) => {
        const occupied = db.mess_members.filter(
          (mm) => mm.mess_id === m.id && mm.status === 'active'
        ).length;
        const mgrId = resolveEffectiveManagerId(
          db.monthly_managers.filter((x) => x.mess_id === m.id),
          m,
          curMonth
        );
        const myRow = db.mess_members.find(
          (mm) => mm.mess_id === m.id && mm.user_id === userId
        );
        return {
          id: m.id,
          name: m.name,
          address: m.address,
          contact_phone: m.contact_phone,
          description: m.description,
          total_seats: m.total_seats,
          total_house_rent: Number(m.total_house_rent) || 0,
          occupied_seats: occupied,
          available_seats: Math.max(m.total_seats - occupied, 0),
          manager_name: profMap.get(mgrId)?.full_name || 'ম্যানেজার',
          my_membership_status: myRow?.status || null,
          created_at: m.created_at,
        };
      })
      .sort((a, b) => b.available_seats - a.available_seats);
  }

  const sb = await getSupabase();
  const { data, error } = await sb.rpc('list_active_messes_directory');
  if (error) throw error;
  return data || [];
}

export async function requestJoinMessById({ messId, roomNo, phone }) {
  if (demoActive) {
    const db = ensureDemoDb();
    const user = getDemoCurrentUser(db);
    const mess = db.messes.find((m) => m.id === messId);
    if (!mess || mess.status !== 'active') throw new Error('এই মেসটি অ্যাক্টিভ নয়।');
    const existing = db.mess_members.find((m) => m.mess_id === mess.id && m.user_id === user.id);
    if (existing && existing.status === 'active') throw new Error('আপনি ইতোমধ্যেই এই মেসের সদস্য।');
    if (existing && existing.status === 'pending') throw new Error('আপনার যোগদানের অনুরোধ ইতোমধ্যেই পাঠানো হয়েছে।');
    const occupied = db.mess_members.filter((m) => m.mess_id === mess.id && m.status === 'active').length;
    if (occupied >= mess.total_seats) {
      throw new Error(`দুঃখিত! "${mess.name}"-এ কোনো সিট খালি নেই (সব ${mess.total_seats} টি সিট পূর্ণ)।`);
    }
    if (existing) {
      existing.status = 'pending';
      existing.room_no = roomNo || '';
    } else {
      db.mess_members.push({
        id: makeId('dm'),
        mess_id: mess.id,
        user_id: user.id,
        status: 'pending',
        room_no: roomNo || '',
        seat_rent: 0,
        joined_at: new Date().toISOString(),
      });
    }
    saveDemoDb(db);
    return { mess_id: mess.id, mess_name: mess.name, status: 'pending' };
  }

  const sb = await getSupabase();
  const { data, error } = await sb.rpc('request_join_mess_by_id', {
    p_mess_id: messId,
    p_room_no: roomNo || '',
    p_phone: phone || '',
  });
  if (error) throw error;
  return data;
}

export async function requestJoinMess({ joinCode, roomNo, phone }) {
  if (demoActive) {
    const db = ensureDemoDb();
    const mess = db.messes.find((m) => m.join_code.toUpperCase() === joinCode.trim().toUpperCase());
    if (!mess) throw new Error('এই ইনভাইট কোডে কোনো মেস পাওয়া যায়নি।');
    return requestJoinMessById({ messId: mess.id, roomNo, phone });
  }

  const sb = await getSupabase();
  const { data, error } = await sb.rpc('request_join_mess', {
    p_join_code: joinCode,
    p_room_no: roomNo || '',
    p_phone: phone || '',
  });
  if (error) throw error;
  return data;
}

export async function updateMessInfo(messId, updates) {
  if (demoActive) {
    const db = ensureDemoDb();
    const mess = db.messes.find((m) => m.id === messId);
    if (mess) Object.assign(mess, updates);
    saveDemoDb(db);
    return mess;
  }
  const sb = await getSupabase();
  const { data, error } = await sb
    .from('messes')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', messId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

// --- SUPER ADMIN ---

export async function adminFetchAllExitRequests() {
  if (demoActive) {
    const db = ensureDemoDb();
    const profMap = new Map(db.profiles.map((p) => [p.id, p]));
    const messMap = new Map(db.messes.map((m) => [m.id, m]));
    return (db.member_exit_requests || []).map((r) => ({
      ...r,
      mess: messMap.get(r.mess_id) || null,
      target_mess: r.target_mess_id ? messMap.get(r.target_mess_id) || null : null,
      member_profile: profMap.get(r.user_id) || null,
    }));
  }

  const sb = await getSupabase();
  const { data, error } = await sb
    .from('member_exit_requests')
    .select(
      '*, mess:messes!member_exit_requests_mess_id_fkey(id, name), target_mess:messes!member_exit_requests_target_mess_id_fkey(id, name), member_profile:profiles!member_exit_requests_user_id_fkey(id, full_name, email, phone)'
    )
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw error;
  return data || [];
}

export async function adminFetchAllMesses() {
  if (demoActive) {
    const db = ensureDemoDb();
    const profMap = new Map(db.profiles.map((p) => [p.id, p]));
    return db.messes.map((m) => ({
      ...m,
      creator: profMap.get(m.created_by) || null,
      memberCount: db.mess_members.filter((mm) => mm.mess_id === m.id && mm.status === 'active').length,
    }));
  }

  const sb = await getSupabase();
  const { data, error } = await sb
    .from('messes')
    .select('*, creator:profiles!messes_created_by_fkey(full_name, email, phone), mess_members(id, status)')
    .order('created_at', { ascending: false });
  if (error) throw error;

  return (data || []).map((m) => ({
    ...m,
    memberCount: (m.mess_members || []).filter((x) => x.status === 'active').length,
  }));
}

export async function adminReviewMess(messId, decision, note = '') {
  if (demoActive) {
    const db = ensureDemoDb();
    const mess = db.messes.find((m) => m.id === messId);
    if (!mess) throw new Error('মেস পাওয়া যায়নি।');
    mess.status = decision;
    mess.admin_note = note;
    if (decision === 'active') {
      const curMonth = getCurrentDhakaMonth();
      const exists = db.monthly_managers.find((x) => x.mess_id === messId && x.month_key === curMonth);
      if (!exists) {
        db.monthly_managers.push({
          id: makeId('mm'),
          mess_id: messId,
          month_key: curMonth,
          manager_user_id: mess.created_by,
          assigned_by: 'admin',
          assigned_at: new Date().toISOString(),
          note: 'প্রাথমিক ম্যানেজার',
        });
      }
      db.notifications.unshift({
        id: makeId('nt'),
        mess_id: messId,
        title: 'অভিনন্দন! আপনার মেস অ্যাক্টিভ হয়েছে',
        message: `${mess.name} সফলভাবে অ্যাপ্রুভ হয়েছে।`,
        priority: 'important',
        is_pinned: true,
        is_system: true,
        created_at: new Date().toISOString(),
      });
    }
    saveDemoDb(db);
    return mess;
  }

  const sb = await getSupabase();
  const { data, error } = await sb.rpc('admin_review_mess', {
    p_mess_id: messId,
    p_decision: decision,
    p_note: note,
  });
  if (error) throw error;
  return data;
}

// --- MESS BUNDLE (Members, Managers, Month Accounting, Notices) ---

export async function fetchMessWorkspaceData(messId, monthKey, userId) {
  if (demoActive) {
    const db = ensureDemoDb();
    const profMap = new Map(db.profiles.map((p) => [p.id, p]));
    const mess = db.messes.find((m) => m.id === messId);
    const members = db.mess_members
      .filter((m) => m.mess_id === messId)
      .map((m) => ({ ...m, profile: profMap.get(m.user_id) || {} }));
    const monthlyManagers = db.monthly_managers
      .filter((m) => m.mess_id === messId)
      .map((m) => ({
        ...m,
        manager: profMap.get(m.manager_user_id) || {},
        assigner: profMap.get(m.assigned_by) || {},
      }))
      .sort((a, b) => b.month_key.localeCompare(a.month_key));

    const meals = db.meals.filter((m) => m.mess_id === messId && m.month_key === monthKey);
    const bazar = db.bazar_expenses
      .filter((b) => b.mess_id === messId && b.month_key === monthKey)
      .sort((a, b) => b.expense_date.localeCompare(a.expense_date));
    const deposits = db.deposits
      .filter((d) => d.mess_id === messId && d.month_key === monthKey)
      .sort((a, b) => b.deposit_date.localeCompare(a.deposit_date));
    const fixedExpenses = db.fixed_expenses
      .filter((f) => f.mess_id === messId && f.month_key === monthKey)
      .sort((a, b) => b.expense_date.localeCompare(a.expense_date));

    const readSet = new Set(
      db.notification_reads.filter((r) => r.user_id === userId).map((r) => r.notification_id)
    );
    const notifications = db.notifications
      .filter((n) => n.mess_id === messId)
      .map((n) => ({
        ...n,
        author: profMap.get(n.created_by) || null,
        isRead: readSet.has(n.id),
      }))
      .sort((a, b) => Number(b.is_pinned) - Number(a.is_pinned) || b.created_at.localeCompare(a.created_at));

    const curMonth = getCurrentDhakaMonth();
    const today = getTodayDhakaDate();
    const tomorrow = addDays(today, 1);
    const liveMeals = db.meals.filter(
      (m) => m.mess_id === messId && (m.meal_date === today || m.meal_date === tomorrow)
    );
    const upcomingMealOffs = db.meals
      .filter((m) => m.mess_id === messId && m.is_member_off && m.meal_date >= today)
      .sort((a, b) => a.meal_date.localeCompare(b.meal_date));
    const mealOffRequests = (db.meal_off_requests || [])
      .filter((r) => r.mess_id === messId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
    const mealSubmissions = (db.meal_submissions || [])
      .filter((s) => s.mess_id === messId && (s.month_key === monthKey || s.status === 'pending'))
      .sort((a, b) => b.meal_date.localeCompare(a.meal_date));
    const messMap = new Map(db.messes.map((ms) => [ms.id, ms]));
    const exitRequests = (db.member_exit_requests || [])
      .filter((r) => r.mess_id === messId)
      .map((r) => ({ ...r, target_mess: r.target_mess_id ? messMap.get(r.target_mess_id) || null : null }))
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
    const currentManagerId = resolveEffectiveManagerId(monthlyManagers, mess, curMonth, members);
    const selectedMonthManagerId = resolveEffectiveManagerId(monthlyManagers, mess, monthKey, members);

    return {
      mess,
      members,
      monthlyManagers,
      currentManagerId,
      selectedMonthManagerId,
      meals,
      liveMeals,
      upcomingMealOffs,
      mealOffRequests,
      mealSubmissions,
      exitRequests,
      bazar,
      deposits,
      fixedExpenses,
      notifications,
    };
  }

  const sb = await getSupabase();
  const today = getTodayDhakaDate();
  const tomorrow = addDays(today, 1);
  const [
    messRes,
    membersRes,
    managersRes,
    mealsRes,
    liveMealsRes,
    upcomingOffsRes,
    offReqsRes,
    mealSubsRes,
    exitReqsRes,
    bazarRes,
    depositsRes,
    fixedRes,
    noticesRes,
    readsRes,
  ] = await Promise.all([
    sb.from('messes').select('*').eq('id', messId).single(),
    sb.from('mess_members').select('*, profile:profiles(*)').eq('mess_id', messId).order('joined_at', { ascending: true }),
    sb.from('monthly_managers').select('*, manager:profiles!monthly_managers_manager_user_id_fkey(id, full_name, email, avatar_url), assigner:profiles!monthly_managers_assigned_by_fkey(id, full_name)').eq('mess_id', messId).order('month_key', { ascending: false }),
    sb.from('meals').select('*').eq('mess_id', messId).eq('month_key', monthKey),
    sb.from('meals').select('*').eq('mess_id', messId).in('meal_date', [today, tomorrow]),
    sb.from('meals').select('*').eq('mess_id', messId).eq('is_member_off', true).gte('meal_date', today).order('meal_date', { ascending: true }),
    sb.from('meal_off_requests').select('*').eq('mess_id', messId).order('created_at', { ascending: false }).limit(50),
    sb.from('meal_submissions').select('*').eq('mess_id', messId).or(`month_key.eq.${monthKey},status.eq.pending`).order('meal_date', { ascending: false }).order('created_at', { ascending: false }).limit(120),
    sb.from('member_exit_requests').select('*, target_mess:messes!member_exit_requests_target_mess_id_fkey(id, name)').eq('mess_id', messId).order('created_at', { ascending: false }).limit(50),
    sb.from('bazar_expenses').select('*').eq('mess_id', messId).eq('month_key', monthKey).order('expense_date', { ascending: false }).order('created_at', { ascending: false }),
    sb.from('deposits').select('*').eq('mess_id', messId).eq('month_key', monthKey).order('deposit_date', { ascending: false }).order('created_at', { ascending: false }),
    sb.from('fixed_expenses').select('*').eq('mess_id', messId).eq('month_key', monthKey).order('expense_date', { ascending: false }).order('created_at', { ascending: false }),
    sb.from('notifications').select('*, author:profiles!notifications_created_by_fkey(full_name)').eq('mess_id', messId).order('is_pinned', { ascending: false }).order('created_at', { ascending: false }).limit(60),
    sb.from('notification_reads').select('notification_id').eq('user_id', userId),
  ]);

  const firstErr = [messRes, membersRes, managersRes, mealsRes, liveMealsRes, upcomingOffsRes, offReqsRes, mealSubsRes, exitReqsRes, bazarRes, depositsRes, fixedRes, noticesRes, readsRes].find((r) => r.error)?.error;
  if (firstErr) throw firstErr;

  const readSet = new Set((readsRes.data || []).map((r) => r.notification_id));
  const notifications = (noticesRes.data || []).map((n) => ({
    ...n,
    isRead: readSet.has(n.id),
  }));

  const curMonth = getCurrentDhakaMonth();
  const monthlyManagers = managersRes.data || [];
  const members = membersRes.data || [];
  const mess = messRes.data;

  return {
    mess,
    members,
    monthlyManagers,
    currentManagerId: resolveEffectiveManagerId(monthlyManagers, mess, curMonth, members),
    selectedMonthManagerId: resolveEffectiveManagerId(monthlyManagers, mess, monthKey, members),
    meals: mealsRes.data || [],
    liveMeals: liveMealsRes.data || [],
    upcomingMealOffs: upcomingOffsRes.data || [],
    mealOffRequests: offReqsRes.data || [],
    mealSubmissions: mealSubsRes.data || [],
    exitRequests: exitReqsRes.data || [],
    bazar: bazarRes.data || [],
    deposits: depositsRes.data || [],
    fixedExpenses: fixedRes.data || [],
    notifications,
  };
}

// --- MEALS ---

export async function saveDailyMealsBatch(messId, monthKey, mealDate, entries, actorId) {
  if (demoActive) {
    const db = ensureDemoDb();
    for (const item of entries) {
      const idx = db.meals.findIndex(
        (m) => m.mess_id === messId && m.user_id === item.user_id && m.meal_date === mealDate
      );
      const record = {
        id: idx >= 0 ? db.meals[idx].id : makeId('meal'),
        mess_id: messId,
        user_id: item.user_id,
        meal_date: mealDate,
        month_key: monthKey,
        breakfast: Number(item.breakfast) || 0,
        lunch: Number(item.lunch) || 0,
        dinner: Number(item.dinner) || 0,
        guest_meal: Number(item.guest_meal) || 0,
        note: item.note || '',
        updated_by: actorId,
        updated_at: new Date().toISOString(),
      };
      if (idx >= 0) db.meals[idx] = record;
      else db.meals.push(record);
    }
    saveDemoDb(db);
    return true;
  }

  const sb = await getSupabase();
  const payload = entries.map((item) => ({
    mess_id: messId,
    user_id: item.user_id,
    meal_date: mealDate,
    month_key: monthKey,
    breakfast: Number(item.breakfast) || 0,
    lunch: Number(item.lunch) || 0,
    dinner: Number(item.dinner) || 0,
    guest_meal: Number(item.guest_meal) || 0,
    note: item.note || '',
    updated_by: actorId,
    updated_at: new Date().toISOString(),
  }));

  const { error } = await sb
    .from('meals')
    .upsert(payload, { onConflict: 'mess_id,user_id,meal_date' });
  if (error) throw error;
  return true;
}

export async function memberReopenMeals(messId, dates = []) {
  const today = getTodayDhakaDate();
  const cleanDates = [...new Set(dates)].filter((d) => d && d > today).sort();
  if (!cleanDates.length) {
    throw new Error('চালু করার জন্য অন্তত একটি আগামী তারিখ টিক দিন (চলমান দিন পরিবর্তন করা যাবে না)।');
  }

  if (demoActive) {
    const db = ensureDemoDb();
    const user = getDemoCurrentUser(db);
    for (const dt of cleanDates) {
      const idx = db.meals.findIndex((m) => m.mess_id === messId && m.user_id === user.id && m.meal_date === dt);
      if (idx >= 0) {
        const cur = db.meals[idx];
        cur.is_member_off = false;
        cur.off_breakfast = false;
        cur.off_lunch = false;
        cur.off_dinner = false;
        cur.off_reason = '';
        cur.note = '';
        if (!cur.breakfast && !cur.lunch && !cur.dinner && !cur.guest_meal) {
          db.meals.splice(idx, 1);
        }
      }
    }
    db.notifications.unshift({
      id: makeId('nt'),
      mess_id: messId,
      title: 'মিল পুনরায় চালু হয়েছে',
      message: `${user.full_name} ${cleanDates.length === 1 ? cleanDates[0] : `${cleanDates[0]} থেকে ${cleanDates[cleanDates.length - 1]}`} তারিখের বন্ধ থাকা মিল পুনরায় চালু করেছেন।`,
      priority: 'normal',
      is_pinned: false,
      is_system: true,
      created_by: user.id,
      created_at: new Date().toISOString(),
    });
    saveDemoDb(db);
    return { reopened_days: cleanDates.length };
  }

  const sb = await getSupabase();
  const { data, error } = await sb.rpc('member_reopen_meals', {
    p_mess_id: messId,
    p_dates: cleanDates,
  });
  if (error) throw error;
  return data;
}

// --- MEAL-OFF REQUESTS (Member requests days + resume slot -> Manager approves) ---

export async function memberSubmitMealOffRequest({
  messId,
  startDate,
  endDate,
  startSlot = 'breakfast',
  resumeDate = null,
  resumeSlot = 'breakfast',
  reason = '',
}) {
  const today = getTodayDhakaDate();
  if (!startDate || startDate <= today) {
    throw new Error('চলমান দিন বা অতীতের তারিখের মিল বন্ধের অনুরোধ করা যাবে না। অন্তত ১ দিন আগে জানাতে হবে।');
  }
  const end = endDate || startDate;
  const resumeDt = resumeDate || addDays(end, 1);

  if (demoActive) {
    const db = ensureDemoDb();
    const user = getDemoCurrentUser(db);
    db.meal_off_requests = db.meal_off_requests || [];
    const req = {
      id: makeId('moff'),
      mess_id: messId,
      user_id: user.id,
      start_date: startDate,
      end_date: end,
      start_slot: startSlot,
      resume_date: resumeDt,
      resume_slot: resumeSlot,
      reason: reason.trim(),
      status: 'pending',
      manager_note: '',
      created_at: new Date().toISOString(),
    };
    db.meal_off_requests.unshift(req);
    saveDemoDb(db);
    return req;
  }

  const sb = await getSupabase();
  const { data, error } = await sb.rpc('member_submit_meal_off_request', {
    p_mess_id: messId,
    p_start_date: startDate,
    p_end_date: end,
    p_start_slot: startSlot,
    p_resume_date: resumeDt,
    p_resume_slot: resumeSlot,
    p_reason: reason.trim(),
  });
  if (error) throw error;
  return data;
}

export async function managerReviewMealOffRequest(requestId, approve, managerNote = '') {
  if (demoActive) {
    const db = ensureDemoDb();
    db.meal_off_requests = db.meal_off_requests || [];
    const req = db.meal_off_requests.find((r) => r.id === requestId);
    if (!req) throw new Error('অনুরোধটি পাওয়া যায়নি।');
    req.status = approve ? 'approved' : 'rejected';
    req.manager_note = managerNote.trim();
    if (approve) {
      let dt = req.start_date;
      while (dt <= req.resume_date) {
        let ob = true, ol = true, od = true;
        if (dt === req.start_date) {
          if (req.start_slot === 'lunch') ob = false;
          if (req.start_slot === 'dinner') { ob = false; ol = false; }
        }
        if (dt === req.resume_date) {
          if (req.resume_slot === 'breakfast') { ob = false; ol = false; od = false; }
          else if (req.resume_slot === 'lunch') { ol = false; od = false; }
          else if (req.resume_slot === 'dinner') { od = false; }
        }
        if (ob || ol || od) {
          const idx = db.meals.findIndex((m) => m.mess_id === req.mess_id && m.user_id === req.user_id && m.meal_date === dt);
          const rec = {
            id: idx >= 0 ? db.meals[idx].id : makeId('meal'),
            mess_id: req.mess_id,
            user_id: req.user_id,
            meal_date: dt,
            month_key: dt.slice(0, 7),
            breakfast: 0, lunch: 0, dinner: 0, guest_meal: 0,
            is_member_off: true, off_breakfast: ob, off_lunch: ol, off_dinner: od,
            off_reason: req.reason,
            note: `মিল বন্ধ${req.reason ? ': ' + req.reason : ''}`,
          };
          if (idx >= 0) db.meals[idx] = rec;
          else db.meals.push(rec);
        }
        dt = addDays(dt, 1);
      }
    }
    saveDemoDb(db);
    return req;
  }

  const sb = await getSupabase();
  const { data, error } = await sb.rpc('manager_review_meal_off_request', {
    p_request_id: requestId,
    p_approve: Boolean(approve),
    p_manager_note: managerNote.trim(),
  });
  if (error) throw error;
  return data;
}

export async function memberCancelMealOffRequest(requestId) {
  if (demoActive) {
    const db = ensureDemoDb();
    const req = (db.meal_off_requests || []).find((r) => r.id === requestId);
    if (req && req.status === 'pending') req.status = 'cancelled';
    saveDemoDb(db);
    return;
  }
  const sb = await getSupabase();
  const { error } = await sb.rpc('member_cancel_meal_off_request', { p_request_id: requestId });
  if (error) throw error;
}

// --- DAILY MEAL SELF-SUBMISSION (Member submits today's meals -> Manager approves or modifies) ---

export async function memberSubmitDailyMeal({
  messId,
  mealDate,
  breakfast = 0,
  lunch = 0,
  dinner = 0,
  guestMeal = 0,
  note = '',
}) {
  const today = getTodayDhakaDate();
  if (!mealDate || mealDate > today) {
    throw new Error('ভবিষ্যতের তারিখের খাওয়া মিল আগে থেকে জমা দেওয়া যাবে না।');
  }

  if (demoActive) {
    const db = ensureDemoDb();
    const user = getDemoCurrentUser(db);
    db.meal_submissions = db.meal_submissions || [];
    const idx = db.meal_submissions.findIndex(
      (s) => s.mess_id === messId && s.user_id === user.id && s.meal_date === mealDate
    );
    const row = {
      id: idx >= 0 ? db.meal_submissions[idx].id : makeId('msub'),
      mess_id: messId,
      user_id: user.id,
      meal_date: mealDate,
      month_key: mealDate.slice(0, 7),
      breakfast: Number(breakfast) || 0,
      lunch: Number(lunch) || 0,
      dinner: Number(dinner) || 0,
      guest_meal: Number(guestMeal) || 0,
      note: note.trim(),
      status: 'pending',
      manager_note: '',
      created_at: new Date().toISOString(),
    };
    if (idx >= 0) db.meal_submissions[idx] = row;
    else db.meal_submissions.unshift(row);
    saveDemoDb(db);
    return row;
  }

  const sb = await getSupabase();
  const { data, error } = await sb.rpc('member_submit_daily_meal', {
    p_mess_id: messId,
    p_meal_date: mealDate,
    p_breakfast: Number(breakfast) || 0,
    p_lunch: Number(lunch) || 0,
    p_dinner: Number(dinner) || 0,
    p_guest_meal: Number(guestMeal) || 0,
    p_note: note.trim(),
  });
  if (error) throw error;
  return data;
}

export async function managerReviewMealSubmission({
  submissionId,
  decision = 'approve',
  breakfast,
  lunch,
  dinner,
  guestMeal,
  managerNote = '',
}) {
  if (demoActive) {
    const db = ensureDemoDb();
    db.meal_submissions = db.meal_submissions || [];
    const sub = db.meal_submissions.find((s) => s.id === submissionId);
    if (!sub) throw new Error('সাবমিশন পাওয়া যায়নি।');
    if (decision === 'approve') {
      const b = Number(breakfast ?? sub.breakfast) || 0;
      const l = Number(lunch ?? sub.lunch) || 0;
      const d = Number(dinner ?? sub.dinner) || 0;
      const g = Number(guestMeal ?? sub.guest_meal) || 0;
      const changed = b !== sub.breakfast || l !== sub.lunch || d !== sub.dinner || g !== sub.guest_meal;
      sub.status = changed ? 'modified' : 'approved';
      sub.approved_breakfast = b;
      sub.approved_lunch = l;
      sub.approved_dinner = d;
      sub.approved_guest = g;
      sub.manager_note = managerNote.trim();
      const idx = db.meals.findIndex((m) => m.mess_id === sub.mess_id && m.user_id === sub.user_id && m.meal_date === sub.meal_date);
      const rec = {
        id: idx >= 0 ? db.meals[idx].id : makeId('meal'),
        mess_id: sub.mess_id,
        user_id: sub.user_id,
        meal_date: sub.meal_date,
        month_key: sub.month_key,
        breakfast: b, lunch: l, dinner: d, guest_meal: g,
        is_member_off: false, off_breakfast: false, off_lunch: false, off_dinner: false,
        note: managerNote.trim() || sub.note,
      };
      if (idx >= 0) db.meals[idx] = rec;
      else db.meals.push(rec);
    } else {
      sub.status = 'rejected';
      sub.manager_note = managerNote.trim();
    }
    saveDemoDb(db);
    return sub;
  }

  const sb = await getSupabase();
  const { data, error } = await sb.rpc('manager_review_meal_submission', {
    p_submission_id: submissionId,
    p_decision: decision,
    p_breakfast: breakfast !== undefined ? Number(breakfast) : null,
    p_lunch: lunch !== undefined ? Number(lunch) : null,
    p_dinner: dinner !== undefined ? Number(dinner) : null,
    p_guest_meal: guestMeal !== undefined ? Number(guestMeal) : null,
    p_manager_note: managerNote.trim(),
  });
  if (error) throw error;
  return data;
}

// --- BAZAR ---

export async function addBazarExpense(payload) {
  if (demoActive) {
    const db = ensureDemoDb();
    const row = { id: makeId('bz'), ...payload, created_at: new Date().toISOString() };
    db.bazar_expenses.unshift(row);
    saveDemoDb(db);
    return row;
  }
  const sb = await getSupabase();
  const { data, error } = await sb.from('bazar_expenses').insert(payload).select().single();
  if (error) throw error;
  return data;
}

export async function deleteBazarExpense(id) {
  if (demoActive) {
    const db = ensureDemoDb();
    db.bazar_expenses = db.bazar_expenses.filter((x) => x.id !== id);
    saveDemoDb(db);
    return;
  }
  const sb = await getSupabase();
  const { error } = await sb.from('bazar_expenses').delete().eq('id', id);
  if (error) throw error;
}

// --- DEPOSITS ---

export async function addDeposit(payload) {
  if (demoActive) {
    const db = ensureDemoDb();
    const row = { id: makeId('dp'), ...payload, created_at: new Date().toISOString() };
    db.deposits.unshift(row);
    saveDemoDb(db);
    return row;
  }
  const sb = await getSupabase();
  const { data, error } = await sb.from('deposits').insert(payload).select().single();
  if (error) throw error;
  return data;
}

export async function deleteDeposit(id) {
  if (demoActive) {
    const db = ensureDemoDb();
    db.deposits = db.deposits.filter((x) => x.id !== id);
    saveDemoDb(db);
    return;
  }
  const sb = await getSupabase();
  const { error } = await sb.from('deposits').delete().eq('id', id);
  if (error) throw error;
}

// --- FIXED EXPENSES ---

export async function addFixedExpense(payload) {
  if (demoActive) {
    const db = ensureDemoDb();
    const row = { id: makeId('fx'), ...payload, created_at: new Date().toISOString() };
    db.fixed_expenses.unshift(row);
    saveDemoDb(db);
    return row;
  }
  const sb = await getSupabase();
  const { data, error } = await sb.from('fixed_expenses').insert(payload).select().single();
  if (error) throw error;
  return data;
}

export async function deleteFixedExpense(id) {
  if (demoActive) {
    const db = ensureDemoDb();
    db.fixed_expenses = db.fixed_expenses.filter((x) => x.id !== id);
    saveDemoDb(db);
    return;
  }
  const sb = await getSupabase();
  const { error } = await sb.from('fixed_expenses').delete().eq('id', id);
  if (error) throw error;
}

// --- MEMBERS ---

export async function reviewMemberJoinRequest(memberRowId, approve) {
  if (demoActive) {
    const db = ensureDemoDb();
    const idx = db.mess_members.findIndex((m) => m.id === memberRowId);
    if (idx >= 0) {
      if (approve) db.mess_members[idx].status = 'active';
      else db.mess_members.splice(idx, 1);
    }
    saveDemoDb(db);
    return;
  }
  const sb = await getSupabase();
  const { error } = await sb.rpc('review_join_request', {
    p_member_row_id: memberRowId,
    p_approve: Boolean(approve),
  });
  if (error) throw error;
}

export async function managerAddMember({
  messId,
  fullName,
  phone = '',
  roomNo = '',
  seatRent = 0,
  email = '',
  bloodGroup = '',
  homeDistrict = '',
  emergencyContact = '',
}) {
  if (demoActive) {
    const db = ensureDemoDb();
    const mess = db.messes.find((m) => m.id === messId);
    if (!mess) throw new Error('মেস পাওয়া যায়নি।');
    const occupied = db.mess_members.filter((m) => m.mess_id === messId && m.status === 'active').length;
    if (occupied >= mess.total_seats) {
      throw new Error(`মেসের সব সিট পূর্ণ হয়ে গেছে (মোট সিট: ${mess.total_seats})।`);
    }
    const uid = makeId('demo-manual');
    db.profiles.push({
      id: uid,
      is_manual: true,
      email: email.trim().toLowerCase(),
      full_name: fullName.trim(),
      avatar_url: '',
      phone: phone.trim(),
      blood_group: bloodGroup.trim(),
      home_district: homeDistrict.trim(),
      emergency_contact: emergencyContact.trim(),
    });
    const mem = {
      id: makeId('dm'),
      mess_id: messId,
      user_id: uid,
      status: 'active',
      room_no: roomNo.trim(),
      seat_rent: Number(seatRent) || 0,
      joined_at: new Date().toISOString(),
    };
    db.mess_members.push(mem);
    saveDemoDb(db);
    return { member_row_id: mem.id, user_id: uid };
  }

  const sb = await getSupabase();
  const { data, error } = await sb.rpc('manager_add_member', {
    p_mess_id: messId,
    p_full_name: fullName,
    p_phone: phone,
    p_room_no: roomNo,
    p_seat_rent: Number(seatRent) || 0,
    p_email: email,
    p_blood_group: bloodGroup,
    p_home_district: homeDistrict,
    p_emergency_contact: emergencyContact,
  });
  if (error) throw error;
  return data;
}

export async function updateMessMember(memberRowId, updates) {
  if (demoActive) {
    const db = ensureDemoDb();
    const row = db.mess_members.find((m) => m.id === memberRowId);
    if (row) {
      if (updates.status === 'active' && row.status !== 'active') {
        const mess = db.messes.find((x) => x.id === row.mess_id);
        const occ = db.mess_members.filter((x) => x.mess_id === row.mess_id && x.status === 'active').length;
        if (mess && occ >= mess.total_seats) throw new Error('মেসের সব সিট পূর্ণ হয়ে গেছে।');
      }
      row.room_no = updates.room_no ?? row.room_no;
      row.seat_rent = updates.seat_rent ?? row.seat_rent;
      row.status = updates.status ?? row.status;
      const prof = db.profiles.find((p) => p.id === row.user_id);
      if (prof?.is_manual) {
        if (updates.full_name) prof.full_name = updates.full_name;
        if (updates.phone !== undefined) prof.phone = updates.phone;
        if (updates.email !== undefined) prof.email = updates.email;
        if (updates.blood_group !== undefined) prof.blood_group = updates.blood_group;
        if (updates.home_district !== undefined) prof.home_district = updates.home_district;
        if (updates.emergency_contact !== undefined) prof.emergency_contact = updates.emergency_contact;
      }
    }
    saveDemoDb(db);
    return;
  }
  const sb = await getSupabase();
  const { error } = await sb.rpc('manager_update_member', {
    p_member_row_id: memberRowId,
    p_room_no: updates.room_no ?? '',
    p_seat_rent: Number(updates.seat_rent) || 0,
    p_status: updates.status ?? 'active',
    p_full_name: updates.full_name ?? null,
    p_phone: updates.phone ?? null,
    p_email: updates.email ?? null,
    p_blood_group: updates.blood_group ?? null,
    p_home_district: updates.home_district ?? null,
    p_emergency_contact: updates.emergency_contact ?? null,
  });
  if (error) throw error;
}

// --- MEMBER REMOVAL / EXIT / MESS TRANSFER APPROVAL FLOWS ---

export async function managerRequestRemoveMember(memberRowId, reason = '') {
  if (demoActive) {
    const db = ensureDemoDb();
    const curUser = getDemoCurrentUser(db);
    const m = db.mess_members.find((x) => x.id === memberRowId);
    if (!m) throw new Error('সদস্য পাওয়া যায়নি।');
    db.member_exit_requests = db.member_exit_requests || [];
    const req = {
      id: makeId('exr'),
      mess_id: m.mess_id,
      member_row_id: m.id,
      user_id: m.user_id,
      request_type: 'manager_remove',
      target_mess_id: null,
      reason: reason.trim(),
      status: 'pending_admin',
      requested_by: curUser.id,
      manager_note: '',
      admin_note: '',
      created_at: new Date().toISOString(),
    };
    db.member_exit_requests.unshift(req);
    saveDemoDb(db);
    return req;
  }
  const sb = await getSupabase();
  const { data, error } = await sb.rpc('manager_request_remove_member', {
    p_member_row_id: memberRowId,
    p_reason: reason.trim(),
  });
  if (error) throw error;
  return data;
}

export async function memberRequestExitOrTransfer({ messId, requestType, targetMessId = null, reason = '' }) {
  if (demoActive) {
    const db = ensureDemoDb();
    const curUser = getDemoCurrentUser(db);
    const m = db.mess_members.find((x) => x.mess_id === messId && x.user_id === curUser.id && x.status === 'active');
    if (!m) throw new Error('আপনি এই মেসের সক্রিয় সদস্য নন।');
    db.member_exit_requests = db.member_exit_requests || [];
    const req = {
      id: makeId('exr'),
      mess_id: messId,
      member_row_id: m.id,
      user_id: curUser.id,
      request_type: requestType,
      target_mess_id: requestType === 'mess_transfer' ? targetMessId : null,
      reason: reason.trim(),
      status: 'pending_manager',
      requested_by: curUser.id,
      manager_note: '',
      admin_note: '',
      created_at: new Date().toISOString(),
    };
    db.member_exit_requests.unshift(req);
    saveDemoDb(db);
    return req;
  }
  const sb = await getSupabase();
  const { data, error } = await sb.rpc('member_request_exit_or_transfer', {
    p_mess_id: messId,
    p_request_type: requestType,
    p_target_mess_id: requestType === 'mess_transfer' ? targetMessId : null,
    p_reason: reason.trim(),
  });
  if (error) throw error;
  return data;
}

export async function managerReviewExitRequest(requestId, approve, note = '') {
  if (demoActive) {
    const db = ensureDemoDb();
    const req = (db.member_exit_requests || []).find((r) => r.id === requestId);
    if (!req) throw new Error('অনুরোধটি পাওয়া যায়নি।');
    req.status = approve ? 'pending_admin' : 'rejected';
    req.manager_note = note.trim();
    saveDemoDb(db);
    return req;
  }
  const sb = await getSupabase();
  const { data, error } = await sb.rpc('manager_review_exit_request', {
    p_request_id: requestId,
    p_approve: Boolean(approve),
    p_note: note.trim(),
  });
  if (error) throw error;
  return data;
}

export async function adminReviewExitRequest(requestId, approve, note = '') {
  if (demoActive) {
    const db = ensureDemoDb();
    const req = (db.member_exit_requests || []).find((r) => r.id === requestId);
    if (!req) throw new Error('অনুরোধটি পাওয়া যায়নি।');
    if (approve) {
      const m = db.mess_members.find((x) => x.id === req.member_row_id);
      if (m) m.status = 'left';
      if (req.request_type === 'mess_transfer' && req.target_mess_id) {
        db.mess_members.push({
          id: makeId('dm'),
          mess_id: req.target_mess_id,
          user_id: req.user_id,
          status: 'pending',
          room_no: '',
          seat_rent: 0,
          joined_at: new Date().toISOString(),
        });
      }
      req.status = 'approved';
    } else {
      req.status = 'rejected';
    }
    req.admin_note = note.trim();
    saveDemoDb(db);
    return req;
  }
  const sb = await getSupabase();
  const { data, error } = await sb.rpc('admin_review_exit_request', {
    p_request_id: requestId,
    p_approve: Boolean(approve),
    p_note: note.trim(),
  });
  if (error) throw error;
  return data;
}

export async function cancelExitRequest(requestId) {
  if (demoActive) {
    const db = ensureDemoDb();
    const req = (db.member_exit_requests || []).find((r) => r.id === requestId);
    if (req) req.status = 'cancelled';
    saveDemoDb(db);
    return;
  }
  const sb = await getSupabase();
  const { error } = await sb.rpc('cancel_exit_request', { p_request_id: requestId });
  if (error) throw error;
}

// --- MONTHLY MANAGER ASSIGNMENT ---

export async function assignMonthlyManager(messId, targetMonth, newManagerId, note = '') {
  if (demoActive) {
    const db = ensureDemoDb();
    const curUser = getDemoCurrentUser(db);
    const idx = db.monthly_managers.findIndex(
      (x) => x.mess_id === messId && x.month_key === targetMonth
    );
    const row = {
      id: idx >= 0 ? db.monthly_managers[idx].id : makeId('mm'),
      mess_id: messId,
      month_key: targetMonth,
      manager_user_id: newManagerId,
      assigned_by: curUser.id,
      assigned_at: new Date().toISOString(),
      note,
    };
    if (idx >= 0) db.monthly_managers[idx] = row;
    else db.monthly_managers.push(row);

    const newMgr = db.profiles.find((p) => p.id === newManagerId);
    db.notifications.unshift({
      id: makeId('nt'),
      mess_id: messId,
      title: `ম্যানেজার নির্ধারণ (${targetMonth})`,
      message: `${newMgr?.full_name || 'সদস্য'}-কে ${targetMonth} মাসের ম্যানেজার হিসেবে নির্ধারণ করেছেন ${curUser.full_name}।`,
      priority: 'important',
      is_pinned: true,
      is_system: true,
      created_by: curUser.id,
      created_at: new Date().toISOString(),
    });
    saveDemoDb(db);
    return row;
  }

  const sb = await getSupabase();
  const { data, error } = await sb.rpc('assign_monthly_manager', {
    p_mess_id: messId,
    p_target_month: targetMonth,
    p_new_manager_id: newManagerId,
    p_note: note,
  });
  if (error) throw error;
  return data;
}

// --- NOTIFICATIONS ---

export async function createNotification(payload) {
  const fullPayload = { category: 'general', ...payload };
  if (demoActive) {
    const db = ensureDemoDb();
    const row = {
      id: makeId('nt'),
      ...fullPayload,
      is_system: false,
      created_at: new Date().toISOString(),
    };
    db.notifications.unshift(row);
    saveDemoDb(db);
    return row;
  }
  const sb = await getSupabase();
  const { data, error } = await sb.from('notifications').insert(fullPayload).select().single();
  if (error) throw error;
  return data;
}

export async function deleteNotification(id) {
  if (demoActive) {
    const db = ensureDemoDb();
    db.notifications = db.notifications.filter((n) => n.id !== id);
    saveDemoDb(db);
    return;
  }
  const sb = await getSupabase();
  const { error } = await sb.from('notifications').delete().eq('id', id);
  if (error) throw error;
}

export async function markNotificationsRead(notificationIds, userId) {
  if (!notificationIds.length) return;
  if (demoActive) {
    const db = ensureDemoDb();
    for (const nid of notificationIds) {
      const exists = db.notification_reads.some(
        (r) => r.notification_id === nid && r.user_id === userId
      );
      if (!exists) {
        db.notification_reads.push({
          notification_id: nid,
          user_id: userId,
          read_at: new Date().toISOString(),
        });
      }
    }
    saveDemoDb(db);
    return;
  }
  const sb = await getSupabase();
  const rows = notificationIds.map((nid) => ({ notification_id: nid, user_id: userId }));
  const { error } = await sb
    .from('notification_reads')
    .upsert(rows, { onConflict: 'notification_id,user_id', ignoreDuplicates: true });
  if (error) throw error;
}
