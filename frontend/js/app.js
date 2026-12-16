const app = document.getElementById('app');
const state = {token:localStorage.getItem('im_token')||'',user:JSON.parse(localStorage.getItem('im_user')||'null'),dashboard:null,jobs:[],applications:[],users:[],messages:[],matches:[],search:''};
const esc = v => String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const list = v => String(v||'').split(',').map(x=>x.trim()).filter(Boolean);
const initials = n => String(n||'IM').split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase();

const api = async (path, opts = {}) => {
    const headers = { ...(opts.headers || {}) };

    if (state.token) {
        headers.Authorization = `Bearer ${state.token}`;
    }

    if (opts.body && !(opts.body instanceof FormData)) {
        headers['Content-Type'] = 'application/json';
    }

    let res;

    try {res = await fetch(
    `https://internmatch-api-z7cw.onrender.com${path}`,
    { ...opts, headers }
);
    } catch (error) {
        throw new Error('Unable to connect to the server. Make sure the FastAPI server is running.');
    }

    const contentType = res.headers.get('content-type') || '';
    let data = {};

    if (contentType.includes('application/json')) {
        data = await res.json().catch(() => ({}));
    } else {
        const responseText = await res.text().catch(() => '');
        data = responseText ? { detail: responseText } : {};
    }

    if (!res.ok) {
        let message = 'Request failed. Please try again.';
        const detail = data.detail;

        if (typeof detail === 'string') {
            message = detail;
        } else if (Array.isArray(detail)) {
            message = detail.map(item => {
                if (typeof item === 'string') return item;
                return item?.msg || item?.message || JSON.stringify(item);
            }).join(', ');
        } else if (detail && typeof detail === 'object') {
            message = detail.message || detail.msg || JSON.stringify(detail);
        } else if (typeof data.message === 'string') {
            message = data.message;
        }

        throw new Error(message);
    }

    return data;
};

const toast = msg => {
    document.querySelector('.toast-message')?.remove();
    const el = document.createElement('div');
    el.className = 'toast-message';
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 3600);
};

const go = path => {
    history.pushState({}, '', path);
    render();
};

window.addEventListener('popstate', render);


const publicHeader = () => `
<nav class="public-nav">
    <a href="/" data-go="/" class="d-flex align-items-center gap-2 text-white">
        <span class="brand-mark">
            <i class="bi bi-mortarboard-fill"></i>
        </span>
        <span class="brand-name">InternMatch <span>AI</span></span>
    </a>

    <div class="public-links">
        <a href="/">Home</a>
        <a href="#features">Features</a>
        <a href="#about">About</a>
        <a href="/login" data-go="/login">Sign In</a>
        <a class="btn btn-primary" href="/register/student"
           data-go="/register/student">
            Get Started <i class="bi bi-arrow-up-right ms-1"></i>
        </a>
    </div>
</nav>`;


function landing() {
    return `
    <div class="landing">
        ${publicHeader()}
        <section class="hero">
            <div>
                <span class="eyebrow">
                    <i class="bi bi-stars"></i> SMART CAREER MATCHING PLATFORM
                </span>
                <h1>Find your fit.<br><span class="gradient-text">Build your future.</span></h1>
                <p>Connect your skills with meaningful internship opportunities. Get AI-assisted recommendations, track applications, and grow your career with a platform built for students and employers.</p>
                <div class="hero-actions">
                    <a class="btn btn-primary btn-lg" href="/register/student" data-go="/register/student">
                        Join as a student <i class="bi bi-arrow-right ms-2"></i>
                    </a>
                    <a class="btn btn-outline-light btn-lg" href="/register/company" data-go="/register/company">
                        I'm a company
                    </a>
                </div>
                <div class="mt-4 muted small">
                    <i class="bi bi-shield-check text-success me-2"></i>
                    Secure accounts · Verified employers · Skill-based matching
                </div>
            </div>
            <div class="hero-art">
                <div class="orbit"><div class="orbit-inner"><i class="bi bi-mortarboard-fill"></i></div></div>
                <div class="float-card one">
                    <i class="bi bi-stars"></i><strong>Smart matches</strong>
                    <div class="small muted">Skills meet opportunity</div>
                </div>
                <div class="float-card two">
                    <i class="bi bi-briefcase-fill"></i><strong>Career growth</strong>
                    <div class="small muted">Track every application</div>
                </div>
                <div class="float-card three">
                    <i class="bi bi-graph-up-arrow"></i><strong>Build your skills</strong>
                    <div class="small muted">Learn with purpose</div>
                </div>
            </div>
        </section>
        <div class="stats-strip">
            <div class="stat-mini"><strong>Skill-based</strong><span>Internship recommendations</span></div>
            <div class="stat-mini"><strong>3 portals</strong><span>Students · Companies · Admin</span></div>
            <div class="stat-mini"><strong>One journey</strong><span>From profile to placement</span></div>
        </div>
    </div>
    <section class="features" id="features">
        <h2>Everything you need to move forward</h2>
        <p>A connected space for students, recruiters, and platform administrators.</p>
        <div class="feature-grid">
            <article class="card-dark feature-card">
                <div class="feature-icon"><i class="bi bi-stars"></i></div>
                <h3>Intelligent matching</h3>
                <p>Rank opportunities using profile skills, internship requirements, and TF-IDF text similarity.</p>
            </article>
            <article class="card-dark feature-card">
                <div class="feature-icon"><i class="bi bi-file-earmark-person"></i></div>
                <h3>Resume insights</h3>
                <p>Extract skills from PDF, DOCX, and TXT resumes, then improve your profile.</p>
            </article>
            <article class="card-dark feature-card">
                <div class="feature-icon"><i class="bi bi-shield-check"></i></div>
                <h3>Verified companies</h3>
                <p>Company accounts are reviewed by an administrator before they can publish internships.</p>
            </article>
        </div>
    </section>


<section class="features" id="about">
    <h2>About InternMatch AI</h2>
    <p>
        InternMatch AI connects students with meaningful internship
        opportunities through intelligent skill-based recommendations.
    </p>

    <div class="feature-grid">
        <article class="card-dark feature-card">
            <div class="feature-icon">
                <i class="bi bi-mortarboard-fill"></i>
            </div>
            <h3>For Students</h3>
            <p>Discover internships, showcase your skills, and track applications.</p>
        </article>

        <article class="card-dark feature-card">
            <div class="feature-icon">
                <i class="bi bi-building"></i>
            </div>
            <h3>For Companies</h3>
            <p>Find suitable candidates and manage your recruitment process.</p>
        </article>

        <article class="card-dark feature-card">
            <div class="feature-icon">
                <i class="bi bi-shield-check"></i>
            </div>
            <h3>For Administrators</h3>
            <p>Verify companies and maintain a trusted internship platform.</p>
        </article>
    </div>
</section>

    <div class="footer-note">© 2026 InternMatch AI · Find your fit. Build your future.</div>`;
}

