# Shared database setup (Supabase)

This connects the Order Tracker to one shared SQL database, so 2–5 people see and update the same orders, review records, courier notes and settings. Each person signs in with their own email and password.

Until these steps are done, the app keeps working as before, with data saved on each phone only.

## 1. Create the Supabase project (5 minutes)

1. Go to https://supabase.com, sign up, and click **New project**.
2. Pick a name (for example `sports-samaan`), set a database password (store it safely) and choose the region **Mumbai (ap-south-1)**.
3. Wait until the project is ready.

## 2. Create the tables

1. In the project, open **SQL Editor → New query**.
2. Paste the whole of `supabase/schema.sql` and click **Run**. It should finish with "Success. No rows returned".

This creates the tables `orders`, `review_records`, `courier_checks`, `settings` and the team list `app_members`, and locks every table so only people on the team list can read or change data.

## 3. Turn off public sign-up

Open **Authentication → Sign In / Providers** (called **Providers** in some versions), and switch **Allow new users to sign up** off. Only you will create logins.

## 4. Add each person

For each person (yourself too):

1. **Authentication → Users → Add user → Create new user**. Enter their email and a password, tick **Auto Confirm User**, then create.
2. In **SQL Editor**, add their email to the team list (lower-case):

   ```sql
   insert into public.app_members (email, name) values
     ('owner@example.com', 'Owner'),
     ('staff1@example.com', 'Staff 1');
   ```

A login that is not on the team list cannot see or change anything; the app tells them to ask the owner.

To remove someone: delete their user under **Authentication → Users** and run
`delete from public.app_members where email = 'staff1@example.com';`

## 5. Password reset link

Open **Authentication → URL Configuration** and set **Site URL** to the app's address, for example `https://yourname.github.io/your-repo/`. Add the same address under **Redirect URLs**. Then "Forgot password?" in the app sends a working reset link.

## 6. Connect the app

1. Open **Project Settings → API** (or **Data API**).
2. Copy the **Project URL** and the **anon public** key into `config.js`:

   ```js
   window.APP_CONFIG = {
     SUPABASE_URL: 'https://abcdefghijkl.supabase.co',
     SUPABASE_ANON_KEY: 'eyJhbGciOi...'
   };
   ```

   The anon key is meant to be public; the team list and logins protect the data. Never use the **service_role** key here.
3. Upload all app files to GitHub Pages as usual (including `config.js`, `cloud.js` and the `vendor` folder).

## 7. First sign-in on each phone

1. Open the app. It now shows **Sign in**.
2. Sign in with the email and password from step 4.
3. If the phone has orders from before, the Home tab shows **Move this phone's data to the shared database**. Tap **Upload to shared database**. Orders already uploaded (same Order ID) are skipped, so it is safe if two phones had the same orders.

## How it behaves

- **Live updates:** when someone saves an order or changes a status, the other phones update within a second or two.
- **Who did what:** every order records who created it and who changed it last (`created_by_email`, `updated_by_email`), visible in Supabase **Table Editor**.
- **Offline:** the app opens and shows the last copy it downloaded. New orders and changes need internet; the app says so and nothing is half-saved.
- **Backups:** Supabase keeps the data; you can also export a CSV from the app or download tables from **Table Editor**.
- **Free plan:** enough for this app. Supabase pauses free projects after about a week with no use at all; open the dashboard and click **Restore** if that ever happens.
