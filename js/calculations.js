/**
 * মেস হিসাব-নিকাশ ক্যালকুলেশন ইঞ্জিন (Pure Accounting Functions)
 * ----------------------------------------------------------------------------
 * দুইটি স্পষ্ট ও আলাদা অংশ:
 *
 * অংশ ১ — 🏠 বাসা ভাড়া:
 *   - মোট বাসা ভাড়া (mess.total_house_rent) ÷ সক্রিয় সদস্য সংখ্যা = জনপ্রতি বাসা ভাড়া
 *   - জমা: "বাসা ভাড়া" খাতের জমা (deposit_type = 'fixed')
 *   - বাসা ভাড়া ব্যালেন্স = বাসা ভাড়া জমা − জনপ্রতি বাসা ভাড়া
 *
 * অংশ ২ — 🧾 ম্যানেজার হিসাব (খাবার/বাজার + বিদ্যুৎ/গ্যাস/ইউটিলিটি + ঐচ্ছিক খালার খরচ):
 *   - মিল রেট = মোট বাজার ÷ মোট মিল
 *   - মিল খরচ = সদস্যের মোট মিল × মিল রেট
 *   - ইউটিলিটি খরচ = বিদ্যুৎ, গ্যাস, পানি, ওয়াইফাই, ময়লা, অন্যান্য (সবার সমান ভাগ)
 *   - খালার খরচ = শুধুমাত্র mess.has_khala === true হলেই যুক্ত হবে; খালা না থাকলে ৳০!
 *   - জমা: "ম্যানেজারকে জমা" খাতের জমা (deposit_type = 'meal')
 *   - ম্যানেজার ব্যালেন্স = ম্যানেজারকে জমা − (মিল খরচ + ইউটিলিটি ও খালার শেয়ার)
 *
 * সর্বমোট চূড়ান্ত ব্যালেন্স = বাসা ভাড়া ব্যালেন্স + ম্যানেজার ব্যালেন্স
 */