function authPage(kind) {
    const isLogin = kind === 'login';
    const isCompany = kind === 'company';

    const title = isLogin
        ? 'Welcome back'
        : isCompany
            ? 'Create a company account'
            : 'Create your student account';
return `
    ${publicHeader()}
    <div class="auth-wrap">

        <aside class="auth-aside">



            <div>
                <span class="eyebrow">
                    <i class="bi bi-lightning-charge"></i>
                    YOUR NEXT CHAPTER STARTS HERE
                </span>

                <h1>
                    ${isLogin
                        ? 'Welcome back to your next opportunity.'
                        : 'Start your journey. Make your mark.'}
                </h1>

                <p>
                    ${isLogin
                        ? 'Sign in to continue building your career, managing opportunities, and connecting with the right people.'
                        : 'Create your account to discover opportunities, showcase your skills, and move closer to your career goals.'}
                </p>

                <div class="auth-illustration">
                    <span><i class="bi bi-mortarboard"></i></span>
                    <span><i class="bi bi-briefcase"></i></span>
                    <span><i class="bi bi-stars"></i></span>
                    <span><i class="bi bi-graph-up"></i></span>
                </div>
            </div>

            <div class="muted small">
                © 2026 InternMatch AI. All rights reserved.
            </div>
        </aside>

        <main class="auth-main">

            <form
                class="card-dark auth-form"
                data-form="${isLogin
                    ? 'login'
                    : isCompany
                        ? 'company-register'
                        : 'student-register'}"
            >

                <a href="/" data-go="/" class="d-inline-flex align-items-center gap-2 mb-4 d-lg-none">
                    <span class="brand-mark">
                        <i class="bi bi-mortarboard-fill"></i>
                    </span>
                    <span class="brand-name">InternMatch <span>AI</span></span>
                </a>

                <h2>${title}</h2>

                <p>
                    ${isLogin
                        ? 'Sign in to access your personalized workspace.'
                        : isCompany
                            ? 'Submit your company details for admin verification.'
                            : 'Join the platform and start matching your skills with opportunities.'}
                </p>

                ${isLogin ? `

                    <!-- LOGIN EMAIL -->
                    <div class="mb-3">
                        <label class="form-label">Email address</label>
                        <input
                            class="form-control"
                            type="email"
                            name="email"
                            placeholder="Enter your email"
                            autocomplete="email"
                            required
                        >
                    </div>

                    <!-- LOGIN PASSWORD -->
                    <div class="mb-3">
                        <label class="form-label">Password</label>
                        <input
                            class="form-control"
                            type="password"
                            name="password"
                            placeholder="Enter your password"
                            autocomplete="current-password"
                            required
                        >
                    </div>

                    <!-- ACCOUNT TYPE -->
                    <div class="mb-3">
                        <label class="form-label">Account type</label>
                        <select class="form-select" name="role" required>
                            <option value="student">Student</option>
                            <option value="company">Company</option>
                            <option value="admin">Administrator</option>
                        </select>
                    </div>

                ` : isCompany ? `

                    <!-- COMPANY REGISTRATION -->

                    <div class="mb-3">
                        <label class="form-label">Company name *</label>
                        <input
                            class="form-control"
                            name="companyName"
                            placeholder="Your registered company name"
                            required
                        >
                    </div>

                    <div class="form-grid">

                        <div>
                            <label class="form-label">Contact person *</label>
                            <input
                                class="form-control"
                                name="contactName"
                                required
                            >
                        </div>

                        <div>
                            <label class="form-label">Industry *</label>
                            <input
                                class="form-control"
                                name="industry"
                                placeholder="e.g. Software & IT"
                                required
                            >
                        </div>

                        <div class="full">
                            <label class="form-label">Company email *</label>
                            <input
                                class="form-control"
                                type="email"
                                name="email"
                                required
                            >
                        </div>

                        <div>
                            <label class="form-label">Phone</label>
                            <input
                                class="form-control"
                                name="phone"
                            >
                        </div>

                        <div>
                            <label class="form-label">Website</label>
                            <input
                                class="form-control"
                                name="website"
                                placeholder="https://"
                            >
                        </div>

                        <div>
                            <label class="form-label">Registration number</label>
                            <input
                                class="form-control"
                                name="registrationNumber"
                            >
                        </div>

                        <div>
                            <label class="form-label">Office address</label>
                            <input
                                class="form-control"
                                name="address"
                            >
                        </div>

                        <div class="full">
                            <label class="form-label">Company description</label>
                            <textarea
                                class="form-control"
                                name="description"
                                rows="2"
                            ></textarea>
                        </div>

                        <div>
                            <label class="form-label">Password *</label>
                            <input
                                class="form-control"
                                type="password"
                                name="password"
                                minlength="8"
                                required
                            >
                        </div>

                        <div>
                            <label class="form-label">Confirm password *</label>
                            <input
                                class="form-control"
                                type="password"
                                name="confirmPassword"
                                minlength="8"
                                required
                            >
                        </div>

                    </div>

                    <div class="notice mt-3">
                        <i class="bi bi-info-circle me-2"></i>
                        Company accounts remain <strong>Pending</strong>
                        until an administrator verifies your details.
                        Posting internships is disabled during review.
                    </div>

                ` : `

                    <!-- STUDENT REGISTRATION -->

                    <div class="form-grid">

                        <div>
                            <label class="form-label">Full name *</label>
                            <input
                                class="form-control"
                                name="name"
                                required
                            >
                        </div>

                        <div>
                            <label class="form-label">University *</label>
                            <input
                                class="form-control"
                                name="university"
                                required
                            >
                        </div>

                        <div>
                            <label class="form-label">Department *</label>
                            <input
                                class="form-control"
                                name="department"
                                required
                            >
                        </div>

                        <div>
                            <label class="form-label">CGPA (0–4) *</label>
                            <input
                                class="form-control"
                                type="number"
                                name="cgpa"
                                min="0"
                                max="4"
                                step="0.01"
                                required
                            >
                        </div>

                        <div class="full">
                            <label class="form-label">Email address *</label>
                            <input
                                class="form-control"
                                type="email"
                                name="email"
                                autocomplete="email"
                                required
                            >
                        </div>

                        <div class="full">
                            <label class="form-label">Skills</label>
                            <input
                                class="form-control"
                                name="skills"
                                placeholder="Python, JavaScript, Machine Learning"
                            >
                            <small class="muted">
                                Separate your skills with commas.
                            </small>
                        </div>

                        <div class="full">
                            <label class="form-label">Interests</label>
                            <input
                                class="form-control"
                                name="interests"
                                placeholder="AI, Web Development, Data Science"
                            >
                        </div>

                        <div class="full">
                            <label class="form-label">Career goal</label>
                            <textarea
                                class="form-control"
                                name="careerGoal"
                                rows="2"
                                placeholder="Describe your career goals..."
                            ></textarea>
                        </div>

                        <div>
                            <label class="form-label">Password *</label>
                            <input
                                class="form-control"
                                type="password"
                                name="password"
                                minlength="8"
                                autocomplete="new-password"
                                required
                            >
                        </div>

                        <div>
                            <label class="form-label">Confirm password *</label>
                            <input
                                class="form-control"
                                type="password"
                                name="confirmPassword"
                                minlength="8"
                                autocomplete="new-password"
                                required
                            >
                        </div>

                    </div>

                `}

                <!-- SUBMIT BUTTON -->

                <button
                    type="submit"
                    class="btn btn-primary w-100 mt-4"
                >
                    <i class="bi ${isLogin
                        ? 'bi-box-arrow-in-right'
                        : 'bi-person-plus'} me-2"></i>

                    ${isLogin
                        ? 'Sign in'
                        : isCompany
                            ? 'Submit for verification'
                            : 'Create student account'}
                </button>

            </form>

        </main>
    </div>
    `;
}
const navItems = {
    student: [
        ['dashboard', 'grid-1x2', 'Dashboard'],
        ['internships', 'briefcase', 'Find Internships'],
        ['recommendations', 'stars', 'Recommendations'],
        ['applications', 'file-earmark-check', 'My Applications'],
        ['skill-gap', 'compass', 'Skill Gap & Path'],
        ['messages', 'chat-dots', 'Messages'],
        ['profile', 'person', 'My Profile']
    ],
    company: [
        ['dashboard', 'grid-1x2', 'Dashboard'],
        ['internships', 'briefcase', 'My Internships'],
        ['post-new', 'plus-circle', 'Post Internship'],
        ['applicants', 'people', 'Applicants'],
        ['pipeline', 'diagram-3', 'Hiring Pipeline'],
        ['profile', 'building', 'Company Profile']
    ],
    admin: [
        ['dashboard', 'activity', 'Overview & Logs'],
        ['students', 'people', 'Manage Students'],
        ['companies', 'building-check', 'Manage Companies'],
        ['internships', 'briefcase', 'Manage Internships'],
        ['settings', 'sliders', 'Skills & Matching']
    ]
};

