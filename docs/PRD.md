Product Requirements Document: Justin A Jose Portfolio Website
Version 1.0 | Status: Draft | Date: December 17, 2026

1. Overview
A personal portfolio website for Justin A Jose. Visitors see a single home page with his name, a short description, and three content sections: Projects, Events, and Certifications. All content is stored in a database and managed by Justin through a private admin dashboard. Any add, edit, or delete in the dashboard is reflected on the home page without a code change or redeploy.

The site uses a violet and black palette and a Liquid Glass visual style.

Short description (displayed below the name): "3rd Year PUP-Manila Student Specializing in AI and ML". It is stored as a configurable setting (see Section 6), so it can be edited later from the dashboard.

2. Goals and Non-Goals
Goals
Present Justin's work, events, and certifications in one polished page.
Let Justin manage all content himself through an admin dashboard, with no developer involvement.
Restrict admin access to Justin only.
Deliver a distinctive Liquid Glass look in violet and black that stays readable and accessible.
Non-Goals (v1)
Blog, comments, or messaging.
Multiple admins or role management UI.
Payments or e-commerce.
Multi-language support.
Success Metrics
Justin can publish a new entry (photo and caption) in under 2 minutes.
Changes appear on the home page within 5 seconds of saving (or on next page load).
Home page Largest Contentful Paint under 2.5 s on a typical mobile connection.
Lighthouse Accessibility score of 90 or higher.
3. Users and Roles
Role	Description	Access
Visitor	Anonymous person browsing the site	Home page, login, register
User	Visitor with a registered account	Same as Visitor, plus own account page
Admin	Justin A Jose only	Everything, plus admin dashboard and content management
4. User Stories
Visitor
As a visitor, I see Justin's name at the very top of the home page, so I know whose portfolio this is.
As a visitor, I see his short description right below his name, so I understand what he does.
As a visitor, I can browse Projects, Events, and Certifications, each with a photo and caption.
As a visitor, I can view the site comfortably on phone, tablet, and desktop.
As a visitor, I can create an account and log in.
Admin (Justin)
As the admin, I can log in through a login that no one else can use to reach the dashboard.
As the admin, I can add an entry to Projects, Events, or Certifications by uploading a photo and typing a caption.
As the admin, I can edit an entry's photo, caption, or order.
As the admin, I can delete an entry, after confirming.
As the admin, I can see my changes live on the home page.
As the admin, I can edit my short description.
5. Features and Acceptance Criteria
F1. Home page header
Name "Justin A Jose" is the first visible content at the top of the page, above all other content except an optional minimal nav bar.
Short description appears directly below the name.
Acceptance:
Name renders as the page's <h1>.
Description renders directly under it with no other element in between.
Both are visible without scrolling on a 360 px wide phone and a 1440 px desktop.
Description text comes from the database, not hard-coded.
F2. Home page sections
Three sections in this order: Projects, Events, Certifications.

