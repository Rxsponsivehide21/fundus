# FundusEC

The [dist](./dist/) directory is the editable website, not generated output.
Serve it directly with a static HTTP server for local testing. No npm install,
build, Node runtime or URL rewriting is required. The repository's
[.cpanel.yml](../.cpanel.yml) copies its contents to public_html. For manual
deployment upload only the contents of dist, including assets, not the repository.

- [index.html](./dist/index.html): customer site, dialogs and isolated admin view.
- [styles.css](./dist/styles.css): responsive layout and animations.
- [app.js](./dist/app.js): offers, authentication, role checks and chat.
- [Supabase JS](./dist/assets/supabase.js): official 2.116.0 UMD browser bundle
  ([MIT](./dist/assets/supabase-LICENSE.txt)). Only the public project URL and
  publishable key belong in the browser.

Optional syntax check from this folder: `node --check dist/app.js`.

## Support inbox and admin access

Customer support is a live chat: signed-in customers send and receive messages, and authorized admins manage conversations from the isolated Messages dashboard. Admin permissions are checked server-side against `public.user_roles`; browser storage and hardcoded passwords are not used for authorization.

Before publishing the new website:

1. Run `supabase/migrations/20261005000000_user_roles.sql` in the Supabase SQL Editor.
2. In **Supabase → Authentication → Users**, copy the owner's user UUID and grant access in the SQL Editor:

   ```sql
   insert into public.user_roles (user_id, role)
   values ('YOUR-AUTH-USER-UUID', 'admin')
   on conflict (user_id) do update set role = excluded.role;
   ```

3. Deploy `supabase/functions/server/index.tsx` as the `make-server-3f69e9c8` Edge Function. The function requires the Supabase Auth JWT and checks admin grants for dashboard routes. Supabase's `SUPABASE_SERVICE_ROLE_KEY` must remain a server secret.
4. Set the Supabase Auth site URL and allowed redirect URLs to the published site, then publish the static files as described above.

Publishing the static frontend alone does not deploy the Edge Function or SQL migration; deploy both Supabase changes for chat and the admin dashboard to work securely.