const routeFor = (role, page) =>
    `/${role === 'company' ? 'company' : role}/${page === 'dashboard' ? 'dashboard' : page}`;


function shell(page, body) {
    const role = state.user.role;
    const items = navItems[role] || [];

    const dashboardPath = routeFor(role, 'dashboard');
    const internshipPath = routeFor(
        role,
        role === 'student' ? 'internships' : 'internships'
    );

    return `
    <div class="app-shell">

        <aside class="sidebar" id="sidebar">
            <div class="sidebar-brand">
                <span class="brand-mark"><i class="bi bi-mortarboard-fill"></i></span>
                <span class="brand-name">InternMatch <span>AI</span></span>
            </div>

            <div class="role-chip">
                <small>Workspace</small>
                <strong>${role === 'company' ? 'Company portal' : role === 'admin' ? 'Administrator portal' : 'Student portal'}</strong>
            </div>

            <div class="nav-label">MAIN MENU</div>

            <nav class="side-nav">
                ${items.map(([id, icon, label]) => `
                    <a href="${routeFor(role, id)}"
                       data-go="${routeFor(role, id)}"
                       class="${page === id ? 'active' : ''}">
                        <i class="bi bi-${icon}"></i>${label}
                    </a>
                `).join('')}
            </nav>

            <div class="sidebar-bottom">
                <div class="user-mini">
                    <div class="avatar">${esc(initials(state.user.name))}</div>
                    <div class="overflow-hidden">
                        <strong>${esc(state.user.name)}</strong>
                        <small>${esc(state.user.email)}</small>
                    </div>
                </div>
            </div>
        </aside>

        <main class="main-area">

            <header class="topbar">
                <div class="d-flex align-items-center gap-3">
                    <button class="btn-quiet mobile-menu" data-action="menu">
                        <i class="bi bi-list"></i>
                    </button>

                    <div class="sidebar-brand topbar-brand">
                        <span class="brand-mark"><i class="bi bi-mortarboard-fill"></i></span>
                        <span class="brand-name">InternMatch <span>AI</span></span>
                    </div>
                </div>

                <nav class="top-navigation">
    <a href="${dashboardPath}" data-go="${dashboardPath}">Home</a>
    <a href="${internshipPath}" data-go="${internshipPath}">Browse Internships</a>
    <a href="#features">Features</a>
    <a href="#about">About</a>
</nav>

                <div class="topbar-right">
                    <span class="badge-soft badge-blue">${role.toUpperCase()}</span>

                    <div class="avatar">${esc(initials(state.user.name))}</div>

                    <button type="button"
                            class="btn btn-outline-danger btn-sm"
                            data-action="logout">
                        <i class="bi bi-box-arrow-right me-1"></i>
                        Sign Out
                    </button>
                </div>
            </header>

    <div class="content">
    ${body}

    <section class="card-dark panel mt-4" id="features">
        <h3><i class="bi bi-stars me-2"></i>Platform Features</h3>
        <div class="feature-grid mt-3">
            <div>
                <h4>Smart Matching</h4>
                <p class="muted">Discover opportunities through skill-based recommendations.</p>
            </div>
            <div>
                <h4>Career Management</h4>
                <p class="muted">Manage profiles, internships, and application progress.</p>
            </div>
            <div>
                <h4>Verified Companies</h4>
                <p class="muted">Build trust through administrator-reviewed company accounts.</p>
            </div>
        </div>
    </section>

    <section class="card-dark panel mt-4" id="about">
        <h3><i class="bi bi-mortarboard me-2"></i>About InternMatch AI</h3>
        <p class="muted mt-3">
            InternMatch AI is an intelligent internship matchmaking platform
            connecting students with verified companies through skill-based
            recommendations and a streamlined recruitment process.
        </p>
    </section>
</div>
`;
      }

