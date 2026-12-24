# 🏠 মেস ম্যানেজার (Mess Manager)

বাংলাদেশের ছাত্রাবাস ও ব্যাচেলর মেসের সম্পূর্ণ হিসাব-নিকাশ, দৈনিক মিল, বাজার, টাকা জমা, বাসা ভাড়া ও ইউটিলিটি বিল, মাসিক ম্যানেজার রোটেশন এবং জরুরি নোটিফিকেশন পরিচালনার জন্য আধুনিক ওয়েব অ্যাপ।

- **ফ্রন্টএন্ড হোস্টিং:** GitHub Pages (ফ্রি, কোনো Build tool ছাড়াই সরাসরি রান করে)
- **ডেটাবেজ ও অথেন্টিকেশন:** Supabase (PostgreSQL + Row Level Security + Google OAuth Login)

---

## ✨ প্রধান ফিচারসমূহ

1. **Google দিয়ে ১ ক্লিকে লগইন** — কোনো পাসওয়ার্ড মনে রাখার দরকার নেই।
2. **মেস রেজিস্ট্রেশন ও সুপার অ্যাডমিন অ্যাপ্রুভাল** — নতুন মেস রেজিস্ট্রেশন করলে সুপার অ্যাডমিন অ্যাপ্রুভ করলেই কেবল মেস অ্যাক্টিভ হবে।
3. **স্বয়ংক্রিয় মাসিক ম্যানেজার রোটেশন** — বর্তমান ম্যানেজার আগে থেকেই পরবর্তী মাসের ম্যানেজার অ্যাসাইন করে রাখতে পারবেন। নতুন মাস শুরু হলেই নির্ধারিত সদস্য স্বয়ংক্রিয়ভাবে ম্যানেজার হয়ে যাবেন এবং তিনি আবার তার পরবর্তী মাসের ম্যানেজার অ্যাসাইন করতে পারবেন।
4. **পার্ট বাই পার্ট হিসাব-নিকাশ:**
   - 🍛 দৈনিক মিল হিসাব (সকাল, দুপুর, রাত, গেস্ট মিল ও পুরো মাসের মিল শীট)
   - 🛒 বাজার ও খাবার খরচ (ক্যাটাগরি ও বাজারকারীর তালিকা)
   - 💵 টাকা জমা (মিল জমা ও ভাড়া/বিল জমা আলাদাভাবে)
   - 🏠 বাসা ভাড়া ও ইউটিলিটি বিল (বিদ্যুৎ, গ্যাস, পানি, ওয়াইফাই, বুয়া, ময়লা — সমান ভাগ ও আলাদা সিট ভাড়া)
   - 📑 মাসিক চূড়ান্ত হিসাব শীট (CSV/Excel ডাউনলোড ও প্রিন্ট/PDF সাপোর্ট)
5. **স্বচ্ছ সদস্য তালিকা ও গুরুত্বপূর্ণ নোটিফিকেশন বোর্ড** — সবাই সবার তথ্য, হিসাব ও জরুরি নোটিফিকেশন দেখতে পারবে।

---

## ⚙️ সেটআপ গাইড (ধাপে ধাপে)

### ধাপ ১: Supabase প্রজেক্ট তৈরি ও API Key সংগ্রহ
1. [supabase.com](https://supabase.com)-এ লগইন করে **New Project** তৈরি করুন।
2. প্রজেক্ট তৈরি হলে বাম পাশের মেনু থেকে **Project Settings → API** (অথবা **Data API / API Keys**)-এ যান।
3. এখান থেকে দুটি তথ্য কপি করুন:
   - **Project URL** (যেমন: `https://xyzcompany.supabase.co`)
   - **anon / public key** (বা Publishable Key)
4. [js/config.js](./js/config.js) ফাইলে `SUPABASE_URL` এবং `SUPABASE_ANON_KEY`-এ বসিয়ে দিন।

### ধাপ ২: ডেটাবেজ টেবিল ও নিরাপত্তা (RLS) চালু করা
1. [supabase/schema.sql](./supabase/schema.sql) ফাইলটি খুলুন।
2. একদম নিচের লাইনে `'your-admin-email@gmail.com'`-এর জায়গায় আপনার নিজের Gmail অ্যাড্রেস দিন (যেটা দিয়ে আপনি Super Admin হয়ে নতুন মেস অ্যাপ্রুভ করবেন)।
3. পুরো SQL কোডটি কপি করে Supabase Dashboard → **SQL Editor → New Query**-তে পেস্ট করে **Run** করুন।

### ধাপ ৩: Google Login (OAuth) চালু করা
1. [Google Cloud Console](https://console.cloud.google.com/)-এ গিয়ে একটি প্রজেক্ট সিলেক্ট/তৈরি করুন।
2. **APIs & Services → OAuth consent screen** সেটআপ করুন (External)।
3. **APIs & Services → Credentials → Create Credentials → OAuth client ID → Web application** তৈরি করুন।
4. **Authorized redirect URIs**-এ Supabase-এর Callback URL দিন:
   ```
   https://<আপনার-PROJECT-ID>.supabase.co/auth/v1/callback
   ```
5. এখান থেকে পাওয়া **Client ID** এবং **Client Secret** কপি করে Supabase Dashboard → **Authentication → Providers → Google**-এ Enable করে পেস্ট করে Save করুন।
6. Supabase Dashboard → **Authentication → URL Configuration**-এ আপনার GitHub Pages লিংক (যেমন: `https://<username>.github.io/<repo-name>/`) **Site URL** এবং **Redirect URLs**-এ যোগ করুন।

### ধাপ ৪: GitHub Pages-এ পাবলিশ করা
1. GitHub-এ একটি নতুন Public Repository তৈরি করুন।
2. এই ফোল্ডারের সব ফাইল রিপোজিটরিতে আপলোড (push/upload) করুন।
3. Repository-এর **Settings → Pages → Build and deployment → Source: Deploy from a branch** নির্বাচন করে `main` ব্রাঞ্চ ও `/ (root)` সিলেক্ট করে Save করুন।
4. ১-২ মিনিটের মধ্যে আপনার ওয়েব অ্যাপ লাইভ হয়ে যাবে!