Each section shows its entries as glass cards, each with a photo and a caption.
Acceptance:
Each card displays exactly one photo and one caption.
Entries are sorted by admin-defined order, then newest first.
A section with no entries shows a friendly empty state, not a blank gap.
Images are lazy-loaded below the fold and have alt text (derived from the caption).
Section anchors (#projects, #events, #certifications) scroll to the section.
F3. User accounts
Visitors can register with email and password, log in, and log out.
Acceptance:
Passwords are hashed (bcrypt or argon2); plain text is never stored or logged.
Email must be unique and validated.
Failed logins show a generic error that does not reveal whether the email exists.
Login attempts are rate limited.
Sessions use secure, HTTP-only cookies.
Registering never grants admin rights.
F4. Admin-only login
Only Justin's account has the admin role.
Acceptance:
The admin account is created by a seed step using environment variables (ADMIN_EMAIL, initial password), not through public registration.
No UI or API lets a user change their own role.
Every /admin page and every write API checks the admin role on the server. A non-admin gets 403, and an anonymous user is redirected to login.
Admin login requires a strong password. Two-factor authentication is recommended (see Open Questions).
Admin sessions expire after inactivity (default 30 minutes).
F5. Admin dashboard (CRUD)
A dashboard with a tab or page for each of Projects, Events, and Certifications, plus Site Settings.
Create: form with photo upload (required), caption (required), optional order.
Read: list of entries with thumbnail, caption, and last updated time.
Update: edit caption, replace photo, change order.
Delete: confirmation dialog, then removal of the entry and its stored image.
Acceptance:
Form validates: photo is JPG, PNG, or WebP, up to 5 MB; caption is 1 to 280 characters.
Uploaded images are resized and compressed on the server to web-friendly sizes.
Success and error messages are shown after every action.
After save, edit, or delete, the home page shows the change on next load (no redeploy). Public pages must not serve stale cached data for longer than 5 seconds, or the cache is invalidated on write.
Deleting an entry removes it from the home page and removes its image file.
All dashboard writes are validated server-side, protected against CSRF, and logged with a timestamp.
F6. Data persistence
All entries, users, and settings are stored in a database; images in object or file storage referenced by URL.
Acceptance: data survives server restarts and redeploys; a backup routine exists (daily recommended).
6. Data Model
User

Field	Type	Notes
id	UUID, PK	
email	string, unique	
password_hash	string	
name	string, optional	
role	enum: user, admin	default user
created_at	timestamp	
Entry (one table for all three sections)

Field	Type	Notes
id	UUID, PK	
section	enum: project, event, certification	indexed
image_url	string	required
caption	string (max 280)	required
sort_order	integer	default 0
created_at	timestamp	
updated_at	timestamp	
created_by	UUID, FK to User	must be admin
SiteSetting (key/value)

Field	Type	Notes
key	string, PK	owner_name, short_description
value	string	
updated_at	timestamp	
AuditLog (optional but recommended)

Field	Type	Notes
id	UUID, PK	
user_id	FK to User	
action	enum: create, update, delete, login	
entry_id	UUID, nullable	
created_at	timestamp	
Relationships: User 1 to many Entry (admin only). Entry fields are intentionally limited to photo and caption, per the requirements.

7. Pages and Routes
Pages
Route	Page	Access
/	Home: name, description, Projects, Events, Certifications	Public
/login	Login for users and admin	Public
/register	Account creation	Public
/account	Basic account page (email, log out)	User, Admin
/admin	Dashboard overview	Admin
/admin/projects	List, add, edit, delete projects	Admin
/admin/events	List, add, edit, delete events	Admin
/admin/certifications	List, add, edit, delete certifications	Admin
/admin/settings	Edit short description	Admin
/404	Not found page	Public
API
Method and path	Purpose	Access
GET /api/entries?section=	List entries for a section	Public
POST /api/entries	Create entry (multipart: image, caption, section)	Admin
PUT /api/entries/:id	Update entry	Admin
DELETE /api/entries/:id	Delete entry	Admin
GET /api/settings	Public settings (name, description)	Public
PUT /api/settings	Update description	Admin
POST /api/auth/register	Create user account	Public
POST /api/auth/login	Log in	Public
POST /api/auth/logout	Log out	Authenticated
8. Design Guidelines
Color palette (Violet and Black)
Token	Value	Use
--bg-black	#07050C	Page background
--bg-surface	#110C1D	Deep sections, dashboard background
--violet-500	#8B5CF6	Primary accent, buttons, links
--violet-400	#A78BFA	Hover, highlights
--violet-700	#5B21B6	Gradients, pressed states
--violet-glow	rgba(139, 92, 246, 0.35)	Glows and blurred background orbs
--text-primary	#F5F3FF	Headings and body
--text-muted	#B8B0D0	Captions, secondary text
--danger	#F43F5E	Delete and error states
These values are proposed defaults and can be adjusted.

Liquid Glass style
Glass cards: translucent fill (rgba(255,255,255,0.06)), backdrop-filter: blur(20px) saturate(160%), 1 px border rgba(255,255,255,0.18), large radius (20 to 28 px).
Depth and light: soft inner top highlight, subtle outer shadow, and a faint violet glow on hover.
Background: near-black with a few large, slow-moving blurred violet orbs behind the glass so the blur has something to refract.
Motion: smooth, short transitions (200 to 400 ms); cards lift slightly on hover; sections fade in on scroll. Respect prefers-reduced-motion.
Imagery: photos fill the top of each card with rounded corners; captions sit on the glass below.
Typography and layout
Name: large display weight (about 56 to 72 px desktop, 36 to 44 px mobile). Description: 18 to 22 px, muted text color.
Body font: a clean sans-serif (for example Inter). Sections have clear headings.
Responsive grid: 1 column on mobile, 2 on tablet, 3 on desktop.
Accessibility and performance
Text contrast of at least 4.5:1 against the glass over the darkest and lightest background areas.
Fallback for browsers without backdrop-filter: solid semi-opaque dark violet panels.
Visible keyboard focus states in --violet-400.
Limit the number of blurred layers per screen and compress images to keep scrolling smooth on mobile.
Dashboard
Uses the same palette and glass cards, with simpler, higher-contrast forms and a red destructive button for delete.

9. Non-Functional Requirements
Security: HTTPS only, server-side authorization, CSRF protection, input validation, upload type and size checks, secrets in environment variables.
Reliability: daily database backup; uploads in durable storage.
Browser support: latest two versions of Chrome, Safari, Firefox, and Edge; mobile Safari and Chrome.
SEO: page title, meta description, and Open Graph image using the name and description.
10. Suggested Tech Stack (assumption, adjustable)
Next.js (React) with TypeScript, Tailwind CSS, PostgreSQL via Prisma, NextAuth or similar for sessions, and S3-compatible storage (or Supabase) for images. Hosting on Vercel plus a managed Postgres.

11. Milestone Plan
#	Milestone	Scope	Exit criteria
M1	Foundation	Repo, framework, database schema, environment config, deployment pipeline	Empty site deploys; migrations run
M2	Design system	Color tokens, Liquid Glass components (card, button, input, nav), background	Style guide page reviewed and approved by Justin
M3	Authentication	Register, login, logout, sessions, admin seed, route protection	F3 and F4 acceptance criteria pass
M4	Admin dashboard	CRUD for the three sections, image upload and processing, settings	F5 acceptance criteria pass
M5	Public home page	Name, description, three sections from the database, empty states, responsiveness	F1 and F2 acceptance criteria pass; changes in dashboard appear on home
M6	Polish and hardening	Animations, accessibility pass, performance, SEO, security review, rate limiting, backups	Lighthouse and success metrics met
M7	Launch	Production data entry, custom domain, final QA	Site live; Justin signs off
Order is sequential, with M2 able to run in parallel with M3. No calendar dates are assigned yet. They depend on build capacity.

12. Open Questions
Should visitor accounts have any purpose in v1 (for example, nothing beyond logging in), or should they unlock something such as comments or a contact form?
Do you want two-factor authentication on the admin login? It is recommended.
Are there any links per entry (GitHub, event page, certificate URL)? Current scope is photo and caption only.
Do you have a preferred tech stack, domain name, or hosting provider?
Are the proposed violet shades acceptable, or do you have exact hex values?