function studentPage(page) {
    const d = state.dashboard || {};
    const stats = d.stats || {};
    const profile = state.user.profile || {};

    if (page === 'messages') {
        const companies = [...new Map(state.jobs.map(j => [
            j.companyId,
            {id: j.companyId, name: j.companyName}
        ])).values()];

        return `
        ${pageHead('Messages', 'Contact approved companies and review your conversations.')}
        <div class="two-col">
            <form class="card-dark panel" data-form="send-message">
                <h3 class="mb-3">New message</h3>
                <label class="form-label">Company</label>
                <select class="form-select mb-3" name="recipientId" required>
                    ${companies.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}
                </select>
                <label class="form-label">Subject</label>
                <input class="form-control mb-3" name="subject" required>
                <label class="form-label">Message</label>
                <textarea class="form-control" rows="4" name="body" required></textarea>
                <button class="btn btn-primary mt-3" ${companies.length ? '' : 'disabled'}>Send message</button>
            </form>

            <section class="card-dark panel">
                <h3 class="mb-3">Conversation history</h3>
                ${state.messages.map(m => `
                    <article class="job-card mb-2">
                        <div class="job-top">
                            <strong>${esc(m.subject)}</strong>
                            <span class="muted small">${new Date(m.createdAt).toLocaleDateString()}</span>
                        </div>
                        <div class="muted small">${esc(m.senderName)} → ${esc(m.recipientName)}</div>
                        <p class="mt-2 mb-0">${esc(m.body)}</p>
                    </article>
                `).join('') || '<div class="empty-state">No messages yet.</div>'}
            </section>
        </div>`;
    }

    if (page === 'profile') {
        return `
        ${pageHead('My profile', 'Keep your education, skills, and career preferences up to date.')}
        <div class="two-col">
            <form class="card-dark panel" data-form="profile">
                <h3 class="mb-3">Student information</h3>
                <div class="form-grid">
                    <div class="full">
                        <label class="form-label">Full name</label>
                        <input class="form-control" value="${esc(state.user.name)}" disabled>
                    </div>
                    <div>
                        <label class="form-label">University</label>
                        <input class="form-control" name="university" value="${esc(profile.university)}">
                    </div>
                    <div>
                        <label class="form-label">Department</label>
                        <input class="form-control" name="department" value="${esc(profile.department)}">
                    </div>
                    <div>
                        <label class="form-label">CGPA</label>
                        <input class="form-control" name="cgpa" type="number" min="0" max="4" step=".01" value="${profile.cgpa || 0}">
                    </div>
                    <div>
                        <label class="form-label">Career goal</label>
                        <input class="form-control" name="careerGoal" value="${esc(profile.careerGoal)}">
                    </div>
                    <div class="full">
                        <label class="form-label">Skills (comma separated)</label>
                        <input class="form-control" name="skills" value="${esc((profile.skills || []).join(', '))}">
                    </div>
                    <div class="full">
                        <label class="form-label">Interests (comma separated)</label>
                        <input class="form-control" name="interests" value="${esc((profile.interests || []).join(', '))}">
                    </div>
                </div>
                <button class="btn btn-primary mt-4">Save profile</button>
            </form>

            <section class="card-dark panel">
                <h3>Resume & skills</h3>
                <p class="muted">Upload your resume to extract skills and add them to your profile.</p>
                <form data-form="resume">
                    <label class="form-label">Resume file (PDF, DOCX, TXT)</label>
                    <input class="form-control" type="file" name="file" accept=".pdf,.docx,.txt,.md" required>
                    <button class="btn btn-primary mt-3">Upload & parse resume</button>
                </form>
                <div class="divider"></div>
                <div id="resume-result" class="muted small">
                    ${profile.resumeName ? `Latest resume: ${esc(profile.resumeName)}` : 'No resume uploaded yet.'}
                </div>
            </section>
        </div>`;
    }

    return '<div class="empty-state">Page not found.</div>';
}