export function computeMonthlyAccounting({ mess = null, members = [], meals = [], bazar = [], deposits = [], fixedExpenses = [] }) {
  const activeMembers = members.filter((m) => m.status === 'active');

  // Include anyone who has financial/meal records this month even if they left mid-month
  const activeIds = new Set(activeMembers.map((m) => m.user_id));
  const extraIds = new Set();
  for (const row of meals) if (!activeIds.has(row.user_id)) extraIds.add(row.user_id);
  for (const row of deposits) if (!activeIds.has(row.user_id)) extraIds.add(row.user_id);
  for (const row of fixedExpenses) {
    if (row.split_type === 'individual' && row.target_user_id && !activeIds.has(row.target_user_id)) {
      extraIds.add(row.target_user_id);
    }
  }

  const accountingMembers = [
    ...activeMembers,
    ...members.filter((m) => extraIds.has(m.user_id)),
  ];

  // 1. Meals aggregation
  const mealsByUser = new Map();
  let totalMeals = 0;
  for (const r of meals) {
    const daySum =
      (Number(r.breakfast) || 0) +
      (Number(r.lunch) || 0) +
      (Number(r.dinner) || 0) +
      (Number(r.guest_meal) || 0);
    totalMeals += daySum;
    mealsByUser.set(r.user_id, (mealsByUser.get(r.user_id) || 0) + daySum);
  }

  // 2. Bazar aggregation
  let totalBazar = 0;
  const bazarByUser = new Map();
  for (const b of bazar) {
    const amt = Number(b.amount) || 0;
    totalBazar += amt;
    if (b.shopper_id) {
      const cur = bazarByUser.get(b.shopper_id) || { count: 0, amount: 0 };
      cur.count += 1;
      cur.amount += amt;
      bazarByUser.set(b.shopper_id, cur);
    }
  }

  const mealRate = totalMeals > 0 ? totalBazar / totalMeals : 0;

  // 3. Deposits aggregation (ONLY 2 categories: 'meal' = ম্যানেজারকে জমা, 'fixed' = বাসা ভাড়া)
  let totalManagerDeposits = 0;
  let totalHouseRentDeposits = 0;
  const managerDepByUser = new Map();
  const rentDepByUser = new Map();

  for (const d of deposits) {
    const amt = Number(d.amount) || 0;
    if (d.deposit_type === 'fixed') {
      totalHouseRentDeposits += amt;
      rentDepByUser.set(d.user_id, (rentDepByUser.get(d.user_id) || 0) + amt);
    } else {
      totalManagerDeposits += amt;
      managerDepByUser.set(d.user_id, (managerDepByUser.get(d.user_id) || 0) + amt);
    }
  }

  // 4. Section 1: House Rent (Single dedicated category -> divided equally among active members)
  const totalHouseRent = Number(mess?.total_house_rent) || 0;
  const activeCount = activeMembers.length;
  const houseRentPerMember = activeCount > 0 ? totalHouseRent / activeCount : 0;

  // 5. Section 2: Utility Expenses + Optional Khala Cost (Manager's Expense section)
  const hasKhala = Boolean(mess?.has_khala);
  const khalaMonthlyBill = hasKhala ? (Number(mess?.khala_monthly_bill) || 0) : 0;

  let totalUtilityEqual = 0;
  let totalUtilityIndividual = 0;
  const utilityIndivByUser = new Map();
  const utilityByCategory = new Map();
  let hasExplicitKhalaEntry = false;

  for (const f of fixedExpenses) {
    // House rent is strictly handled in Section 1 (total_house_rent)
    if (f.category === 'বাসা ভাড়া') continue;
    // Khala cost is strictly excluded when has_khala is false
    if (f.category === 'বুয়া / খালা বিল') {
      if (!hasKhala) continue;
      hasExplicitKhalaEntry = true;
    }

    const amt = Number(f.amount) || 0;
    utilityByCategory.set(f.category, (utilityByCategory.get(f.category) || 0) + amt);
    if (f.split_type === 'individual' && f.target_user_id) {
      totalUtilityIndividual += amt;
      utilityIndivByUser.set(f.target_user_id, (utilityIndivByUser.get(f.target_user_id) || 0) + amt);
    } else {
      totalUtilityEqual += amt;
    }
  }

  // Include mess.khala_monthly_bill automatically if Khala is active & no explicit monthly Khala row exists
  const autoKhalaApplied = hasKhala && khalaMonthlyBill > 0 && !hasExplicitKhalaEntry;
  if (autoKhalaApplied) {
    totalUtilityEqual += khalaMonthlyBill;
    utilityByCategory.set('খালার খরচ (মাসিক)', khalaMonthlyBill);
  }

  const utilityEqualPerActive = activeCount > 0 ? totalUtilityEqual / activeCount : 0;
  const totalUtilityAndKhala = totalUtilityEqual + totalUtilityIndividual;
  const totalManagerExpenses = totalBazar + totalUtilityAndKhala;

  // 6. Per-member statement
  const memberRows = accountingMembers.map((member) => {
    const uid = member.user_id;
    const isActive = member.status === 'active';

    // Part 2: Manager account (Meals + Utilities + Optional Khala)
    const userMeals = mealsByUser.get(uid) || 0;
    const mealCost = userMeals * mealRate;
    const utilityEqualShare = isActive ? utilityEqualPerActive : 0;
    const utilityIndividualShare = utilityIndivByUser.get(uid) || 0;
    const utilityShare = utilityEqualShare + utilityIndividualShare;
    const managerTotalCost = mealCost + utilityShare;
    const managerDeposit = managerDepByUser.get(uid) || 0;
    const managerBalance = managerDeposit - managerTotalCost;

    // Part 1: House Rent
    const houseRentShare = isActive ? houseRentPerMember : 0;
    const houseRentDeposit = rentDepByUser.get(uid) || 0;
    const houseRentBalance = houseRentDeposit - houseRentShare;

    const totalCost = managerTotalCost + houseRentShare;
    const totalDeposit = managerDeposit + houseRentDeposit;
    const netBalance = managerBalance + houseRentBalance;
    const bazarInfo = bazarByUser.get(uid) || { count: 0, amount: 0 };

    return {
      member,
      userId: uid,
      name: member.profile?.full_name || 'সদস্য',
      email: member.profile?.email || '',
      avatarUrl: member.profile?.avatar_url || '',
      phone: member.profile?.phone || '',
      roomNo: member.room_no || '',
      seatRent: houseRentShare,
      status: member.status,
      mealsCount: userMeals,
      mealCost,
      utilityShare,
      managerTotalCost,
      mealDeposit: managerDeposit,
      managerDeposit,
      mealBalance: managerBalance,
      managerBalance,
      houseRentShare,
      totalFixedShare: houseRentShare + utilityShare,
      fixedDeposit: houseRentDeposit,
      houseRentDeposit,
      fixedBalance: houseRentBalance,
      houseRentBalance,
      totalCost,
      totalDeposit,
      netBalance,
      bazarTrips: bazarInfo.count,
      bazarSpent: bazarInfo.amount,
    };
  });

  const totalDeposits = totalManagerDeposits + totalHouseRentDeposits;
  const totalAllExpenses = totalManagerExpenses + totalHouseRent;
  const managerCashInHand = totalManagerDeposits - totalManagerExpenses;
  const houseRentCashInHand = totalHouseRentDeposits - totalHouseRent;

  return {
    activeMemberCount: activeCount,
    totalMeals,
    totalBazar,
    mealRate,
    // House Rent (Part 1)
    totalHouseRent,
    houseRentPerMember,
    autoHouseRentApplied: totalHouseRent > 0,
    autoHouseRentPerMember: houseRentPerMember,
    totalHouseRentDeposits,
    totalFixedDeposits: totalHouseRentDeposits,
    houseRentCashInHand,
    // Manager Account: Bazar + Utilities + Optional Khala (Part 2)
    hasKhala,
    khalaMonthlyBill,
    autoKhalaApplied,
    totalUtilityEqual,
    totalUtilityIndividual,
    totalUtilityAndKhala,
    utilityEqualPerActive,
    totalManagerExpenses,
    totalManagerDeposits,
    totalMealDeposits: totalManagerDeposits,
    managerCashInHand,
    mealCashInHand: managerCashInHand,
    // Totals & Breakdowns
    totalDeposits,
    totalFixedAll: totalUtilityAndKhala,
    equalSharePerActive: utilityEqualPerActive,
    totalAllExpenses,
    totalCashInHand: managerCashInHand + houseRentCashInHand,
    fixedByCategory: Array.from(utilityByCategory.entries()),
    utilityByCategory: Array.from(utilityByCategory.entries()),
    memberRows,
  };
}

