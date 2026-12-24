/**
 * মেস হিসাব-নিকাশ ক্যালকুলেশন ইঞ্জিন (Pure Accounting Functions)
 * ----------------------------------------------------------------------------
 * ১. মিল হিসাব: মোট বাজার ÷ মোট মিল = মিল রেট
 * ২. সদস্যের মিল খরচ = সদস্যের মোট মিল × মিল রেট
 * ৩. সদস্যের ফিক্সড বিল = (সবার সমান ভাগ বিল ÷ সক্রিয় সদস্য সংখ্যা) + ব্যক্তিগত বিল (যেমন নিজস্ব সিট ভাড়া)
 * ৪. চূড়ান্ত ব্যালেন্স = (মিল জমা − মিল খরচ) + (বিল জমা − ফিক্সড বিল)
 *    ধনাত্মক (+) মানে সদস্য ফেরত পাবে, ঋণাত্মক (-) মানে সদস্যের বকেয়া দিতে হবে।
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
  const bazarByUser = new Map(); // userId -> { count, amount }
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

  // 3. Deposits aggregation
  let totalMealDeposits = 0;
  let totalFixedDeposits = 0;
  const mealDepByUser = new Map();
  const fixedDepByUser = new Map();

  for (const d of deposits) {
    const amt = Number(d.amount) || 0;
    if (d.deposit_type === 'fixed') {
      totalFixedDeposits += amt;
      fixedDepByUser.set(d.user_id, (fixedDepByUser.get(d.user_id) || 0) + amt);
    } else {
      totalMealDeposits += amt;
      mealDepByUser.set(d.user_id, (mealDepByUser.get(d.user_id) || 0) + amt);
    }
  }

  // 4. Fixed / Utility expenses aggregation
  let totalFixedEqual = 0;
  let totalFixedIndividual = 0;
  const fixedIndivByUser = new Map();
  const fixedByCategory = new Map();

  for (const f of fixedExpenses) {
    const amt = Number(f.amount) || 0;
    fixedByCategory.set(f.category, (fixedByCategory.get(f.category) || 0) + amt);
    if (f.split_type === 'individual' && f.target_user_id) {
      totalFixedIndividual += amt;
      fixedIndivByUser.set(f.target_user_id, (fixedIndivByUser.get(f.target_user_id) || 0) + amt);
    } else {
      totalFixedEqual += amt;
    }
  }

  // Automatic Total House Rent equal split among active members
  // (Applied automatically when mess.total_house_rent > 0 and no manual 'বাসা ভাড়া' override exists for this month)
  const totalHouseRent = Number(mess?.total_house_rent) || 0;
  const hasExplicitRentInMonth = fixedExpenses.some((f) => f.category === 'বাসা ভাড়া');
  const autoHouseRentApplied = totalHouseRent > 0 && !hasExplicitRentInMonth;
  if (autoHouseRentApplied) {
    totalFixedEqual += totalHouseRent;
    fixedByCategory.set('বাসা ভাড়া (অটো ভাগ)', totalHouseRent);
  }

  const splitMemberCount = Math.max(activeMembers.length, 1);
  const autoHouseRentPerMember = totalHouseRent > 0 && activeMembers.length > 0 ? totalHouseRent / activeMembers.length : 0;
  const equalSharePerActive = activeMembers.length > 0 ? totalFixedEqual / splitMemberCount : 0;
  const totalFixedAll = totalFixedEqual + totalFixedIndividual;

  // 5. Per-member statement
  const memberRows = accountingMembers.map((member) => {
    const uid = member.user_id;
    const isActive = member.status === 'active';
    const userMeals = mealsByUser.get(uid) || 0;
    const mealCost = userMeals * mealRate;
    const mealDeposit = mealDepByUser.get(uid) || 0;
    const mealBalance = mealDeposit - mealCost;

    const fixedEqualShare = isActive ? equalSharePerActive : 0;
    const fixedIndividualShare = fixedIndivByUser.get(uid) || 0;
    const totalFixedShare = fixedEqualShare + fixedIndividualShare;
    const fixedDeposit = fixedDepByUser.get(uid) || 0;
    const fixedBalance = fixedDeposit - totalFixedShare;

    const totalCost = mealCost + totalFixedShare;
    const totalDeposit = mealDeposit + fixedDeposit;
    const netBalance = mealBalance + fixedBalance;
    const bazarInfo = bazarByUser.get(uid) || { count: 0, amount: 0 };

    return {
      member,
      userId: uid,
      name: member.profile?.full_name || 'সদস্য',
      email: member.profile?.email || '',
      avatarUrl: member.profile?.avatar_url || '',
      phone: member.profile?.phone || '',
      roomNo: member.room_no || '',
      seatRent: Number(member.seat_rent) || 0,
      status: member.status,
      mealsCount: userMeals,
      mealCost,
      mealDeposit,
      mealBalance,
      fixedEqualShare,
      fixedIndividualShare,
      totalFixedShare,
      fixedDeposit,
      fixedBalance,
      totalCost,
      totalDeposit,
      netBalance,
      bazarTrips: bazarInfo.count,
      bazarSpent: bazarInfo.amount,
    };
  });

  const totalDeposits = totalMealDeposits + totalFixedDeposits;
  const totalAllExpenses = totalBazar + totalFixedAll;

  return {
    activeMemberCount: activeMembers.length,
    totalMeals,
    totalBazar,
    mealRate,
    totalMealDeposits,
    totalFixedDeposits,
    totalDeposits,
    mealCashInHand: totalMealDeposits - totalBazar,
    fixedCashInHand: totalFixedDeposits - totalFixedAll,
    totalCashInHand: totalDeposits - totalAllExpenses,
    totalFixedEqual,
    totalFixedIndividual,
    totalFixedAll,
    equalSharePerActive,
    totalHouseRent,
    autoHouseRentApplied,
    autoHouseRentPerMember,
    totalAllExpenses,
    fixedByCategory: Array.from(fixedByCategory.entries()),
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
  // Only fall back to created_by if creator is actually a member of this mess (never a Super Admin)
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
      // No OFF submitted and no manager override yet -> member's meals are running
      breakfastOn += 1;
      lunchOn += 1;
      dinnerOn += 1;
      continue;
    }

    guestTotal += Number(rec.guest_meal) || 0;
    const managerSaved = !rec.is_member_off;
    if (managerSaved) hasManagerEntry = true;

    // Breakfast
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

    // Lunch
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

    // Dinner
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