function companyPage(page) {
    const d = state.dashboard || {};
    const stats = d.stats || {};
    const profile = state.user.profile || {};

    if (page === 'dashboard') {
        return `
        <section class="welcome-panel">
            <span class="small-label">RECRUITER WORKSPACE</span>
            <h2 class="mt-2">Welcome, ${esc(profile.companyName || state.user.name)}</h2>
            <p>Manage your internship listings and connect with emerging talent.</p>
            ${state.user.status === 'Pending'
                ? '<div class="notice mt-3">Your company registration is pending admin verification. You can review your profile, but internship posting is disabled until approval.</div>'
                : '<a class="btn btn-primary btn-sm mt-3" href="/company/post-new" data-go="/company/post-new">Post an internship <i class="bi bi-plus-lg ms-1"></i></a>'
            }
        </section>

        <div class="metric-grid">
            ${metric('briefcase', 'Total internships', stats.internships)}
            ${metric('check-circle', 'Open listings', stats.open)}
            ${metric('people', 'Applicants', stats.applicants)}
            ${metric('star', 'Shortlisted', stats.shortlisted)}
        </div>

        <div class="two-col">
            <section class="card-dark panel">
                <div class="panel-head">
                    <h3>Your internships</h3>
                    <a href="/company/internships" data-go="/company/internships">View all</a>
                </div>
                <div class="job-list">
                    ${(d.internships || []).slice(0, 4).map(j => jobCard(j)).join('') || '<div class="empty-state">No internship listings yet.</div>'}
                </div>
            </section>

            <section class="card-dark panel">
                <div class="panel-head">
                    <h3>Recent applicants</h3>
                    <a href="/company/applicants" data-go="/company/applicants">View all</a>
                </div>
                ${(d.applications || []).slice(0, 6).map(a => `
                    <div class="d-flex justify-content-between align-items-center py-3 border-bottom" style="border-color:var(--line)!important">
                        <div>
                            <strong>${esc(a.studentName)}</strong>
                            <div class="muted small">${esc(a.title)}</div>
                        </div>
                        <span class="badge-soft badge-blue">${esc(a.status)}</span>
                    </div>
                `).join('') || '<div class="empty-state">Applicant activity will appear here.</div>'}
            </section>
        </div>`;
    }

    if (page === 'internships') {
        return `
        ${pageHead('My internships', 'Create, review, and manage your published opportunities.', `
            <a class="btn btn-primary" href="/company/post-new" data-go="/company/post-new">+ Post internship</a>
        `)}
        <div class="job-list">
            ${state.jobs.map(j => jobCard(j)).join('') || '<div class="card-dark empty-state">No internships created yet.</div>'}
        </div>`;
    }

    if (page === 'post-new' && state.user.status !== 'Active') {
        return `
        ${pageHead('Verification required', 'Your company must be approved by an administrator before publishing internships.')}
        <div class="notice">
            Company status: <strong>${esc(state.user.status)}</strong>. Posting is disabled until approval.
        </div>`;
    }

    if (page === 'post-new') {
        return `
        ${pageHead('Post a new internship', 'Describe the role clearly so students can find the right fit.')}
        <form class="card-dark panel" data-form="post-job">
            <div class="form-grid">
                <div class="full">
                    <label class="form-label">Internship title *</label>
                    <input class="form-control" name="title" required placeholder="e.g. Software Engineering Intern">
                </div>
                <div>
                    <label class="form-label">Domain</label>
                    <input class="form-control" name="domain" value="Technology">
                </div>
                <div>
                    <label class="form-label">Duration</label>
                    <input class="form-control" name="duration" value="3 months">
                </div>
                <div>
                    <label class="form-label">Work mode</label>
                    <select class="form-select" name="location">
                        <option>Remote</option><option>On-site</option><option>Hybrid</option>
                    </select>
                </div>
                <div>
                    <label class="form-label">Stipend</label>
                    <input class="form-control" name="stipend" placeholder="e.g. ৳10,000/month">
                </div>
                <div>
                    <label class="form-label">Minimum CGPA</label>
                    <input class="form-control" type="number" name="minCgpa" min="0" max="4" step=".01" value="0">
                </div>
                <div>
                    <label class="form-label">Application deadline</label>
                    <input class="form-control" type="date" name="deadline">
                </div>
                <div class="full">
                    <label class="form-label">Required skills (comma separated)</label>
                    <input class="form-control" name="requiredSkills" placeholder="Python, SQL, Git">
                </div>
                <div class="full">
                    <label class="form-label">Preferred skills (comma separated)</label>
                    <input class="form-control" name="preferredSkills" placeholder="Docker, AWS">
                </div>
                <div class="full">
                    <label class="form-label">Description & responsibilities *</label>
                    <textarea class="form-control" name="description" rows="5" required></textarea>
                </div>
            </div>
            <button class="btn btn-primary mt-4">Publish internship</button>
        </form>`;
    }

    if (page === 'applicants' || page === 'pipeline') {
        const rows = state.applications;
        const candidates = [...new Map(rows.map(a => [
            a.studentId,
            {id: a.studentId, name: a.studentName}
        ])).values()];

        return `
        ${pageHead(
            page === 'pipeline' ? 'Hiring pipeline' : 'Applicants',
            'Review candidates and update their application progress.'
        )}

        <div class="card-dark table-wrap mb-3">
            <table class="table">
                <thead>
                    <tr><th>Candidate</th><th>Internship</th><th>Applied</th><th>Status</th><th>Update status</th></tr>
                </thead>
                <tbody>
                    ${rows.map(a => `
                        <tr>
                            <td>
                                <strong>${esc(a.studentName)}</strong>
                                <div class="muted">${esc(a.studentEmail)}</div>
                            </td>
                            <td>${esc(a.title)}</td>
                            <td>${new Date(a.appliedAt).toLocaleDateString()}</td>
                            <td><span class="badge-soft badge-blue">${esc(a.status)}</span></td>
                            <td>
                                <select class="form-select form-select-sm" data-app-status="${a.id}">
                                    <option ${a.status === 'Applied' ? 'selected' : ''}>Applied</option>
                                    <option ${a.status === 'Under review' ? 'selected' : ''}>Under review</option>
                                    <option ${a.status === 'Shortlisted' ? 'selected' : ''}>Shortlisted</option>
                                    <option ${a.status === 'Interview scheduled' ? 'selected' : ''}>Interview scheduled</option>
                                    <option ${a.status === 'Selected' ? 'selected' : ''}>Selected</option>
                                    <option ${a.status === 'Rejected' ? 'selected' : ''}>Rejected</option>
                                </select>
                            </td>
                        </tr>
                    `).join('') || '<tr><td colspan="5"><div class="empty-state">No applicants yet.</div></td></tr>'}
                </tbody>
            </table>
        </div>

        <div class="two-col">
            <form class="card-dark panel" data-form="send-message">
                <h3 class="mb-3">Message a candidate</h3>
                <label class="form-label">Applicant</label>
                <select class="form-select mb-3" name="recipientId" required>
                    ${candidates.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}
                </select>
                <label class="form-label">Subject</label>
                <input class="form-control mb-3" name="subject" required>
                <label class="form-label">Message</label>
                <textarea class="form-control" rows="3" name="body" required></textarea>
                <button class="btn btn-primary mt-3" ${candidates.length ? '' : 'disabled'}>Send message</button>
            </form>

            <section class="card-dark panel">
                <h3 class="mb-3">Recent messages</h3>
                ${state.messages.map(m => `
                    <div class="job-card mb-2">
                        <strong>${esc(m.subject)}</strong>
                        <div class="muted small">${esc(m.senderName)} → ${esc(m.recipientName)}</div>
                        <p class="mt-2 mb-0">${esc(m.body)}</p>
                    </div>
                `).join('') || '<div class="empty-state">No messages yet.</div>'}
            </section>
        </div>`;
    }

    if (page === 'profile') {
        return `
        ${pageHead('Company profile', 'Keep your organisation information accurate for students and administrators.')}
        <form class="card-dark panel" data-form="company-profile">
            <div class="notice mb-3 ${state.user.status === 'Active' ? 'success' : ''}">
                <i class="bi bi-shield-check me-2"></i>
                Account status: <strong>${esc(state.user.status)}</strong>
                ${state.user.status === 'Pending' ? ' — your account must be approved by an administrator before posting internships.' : ''}
            </div>

            <div class="form-grid">
                <div>
                    <label class="form-label">Company name</label>
                    <input class="form-control" name="companyName" value="${esc(profile.companyName)}" required>
                </div>
                <div>
                    <label class="form-label">Industry</label>
                    <input class="form-control" name="industry" value="${esc(profile.industry)}">
                </div>
                <div>
                    <label class="form-label">Contact email</label>
                    <input class="form-control" value="${esc(state.user.email)}" disabled>
                </div>
                <div>
                    <label class="form-label">Website</label>
                    <input class="form-control" name="website" value="${esc(profile.website)}">
                </div>
                <div>
                    <label class="form-label">Phone</label>
                    <input class="form-control" name="phone" value="${esc(profile.phone)}">
                </div>
                <div>
                    <label class="form-label">Registration number</label>
                    <input class="form-control" name="registrationNumber" value="${esc(profile.registrationNumber)}">
                </div>
                <div class="full">
                    <label class="form-label">Office address</label>
                    <input class="form-control" name="address" value="${esc(profile.address)}">
                </div>
                <div class="full">
                    <label class="form-label">Description</label>
                    <textarea class="form-control" name="description" rows="4">${esc(profile.description)}</textarea>
                </div>
            </div>

            <button class="btn btn-primary mt-4">Save company profile</button>
        </form>`;
    }

    return '<div class="empty-state">Page not found.</div>';
}
function adminPage(page) {
    const d = state.dashboard || {};
    const stats = d.stats || {};

    if (page === 'dashboard') {
        return `
        ${pageHead('Platform overview', 'Monitor platform activity, accounts, and verification requests.')}
        <div class="metric-grid">
            ${metric('mortarboard', 'Students', stats.students)}
            ${metric('building', 'Companies', stats.companies)}
            ${metric('hourglass-split', 'Pending approvals', stats.pendingCompanies)}
            ${metric('briefcase', 'Internships', stats.internships)}
        </div>

        <div class="two-col">
            <section class="card-dark panel">
                <h3 class="mb-3">Needs your attention</h3>
                <p class="muted">${stats.pendingCompanies || 0} company registration(s) waiting for review.</p>
                <a class="btn btn-primary btn-sm" href="/admin/companies" data-go="/admin/companies">Review companies</a>
            </section>

            <section class="card-dark panel">
                <h3 class="mb-3">Recent activity</h3>
                ${(d.activities || []).map(a => `
                    <div class="py-2 border-bottom" style="border-color:var(--line)!important">
                        <strong>${esc(a.actor)}</strong>
                        <span class="muted">${esc(a.action)}</span>
                        <div class="muted small">${esc(a.target)} · ${new Date(a.createdAt).toLocaleString()}</div>
                    </div>
                `).join('') || '<p class="muted">No recent activity.</p>'}
            </section>
        </div>`;
    }

    if (page === 'companies') {
        return `
        ${pageHead('Manage companies', 'Verify business information before allowing internship publishing.')}
        <div class="card-dark table-wrap">
            <table class="table">
                <thead>
                    <tr><th>Company</th><th>Contact</th><th>Industry</th><th>Status</th><th>Review actions</th></tr>
                </thead>
                <tbody>
                    ${state.users.filter(u => u.role === 'company').map(u => `
                        <tr>
                            <td>
                                <strong>${esc(u.profile.companyName || u.name)}</strong>
                                <div class="muted">${esc(u.profile.website || '')}</div>
                            </td>
                            <td>
                                ${esc(u.name)}
                                <div class="muted">${esc(u.email)}</div>
                            </td>
                            <td>${esc(u.profile.industry)}</td>
                            <td>
                                <span class="badge-soft ${u.status === 'Active' ? 'badge-green' : u.status === 'Pending' ? 'badge-yellow' : 'badge-red'}">
                                    ${esc(u.status)}
                                </span>
                            </td>
                            <td>
                                ${u.status === 'Pending' ? `
                                    <button class="btn btn-primary btn-sm me-1" data-action="approve-company" data-id="${u.id}">Approve</button>
                                    <button class="btn btn-outline-light btn-sm" data-action="reject-company" data-id="${u.id}">Reject</button>
                                ` : u.status === 'Active' ? `
                                    <button class="btn btn-outline-light btn-sm" data-action="suspend-user" data-id="${u.id}">Suspend</button>
                                ` : `
                                    <button class="btn btn-outline-light btn-sm" data-action="activate-user" data-id="${u.id}">Activate</button>
                                `}
                            </td>
                        </tr>
                    `).join('') || '<tr><td colspan="5"><div class="empty-state">No company accounts registered.</div></td></tr>'}
                </tbody>
            </table>
        </div>`;
    }

    if (page === 'students') {
        return `
        ${pageHead('Manage students', 'Review registered student accounts.')}
        <div class="card-dark table-wrap">
            <table class="table">
                <thead>
                    <tr><th>Student</th><th>University</th><th>Department</th><th>CGPA</th><th>Status</th><th>Action</th></tr>
                </thead>
                <tbody>
                    ${state.users.filter(u => u.role === 'student').map(u => `
                        <tr>
                            <td>
                                <strong>${esc(u.name)}</strong>
                                <div class="muted">${esc(u.email)}</div>
                            </td>
                            <td>${esc(u.profile.university)}</td>
                            <td>${esc(u.profile.department)}</td>
                            <td>${u.profile.cgpa || '—'}</td>
                            <td>
                                <span class="badge-soft ${u.status === 'Active' ? 'badge-green' : 'badge-red'}">
                                    ${esc(u.status)}
                                </span>
                            </td>
                            <td>
                                ${u.status === 'Active'
                                    ? `<button class="btn btn-outline-light btn-sm" data-action="suspend-user" data-id="${u.id}">Suspend</button>`
                                    : `<button class="btn btn-outline-light btn-sm" data-action="activate-user" data-id="${u.id}">Activate</button>`
                                }
                            </td>
                        </tr>
                    `).join('') || '<tr><td colspan="6"><div class="empty-state">No students registered.</div></td></tr>'}
                </tbody>
            </table>
        </div>`;
    }

    if (page === 'internships') {
        return `
        ${pageHead('Manage internships', 'Monitor all internship listings across the platform.')}
        <div class="card-dark table-wrap">
            <table class="table">
                <thead>
                    <tr><th>Position</th><th>Company</th><th>Location</th><th>Status</th><th>Action</th></tr>
                </thead>
                <tbody>
                    ${state.jobs.map(j => `
                        <tr>
                            <td>
                                <strong>${esc(j.title)}</strong>
                                <div class="muted">${esc(j.domain)}</div>
                            </td>
                            <td>${esc(j.companyName)}</td>
                            <td>${esc(j.location)}</td>
                            <td><span class="badge-soft badge-blue">${esc(j.status)}</span></td>
                            <td>
                                <button class="btn btn-outline-light btn-sm" data-action="delete-job" data-id="${j.id}">Remove</button>
                            </td>
                        </tr>
                    `).join('') || '<tr><td colspan="5"><div class="empty-state">No internship listings.</div></td></tr>'}
                </tbody>
            </table>
        </div>`;
    }

    if (page === 'settings') {
        return `
        ${pageHead('Skills & matching', 'Review how the recommendation engine ranks opportunities.')}
        <div class="two-col">
            <section class="card-dark panel">
                <h3>Recommendation engine</h3>
                <p class="muted mt-2">
                    TF-IDF vectorization and cosine similarity provide text relevance. Explicit required-skill coverage has a higher weight in the final score.
                </p>
                <div class="mt-3">
                    <div class="d-flex justify-content-between">
                        <span>Required skill coverage</span><strong>70%</strong>
                    </div>
                    <div class="progress my-2"><div class="progress-bar" style="width:70%"></div></div>
                    <div class="d-flex justify-content-between">
                        <span>TF-IDF text similarity</span><strong>30%</strong>
                    </div>
                    <div class="progress my-2"><div class="progress-bar" style="width:30%"></div></div>
                </div>
            </section>

            <section class="card-dark panel">
                <h3>Platform safeguards</h3>
                <ul class="muted mt-3 ps-3">
                    <li class="mb-2">Only active, admin-approved companies can publish internships.</li>
                    <li class="mb-2">Students cannot apply to closed or hidden listings.</li>
                    <li class="mb-2">Duplicate applications are blocked.</li>
                    <li>Passwords are stored as salted PBKDF2 hashes.</li>
                </ul>
            </section>
        </div>`;
    }

    return '<div class="empty-state">Page not found.</div>';
}