/**
 * Determine effective manager for a mess & given month from monthly_managers records.
 */
export function resolveEffectiveManagerId(monthlyManagers = [], mess, targetMonth, members = []) {
  const eligible = monthlyManagers
    .filter((row) => row.month_key <= targetMonth)
    .sort((a, b) => b.month_key.localeCompare(a.month_key));
  if (eligible.length > 0) return eligible[0].manager_user_id;
  if (mess?.created_by && members.some((m) => m.user_id === mess.created_by && m.status === 'active')) {
    return mess.created_by;
  }
  return null;
}

/**
 * Compute live active meal count for a specific day (Today / Tomorrow)
 * so any member can immediately tell the cook (Khala) how many meals
 * are running for Breakfast, Lunch, and Dinner.
 */
export function computeDayMealLiveSummary(members = [], mealsForDate = []) {
  const activeMembers = members.filter((m) => m.status === 'active');
  const recMap = new Map(mealsForDate.map((r) => [r.user_id, r]));

  let breakfastOn = 0;
  let lunchOn = 0;
  let dinnerOn = 0;
  let guestTotal = 0;
  let hasManagerEntry = false;

  const breakfastOffNames = [];
  const lunchOffNames = [];
  const dinnerOffNames = [];

  for (const m of activeMembers) {
    const name = m.profile?.full_name || 'সদস্য';
    const rec = recMap.get(m.user_id);

    if (!rec) {
      breakfastOn += 1;
      lunchOn += 1;
      dinnerOn += 1;
      continue;
    }

    guestTotal += Number(rec.guest_meal) || 0;
    const managerSaved = !rec.is_member_off;
    if (managerSaved) hasManagerEntry = true;

    if (rec.off_breakfast) {
      breakfastOffNames.push(name);
    } else if (managerSaved) {
      const b = Number(rec.breakfast) || 0;
      if (b > 0) breakfastOn += b >= 1 ? b : 1;
      else breakfastOffNames.push(name);
    } else {
      const b = Number(rec.breakfast) || 0;
      breakfastOn += b >= 1 ? b : 1;
    }

    if (rec.off_lunch) {
      lunchOffNames.push(name);
    } else if (managerSaved) {
      const l = Number(rec.lunch) || 0;
      if (l > 0) lunchOn += l;
      else lunchOffNames.push(name);
    } else {
      const l = Number(rec.lunch) || 0;
      lunchOn += l > 0 ? l : 1;
    }

    if (rec.off_dinner) {
      dinnerOffNames.push(name);
    } else if (managerSaved) {
      const d = Number(rec.dinner) || 0;
      if (d > 0) dinnerOn += d;
      else dinnerOffNames.push(name);
    } else {
      const d = Number(rec.dinner) || 0;
      dinnerOn += d > 0 ? d : 1;
    }
  }

  return {
    totalMembers: activeMembers.length,
    breakfastOn,
    breakfastOff: breakfastOffNames.length,
    breakfastOffNames,
    lunchOn,
    lunchOff: lunchOffNames.length,
    lunchOffNames,
    dinnerOn,
    dinnerOff: dinnerOffNames.length,
    dinnerOffNames,
    guestTotal,
    hasManagerEntry,
  };
}