async function loadData() {
    if (!state.token || !state.user) return;

    const results = await Promise.allSettled([
        api('/api/dashboard'),
        api('/api/internships'),
        api('/api/applications'),
        api('/api/messages')
    ]);

    const result = index =>
        results[index].status === 'fulfilled'
            ? results[index].value
            : null;

    const toArray = (data, keys) => {
        if (Array.isArray(data)) return data;

        for (const key of keys) {
            if (Array.isArray(data?.[key])) {
                return data[key];
            }
        }

        return [];
    };

    state.dashboard = result(0) || {};
    state.jobs = toArray(result(1), ['jobs', 'internships', 'items']);
    state.applications = toArray(result(2), ['applications', 'items']);
    state.messages = toArray(result(3), ['messages', 'items']);

    if (state.user.role === 'admin') {
        try {
            const users = await api('/api/admin/users');
            state.users = toArray(users, ['users', 'items']);
        } catch (error) {
            console.error('Admin users:', error);
        }
    }
}

async function render() {
    const path = location.pathname;

    if (!state.user) {
        if (
            path.startsWith('/student/') ||
            path.startsWith('/company/') ||
            path.startsWith('/admin/')
        ) {
            history.replaceState({}, '', '/login');
        }

        app.innerHTML =
            path === '/login'
                ? authPage('login')
                : path === '/register/company'
                    ? authPage('company')
                    : path === '/register/student'
                        ? authPage('student')
                        : landing();

        return;
    }

    try {
        if (path === '/login' || path.startsWith('/register')) {
            go(routeFor(state.user.role, 'dashboard'));
            return;
        }

        const role = state.user.role;
        let page = path.split('/')[2] || 'dashboard';

        if (role === 'student' && !navItems.student.some(x => x[0] === page)) {
            page = 'dashboard';
        }

        if (role === 'company' && !navItems.company.some(x => x[0] === page)) {
            page = 'dashboard';
        }

        if (role === 'admin' && !navItems.admin.some(x => x[0] === page)) {
            page = 'dashboard';
        }

        await loadData();

        const body =
            role === 'student'
                ? studentPage(page)
                : role === 'company'
                    ? companyPage(page)
                    : adminPage(page);

        app.innerHTML = shell(page, body);

    } catch (e) {
        if (
            e.message.toLowerCase().includes('session') ||
            e.message.toLowerCase().includes('sign in')
        ) {
            logout(false);
            return;
        }

        app.innerHTML = `
        <div class="auth-wrap">
            <div class="auth-main">
                <div class="card-dark auth-form">
                    <h2>Unable to load workspace</h2>
                    <p>${esc(e.message)}</p>
                    <button class="btn btn-primary" onclick="location.reload()">Try again</button>
                </div>
            </div>
        </div>`;
    }
}

function logout(callApi = true) {
    if (callApi && state.token) {
        api('/api/auth/logout', {method: 'POST'}).catch(() => {});
    }

    state.token = '';
    state.user = null;

    localStorage.removeItem('im_token');
    localStorage.removeItem('im_user');

    history.pushState({}, '', '/');
    render();
}

app.addEventListener('click', async e => {

    // Handle Features and About navigation
    const sectionLink = e.target.closest(
    '.top-navigation a[href^="#"], a[href^="/#"]'
);

if (sectionLink) {
    e.preventDefault();

    const sectionId = sectionLink.getAttribute('href').split('#')[1];

    if (location.pathname !== '/') {
        document.getElementById(sectionId)?.scrollIntoView({
            behavior: 'smooth'
        });
    } else {
        history.pushState({}, '', '/');

        await render();

        requestAnimationFrame(() => {
            document.getElementById(sectionId)?.scrollIntoView({
                behavior: 'smooth'
            });
        });
    }

    document.querySelectorAll('.top-navigation a').forEach(link => {
        link.classList.toggle(
            'active',
            link.getAttribute('href') === `#${sectionId}`
        );
    });

    return;
}

    const nav = e.target.closest('[data-go]');

    if (nav) {
        e.preventDefault();
        go(nav.dataset.go);
        return;
    }

    const a = e.target.closest('[data-action]');
    if (!a) return;

    const action = a.dataset.action;

    try {
        if (action === 'logout') {
            logout();
            return;
        }

        if (action === 'menu') {
            document.getElementById('sidebar')?.classList.toggle('open');
            return;
        }

        if (action === 'forgot') {
            e.preventDefault();
            toast('Password recovery email is not configured yet. Contact the platform administrator.');
            return;
        }

        if (action === 'search-jobs') {
            state.search = document.getElementById('jobSearch').value;
            render();
            return;
        }

        if (action === 'refresh-matches') {
            const p = state.user.profile || {};
            const res = await api('/api/recommendations/match', {
                method: 'POST',
                body: JSON.stringify({
                    skills: p.skills || [],
                    interests: p.interests || [],
                    careerGoal: p.careerGoal || '',
                    internships: state.jobs
                })
            });

            state.matches = res.recommendations;
            render();
            return;
        }

        if (action === 'apply') {
            const id = Number(a.dataset.id);
            const j = state.jobs.find(x => x.id === id) || state.matches.find(x => x.id === id);

            await api(`/api/internships/${id}/apply`, {
                method: 'POST',
                body: JSON.stringify({
                    coverNote: '',
                    matchScore: j?.matchScore || 0
                })
            });

            toast('Application submitted successfully.');
            await render();
            return;
        }

        if (action === 'toggle-job') {
            const next = a.dataset.status === 'Open' ? 'Closed' : 'Open';

            await api(`/api/internships/${a.dataset.id}/status`, {
                method: 'PATCH',
                body: JSON.stringify({status: next})
            });

            toast(`Internship ${next.toLowerCase()}.`);
            render();
            return;
        }

        if (action === 'approve-company') {
            await api(`/api/admin/companies/${a.dataset.id}/decision?approved=true`, {
                method: 'PATCH',
                body: JSON.stringify({})
            });

            toast('Company approved. It can now post internships.');
            render();
            return;
        }

        if (action === 'reject-company') {
            const reason = prompt('Reason for rejection:', 'Unable to verify company information');
            if (reason === null) return;

            await api(`/api/admin/companies/${a.dataset.id}/decision?approved=false`, {
                method: 'PATCH',
                body: JSON.stringify({reason})
            });

            toast('Company registration rejected.');
            render();
            return;
        }

        if (action === 'suspend-user' || action === 'activate-user') {
            const status = action === 'suspend-user' ? 'Suspended' : 'Active';

            await api(`/api/admin/users/${a.dataset.id}/status`, {
                method: 'PATCH',
                body: JSON.stringify({status})
            });

            toast(`Account ${status.toLowerCase()}.`);
            render();
            return;
        }

        if (action === 'delete-job') {
            if (!confirm('Remove this internship and its applications?')) return;

            await api(`/api/admin/internships/${a.dataset.id}`, {
                method: 'DELETE'
            });

            toast('Internship removed.');
            render();
            return;
        }

    } catch (err) {
        toast(err.message);
    }
});

app.addEventListener('change', async e => {
    const s = e.target.closest('[data-app-status]');

    if (s) {
        try {
            await api(`/api/applications/${s.dataset.appStatus}/status`, {
                method: 'PATCH',
                body: JSON.stringify({status: s.value})
            });

            toast('Application status updated.');

        } catch (err) {
            toast(err.message);
            render();
        }
    }
});

app.addEventListener('submit', async e => {
    const form = e.target.closest('form[data-form]');
    if (!form) return;

    e.preventDefault();

    const fd = new FormData(form);
    const v = Object.fromEntries(fd.entries());

    const btn = form.querySelector('[type=submit],button:not([type])');

    if (btn) {
        btn.disabled = true;
        btn.dataset.old = btn.textContent;
        btn.textContent = 'Please wait…';
    }

    try {
        const kind = form.dataset.form;

        if (kind === 'login') {
            const data = await api('/api/auth/login', {
                method: 'POST',
                body: JSON.stringify({
                    email: v.email,
                    password: v.password,
                    role: v.role
                })
            });

            state.token = data.accessToken;
            state.user = data.user;

            localStorage.setItem('im_token', state.token);
            localStorage.setItem('im_user', JSON.stringify(state.user));

            history.pushState(
                {},
                '',
                '/' + (state.user.role === 'company' ? 'company' : state.user.role) + '/dashboard'
            );

            toast('Welcome to InternMatch AI.');
            render();
        }

        else if (kind === 'student-register') {
            if (v.password !== v.confirmPassword) {
                throw Error('Passwords do not match.');
            }

            await api('/api/auth/register/student', {
                method: 'POST',
                body: JSON.stringify({
                    name: v.name,
                    email: v.email,
                    password: v.password,
                    university: v.university,
                    department: v.department,
                    cgpa: Number(v.cgpa),
                    skills: list(v.skills),
                    interests: list(v.interests),
                    careerGoal: v.careerGoal
                })
            });

            toast('Student account created. Please sign in.');
            go('/login');
        }

        else if (kind === 'company-register') {
            if (v.password !== v.confirmPassword) {
                throw Error('Passwords do not match.');
            }

            const data = await api('/api/auth/register/company', {
                method: 'POST',
                body: JSON.stringify({
                    contactName: v.contactName,
                    companyName: v.companyName,
                    email: v.email,
                    password: v.password,
                    industry: v.industry,
                    website: v.website,
                    phone: v.phone,
                    address: v.address,
                    registrationNumber: v.registrationNumber,
                    description: v.description
                })
            });

            toast(data.message);
            go('/login');
        }

        else if (kind === 'profile') {
            const data = await api('/api/student/profile', {
                method: 'PUT',
                body: JSON.stringify({
                    university: v.university,
                    department: v.department,
                    cgpa: Number(v.cgpa),
                    skills: list(v.skills),
                    interests: list(v.interests),
                    careerGoal: v.careerGoal
                })
            });

            state.user = data;
            localStorage.setItem('im_user', JSON.stringify(data));

            toast('Profile saved.');
            render();
        }

        else if (kind === 'resume') {
            const file = fd.get('file');

            if (!file || !file.size) {
                throw Error('Choose a resume file.');
            }

            const upload = new FormData();
            upload.append('file', file);

            const data = await api('/api/resume/parse', {
                method: 'POST',
                body: upload
            });

            toast(`Resume parsed. ${data.extractedSkills.length} skills found.`);

            state.user = await api('/api/auth/me');
            localStorage.setItem('im_user', JSON.stringify(state.user));
            render();
        }

        else if (kind === 'company-profile') {
            const data = await api('/api/company/profile', {
                method: 'PUT',
                body: JSON.stringify({
                    companyName: v.companyName,
                    industry: v.industry,
                    website: v.website,
                    phone: v.phone,
                    address: v.address,
                    registrationNumber: v.registrationNumber,
                    description: v.description
                })
            });

            state.user = data;
            localStorage.setItem('im_user', JSON.stringify(data));

            toast('Company profile saved.');
            render();
        }

        else if (kind === 'send-message') {
            const data = await api('/api/messages', {
                method: 'POST',
                body: JSON.stringify({
                    recipientId: Number(v.recipientId),
                    subject: v.subject,
                    body: v.body
                })
            });

            toast(data.message);
            render();
        }

        else if (kind === 'post-job') {
            await api('/api/internships', {
                method: 'POST',
                body: JSON.stringify({
                    title: v.title,
                    domain: v.domain,
                    duration: v.duration,
                    location: v.location,
                    stipend: v.stipend,
                    minCgpa: Number(v.minCgpa),
                    deadline: v.deadline,
                    requiredSkills: list(v.requiredSkills),
                    preferredSkills: list(v.preferredSkills),
                    description: v.description
                })
            });

            toast('Internship published.');
            go('/company/internships');
        }

    } catch (err) {
        toast(err.message);
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.textContent = btn.dataset.old || 'Submit';
        }
    }
});

render();